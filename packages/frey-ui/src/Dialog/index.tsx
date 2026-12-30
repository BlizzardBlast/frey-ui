import clsx from 'clsx';
import React, { createContext, useContext, useId } from 'react';
import { useDismissibleLayer } from '../floating/dismissibleLayer';
import { useControllableValue } from '../hooks/useControllableState';
import { CloseIcon } from '../Icons';
import { mergeRefs } from '../utils/mergeRefs';
import Portal, { PortalHost } from '../utils/Portal';
import { Slot } from '../utils/slot';
import styles from './dialog.module.css';

export type DialogContextValue = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idPrefix: string;
  hasDescription: boolean;
  setHasDescription: React.Dispatch<React.SetStateAction<boolean>>;
};

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialogContext() {
  const context = useContext(DialogContext);

  if (!context) {
    throw new Error('Dialog components must be wrapped in <Dialog>');
  }

  return context;
}

export type DialogProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
};

type DialogRootComponent = {
  (props: Readonly<DialogProps>): React.JSX.Element;
  displayName?: string;
};

const DialogRoot: DialogRootComponent = function Dialog({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: Readonly<DialogProps>): React.JSX.Element {
  const idPrefix = useId();
  const [currentOpen, handleOpenChange] = useControllableValue<boolean>(
    open,
    defaultOpen,
    onOpenChange
  );
  const [hasDescription, setHasDescription] = React.useState(false);

  const contextValue = React.useMemo(
    () => ({
      open: currentOpen,
      onOpenChange: handleOpenChange,
      idPrefix,
      hasDescription,
      setHasDescription,
    }),
    [currentOpen, handleOpenChange, idPrefix, hasDescription]
  );

  return (
    <DialogContext.Provider value={contextValue}>
      {children}
    </DialogContext.Provider>
  );
};

DialogRoot.displayName = 'Dialog';

export type DialogTriggerProps = {
  children: React.ReactNode;
  asChild?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>;

type DialogTriggerComponent = React.ForwardRefExoticComponent<
  Readonly<DialogTriggerProps> & React.RefAttributes<HTMLElement>
>;

const DialogTrigger: DialogTriggerComponent = React.forwardRef<
  HTMLElement,
  Readonly<DialogTriggerProps>
>(function DialogTrigger(
  { children, asChild = false, onClick, type, ...triggerProps },
  ref
) {
  const { open, onOpenChange, idPrefix } = useDialogContext();

  const handleClick: React.MouseEventHandler<HTMLElement> = (event) => {
    onClick?.(event as React.MouseEvent<HTMLButtonElement>);

    if (!event.defaultPrevented) {
      onOpenChange(!open);
    }
  };

  if (asChild) {
    if (!React.isValidElement(children)) {
      throw new Error(
        'Dialog.Trigger with asChild expects a single valid React element child.'
      );
    }

    return (
      <Slot
        ref={ref}
        {...triggerProps}
        type={type ?? 'button'}
        onClick={handleClick}
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-controls={`${idPrefix}-dialog`}
      >
        {children}
      </Slot>
    );
  }

  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      {...triggerProps}
      type={type ?? 'button'}
      onClick={handleClick}
      aria-haspopup='dialog'
      aria-expanded={open}
      aria-controls={`${idPrefix}-dialog`}
    >
      {children}
    </button>
  );
});

DialogTrigger.displayName = 'Dialog.Trigger';

export type DialogContentProps = React.HTMLAttributes<HTMLDivElement> & {
  closeLabel?: string;
  closeOnEscape?: boolean;
  closeOnOverlayClick?: boolean;
  hideCloseButton?: boolean;
  containerClassName?: string;
};

type DialogContentComponent = React.ForwardRefExoticComponent<
  Readonly<DialogContentProps> & React.RefAttributes<HTMLDialogElement>
>;

// Fallback dialogs can close in either order, including a parent unmounting
// its open child. Only the last cleanup should restore scrolling.
const scrollLocks = new WeakMap<
  HTMLElement,
  { count: number; overflow: string }
>();

function lockScroll(body: HTMLElement): () => void {
  const lock = scrollLocks.get(body) ?? {
    count: 0,
    overflow: body.style.overflow,
  };
  lock.count++;
  scrollLocks.set(body, lock);
  body.style.overflow = 'hidden';
  return () => {
    if (--lock.count === 0) {
      body.style.overflow = lock.overflow;
      scrollLocks.delete(body);
    }
  };
}

const DialogContent: DialogContentComponent = React.forwardRef<
  HTMLDialogElement,
  Readonly<DialogContentProps>
>(function DialogContent(
  {
    closeLabel = 'Close dialog',
    closeOnEscape = true,
    closeOnOverlayClick = true,
    hideCloseButton = false,
    className,
    containerClassName,
    children,
    'aria-labelledby': ariaLabelledBy,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    ...props
  },
  ref
) {
  const {
    open: requestedOpen,
    onOpenChange,
    idPrefix,
    hasDescription,
  } = useDialogContext();
  // A nested portal renders no node while the parent host is pending.
  const parentHost = useContext(PortalHost);
  const open = requestedOpen && parentHost !== null;
  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const [host, setHost] = React.useState<HTMLDialogElement | null>(null);
  const contentRef = React.useMemo(
    () => mergeRefs<HTMLDialogElement>(dialogRef, ref, setHost),
    [ref]
  );
  const previousFocusedElementRef = React.useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = React.useState(open);

  const dialogId = `${idPrefix}-dialog`;
  const titleId = `${idPrefix}-title`;
  const descriptionId = `${idPrefix}-description`;

  React.useEffect(() => {
    if (open) {
      setMounted(true);

      if (document.activeElement instanceof HTMLElement) {
        previousFocusedElementRef.current = document.activeElement;
      }

      return;
    }
  }, [open]);

  // Reconcile even when the owner declines an unexpected native close.
  const [needsReopen, setNeedsReopen] = React.useState(false);
  React.useEffect(() => {
    if (needsReopen) setNeedsReopen(false);
    if (!mounted) return;

    const dialogElement = dialogRef.current;

    if (!dialogElement) return;

    const canShowModal = typeof dialogElement.showModal === 'function';

    if (open) {
      if (!dialogElement.open) {
        if (canShowModal) {
          dialogElement.showModal();
        } else {
          dialogElement.setAttribute('open', '');
        }
      }

      return;
    }

    if (dialogElement.open || dialogElement.hasAttribute('open')) {
      if (typeof dialogElement.close === 'function') {
        dialogElement.close();
      } else {
        dialogElement.removeAttribute('open');
      }
    }

    previousFocusedElementRef.current?.focus();
    previousFocusedElementRef.current = null;
    const timer = setTimeout(() => setMounted(false), 250);

    return () => clearTimeout(timer);
  }, [open, mounted, needsReopen]);

  useDismissibleLayer({
    open:
      open &&
      (typeof HTMLDialogElement === 'undefined' ||
        typeof HTMLDialogElement.prototype.showModal !== 'function'),
    referenceRef: previousFocusedElementRef,
    floatingRef: dialogRef,
    closeOnEscape,
    closeOnOutsidePointerDown: false,
    onDismiss: () => onOpenChange(false),
  });

  React.useEffect(() => {
    if (!open || !mounted) return;

    const dialogElement = dialogRef.current;

    if (!dialogElement || typeof dialogElement.showModal === 'function') return;

    return lockScroll(dialogElement.ownerDocument.body);
  }, [open, mounted]);

  React.useEffect(() => {
    const dialogElement = dialogRef.current;

    if (!mounted || !dialogElement || !closeOnOverlayClick) return;

    const handleDialogClick = (event: MouseEvent) => {
      if (event.target === dialogElement) {
        onOpenChange(false);
      }
    };

    dialogElement.addEventListener('click', handleDialogClick);

    return () => dialogElement.removeEventListener('click', handleDialogClick);
  }, [mounted, closeOnOverlayClick, onOpenChange]);

  if (typeof document === 'undefined' || !mounted) return null;

  const describedBy =
    ariaDescribedBy ?? (hasDescription ? descriptionId : undefined);

  return (
    <Portal>
      <dialog
        id={dialogId}
        ref={contentRef}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : titleId)}
        aria-describedby={describedBy}
        className={clsx(styles.dialog_root, containerClassName)}
        onCancel={(event) => {
          // React propagates a nested dialog's native events through portals.
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          if (closeOnEscape) onOpenChange(false);
        }}
        onClose={(event) => {
          if (event.target !== event.currentTarget) return;
          // A queued close from a previous opening can arrive after showModal.
          if (open && !event.currentTarget.open) {
            setNeedsReopen(true);
            onOpenChange(false);
          }
        }}
      >
        <div className={clsx(styles.dialog_content, className)} {...props}>
          {!hideCloseButton && (
            <button
              type='button'
              className={styles.dialog_close}
              onClick={() => onOpenChange(false)}
              aria-label={closeLabel}
            >
              <CloseIcon size={16} className={styles.dialog_close_icon} />
            </button>
          )}

          {/* Release nested focus scopes as soon as close is accepted.
              The panel itself remains mounted for its exit transition. */}
          <PortalHost.Provider value={open ? host : null}>
            {children}
          </PortalHost.Provider>
        </div>
      </dialog>
    </Portal>
  );
});

DialogContent.displayName = 'Dialog.Content';

export type DialogHeaderProps = React.HTMLAttributes<HTMLDivElement>;

type DialogHeaderComponent = React.ForwardRefExoticComponent<
  Readonly<DialogHeaderProps> & React.RefAttributes<HTMLDivElement>
>;

const DialogHeader: DialogHeaderComponent = React.forwardRef<
  HTMLDivElement,
  Readonly<DialogHeaderProps>
>(function DialogHeader({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={clsx(styles.dialog_header, className)}
      {...props}
    />
  );
});

DialogHeader.displayName = 'Dialog.Header';

export type DialogTitleProps = React.HTMLAttributes<HTMLHeadingElement>;

type DialogTitleComponent = React.ForwardRefExoticComponent<
  Readonly<DialogTitleProps> & React.RefAttributes<HTMLHeadingElement>
>;

const DialogTitle: DialogTitleComponent = React.forwardRef<
  HTMLHeadingElement,
  Readonly<DialogTitleProps>
>(function DialogTitle({ className, children, ...props }, ref) {
  const { idPrefix } = useDialogContext();

  return (
    <h2
      ref={ref}
      id={`${idPrefix}-title`}
      className={clsx(styles.dialog_title, className)}
      {...props}
    >
      {children}
    </h2>
  );
});

DialogTitle.displayName = 'Dialog.Title';

export type DialogDescriptionProps = React.HTMLAttributes<HTMLParagraphElement>;

type DialogDescriptionComponent = React.ForwardRefExoticComponent<
  Readonly<DialogDescriptionProps> & React.RefAttributes<HTMLParagraphElement>
>;

const DialogDescription: DialogDescriptionComponent = React.forwardRef<
  HTMLParagraphElement,
  Readonly<DialogDescriptionProps>
>(function DialogDescription({ className, children, ...props }, ref) {
  const { idPrefix, setHasDescription } = useDialogContext();

  React.useEffect(() => {
    setHasDescription(true);

    return () => {
      setHasDescription(false);
    };
  }, [setHasDescription]);

  return (
    <p
      ref={ref}
      id={`${idPrefix}-description`}
      className={clsx(styles.dialog_description, className)}
      {...props}
    >
      {children}
    </p>
  );
});

DialogDescription.displayName = 'Dialog.Description';

export type DialogBodyProps = React.HTMLAttributes<HTMLDivElement>;

type DialogBodyComponent = React.ForwardRefExoticComponent<
  Readonly<DialogBodyProps> & React.RefAttributes<HTMLDivElement>
>;

const DialogBody: DialogBodyComponent = React.forwardRef<
  HTMLDivElement,
  Readonly<DialogBodyProps>
>(function DialogBody({ className, ...props }, ref) {
  return (
    <div ref={ref} className={clsx(styles.dialog_body, className)} {...props} />
  );
});

DialogBody.displayName = 'Dialog.Body';

export type DialogFooterProps = React.HTMLAttributes<HTMLDivElement>;

type DialogFooterComponent = React.ForwardRefExoticComponent<
  Readonly<DialogFooterProps> & React.RefAttributes<HTMLDivElement>
>;

const DialogFooter: DialogFooterComponent = React.forwardRef<
  HTMLDivElement,
  Readonly<DialogFooterProps>
>(function DialogFooter({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={clsx(styles.dialog_footer, className)}
      {...props}
    />
  );
});

DialogFooter.displayName = 'Dialog.Footer';

type DialogComponent = typeof DialogRoot & {
  Trigger: typeof DialogTrigger;
  Content: typeof DialogContent;
  Header: typeof DialogHeader;
  Title: typeof DialogTitle;
  Description: typeof DialogDescription;
  Body: typeof DialogBody;
  Footer: typeof DialogFooter;
};

export const Dialog: DialogComponent = Object.assign(DialogRoot, {
  Trigger: DialogTrigger,
  Content: DialogContent,
  Header: DialogHeader,
  Title: DialogTitle,
  Description: DialogDescription,
  Body: DialogBody,
  Footer: DialogFooter,
});

export default Dialog;
