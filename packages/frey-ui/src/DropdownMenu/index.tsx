import clsx from 'clsx';
import React, { useEffect, useId, useRef } from 'react';
import { useDismissibleLayer } from '../floating/dismissibleLayer';
import { type FocusGuardLabels, FocusScope } from '../floating/FocusScope';
import { useFloatingPosition } from '../floating/useFloatingPosition';
import { usePopupIds } from '../floating/usePopupIds';
import { useControllableValue } from '../hooks/useControllableState';
import { useRovingCollection } from '../hooks/useRovingCollection';
import { useMergedRefs } from '../utils/mergeRefs';
import Portal from '../utils/Portal';
import { composeEventHandlers, Slot } from '../utils/slot';
import styles from './dropdownmenu.module.css';

export type DropdownMenuPlacement = 'top' | 'right' | 'bottom' | 'left';

type DropdownMenuContextValue = {
  open: boolean;
  initialFocus: DropdownMenuProps['initialFocus'];
  onOpenChange: (open: boolean) => void;
  idPrefix: string;
  triggerId?: string;
  contentId?: string;
  triggerRef: React.RefObject<HTMLElement | null>;
  floatingRef: React.RefObject<HTMLElement | null>;
  setReference: (node: HTMLElement | null) => void;
  setFloating: (node: HTMLElement | null) => void;
  floatingStyles: React.CSSProperties;
  menuItems: ReturnType<typeof useRovingCollection>;
};

const DropdownMenuContext =
  React.createContext<DropdownMenuContextValue | null>(null);

function useDropdownMenuContext() {
  const context = React.useContext(DropdownMenuContext);
  if (!context) {
    throw new Error(
      'DropdownMenu components must be wrapped in <DropdownMenu>'
    );
  }
  return context;
}

export type DropdownMenuProps = {
  /** On open, prefer the first enabled checked radio item, or start at the first enabled item. */
  initialFocus?: 'first' | 'selected';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: DropdownMenuPlacement;
  offset?: number;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
  children: React.ReactNode;
};

type DropdownMenuRootComponent = {
  (props: Readonly<DropdownMenuProps>): React.JSX.Element;
  displayName?: string;
};

const DropdownMenuRoot: DropdownMenuRootComponent = function DropdownMenu({
  open,
  defaultOpen = false,
  initialFocus = 'first',
  onOpenChange,
  placement = 'bottom',
  offset = 8,
  closeOnEscape = true,
  closeOnOutsideClick = true,
  children,
}: Readonly<DropdownMenuProps>): React.JSX.Element {
  const idPrefix = useId();
  const menuItems = useRovingCollection();
  const [currentOpen, handleOpenChange] = useControllableValue<boolean>(
    open,
    defaultOpen,
    onOpenChange
  );
  const {
    referenceRef: triggerRef,
    floatingRef,
    setReference,
    setFloating,
    floatingStyles,
  } = useFloatingPosition({
    open: currentOpen,
    side: placement,
    alignment: 'start',
    offset,
  });
  const { triggerId, contentId } = usePopupIds(triggerRef, floatingRef);
  useDismissibleLayer({
    open: currentOpen,
    referenceRef: triggerRef,
    floatingRef,
    closeOnEscape,
    closeOnOutsidePointerDown: closeOnOutsideClick,
    onDismiss: () => handleOpenChange(false),
  });
  const contextValue = React.useMemo(
    () => ({
      open: currentOpen,
      initialFocus,
      onOpenChange: handleOpenChange,
      idPrefix,
      triggerId,
      contentId,
      triggerRef,
      floatingRef,
      setReference,
      setFloating,
      floatingStyles,
      menuItems,
    }),
    [
      currentOpen,
      initialFocus,
      handleOpenChange,
      idPrefix,
      triggerId,
      contentId,
      triggerRef,
      floatingRef,
      setReference,
      setFloating,
      floatingStyles,
      menuItems,
    ]
  );

  return (
    <DropdownMenuContext.Provider value={contextValue}>
      {children}
    </DropdownMenuContext.Provider>
  );
};
DropdownMenuRoot.displayName = 'DropdownMenu';

export type DropdownMenuTriggerProps = {
  children: React.ReactNode;
  asChild?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>;

type DropdownMenuTriggerComponent = React.ForwardRefExoticComponent<
  Readonly<DropdownMenuTriggerProps> & React.RefAttributes<HTMLElement>
>;

const DropdownMenuTrigger: DropdownMenuTriggerComponent = React.forwardRef<
  HTMLElement,
  Readonly<DropdownMenuTriggerProps>
>(function DropdownMenuTrigger(
  { children, asChild = false, onClick, type, ...triggerProps },
  ref
) {
  const { open, onOpenChange, idPrefix, contentId, triggerRef, setReference } =
    useDropdownMenuContext();
  const mergedRef = useMergedRefs(
    ref,
    triggerRef,
    setReference as React.RefCallback<HTMLElement>
  );
  const handleClick: React.MouseEventHandler<HTMLElement> = (event) => {
    onClick?.(event as React.MouseEvent<HTMLButtonElement>);
    if (!event.defaultPrevented) {
      onOpenChange(!open);
    }
  };
  const referenceProps: React.HTMLAttributes<HTMLElement> = {
    id: `${idPrefix}-trigger`,
    ...triggerProps,
    onClick: handleClick,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': contentId,
  };

  if (asChild) {
    if (!React.isValidElement(children)) {
      throw new Error(
        'DropdownMenu.Trigger with asChild expects a single valid React element child.'
      );
    }

    return (
      <Slot ref={mergedRef} {...referenceProps} type={type ?? 'button'}>
        {children}
      </Slot>
    );
  }

  return (
    <button
      ref={mergedRef as React.Ref<HTMLButtonElement>}
      type={type ?? 'button'}
      {...(referenceProps as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  );
});
DropdownMenuTrigger.displayName = 'DropdownMenu.Trigger';

export type DropdownMenuContentProps = React.HTMLAttributes<HTMLDivElement> &
  FocusGuardLabels;

type DropdownMenuContentComponent = React.ForwardRefExoticComponent<
  Readonly<DropdownMenuContentProps> & React.RefAttributes<HTMLDivElement>
>;

const DropdownMenuContent: DropdownMenuContentComponent = React.forwardRef<
  HTMLDivElement,
  Readonly<DropdownMenuContentProps>
>(function DropdownMenuContent(
  {
    className,
    style,
    children,
    firstControlLabel,
    lastControlLabel,
    onKeyDown,
    ...props
  },
  ref
) {
  const {
    open,
    initialFocus,
    idPrefix,
    triggerId,
    triggerRef,
    floatingRef,
    setFloating,
    floatingStyles,
    menuItems,
  } = useDropdownMenuContext();

  // Tie observation to the actual node. A default-open menu can mount
  // after its owner while the dialog portal host is being connected.
  const watchMenu = React.useCallback(
    (content: HTMLDivElement) => {
      let focused: Element | null = null;
      const remember = () => {
        focused = content.ownerDocument.activeElement;
      };
      const repair = () => {
        if (
          !focused ||
          focused === content ||
          !content.isConnected ||
          content.closest('[inert]')
        )
          return;
        const active = content.ownerDocument.activeElement;
        if (active !== focused && active !== content.ownerDocument.body) return;
        const items = menuItems.getEnabledElements();
        if (!items.some((item) => item === focused))
          (items[0] ?? content).focus();
      };
      const observer = new MutationObserver(repair);
      observer.observe(content, {
        subtree: true,
        childList: true,
        attributeFilter: ['hidden', 'style', 'class', 'disabled', 'inert'],
      });
      content.addEventListener('focusin', remember);
      return () => {
        observer.disconnect();
        content.removeEventListener('focusin', remember);
      };
    },
    [menuItems]
  );
  const getInitialFocus = (content: HTMLElement) => {
    const items = menuItems.getEnabledElements();
    const selected =
      initialFocus === 'selected'
        ? items.find((item) =>
            item.matches('[role="menuitemradio"][aria-checked="true"]')
          )
        : undefined;
    return selected ?? items[0] ?? content;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const targetElement =
      event.target instanceof HTMLElement ? event.target : null;
    const currentItemId = menuItems.findItemIdByElement(targetElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (currentItemId) {
        menuItems.focusNext(currentItemId);
      } else {
        menuItems.focusFirst();
      }
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (currentItemId) {
        menuItems.focusPrevious(currentItemId);
      } else {
        menuItems.focusLast();
      }
    }

    if (event.key === 'Home') {
      event.preventDefault();
      menuItems.focusFirst();
    }

    if (event.key === 'End') {
      event.preventDefault();
      menuItems.focusLast();
    }
  };
  const contentRef = useMergedRefs<HTMLDivElement>(ref, setFloating, watchMenu);
  if (!open) return null;

  return (
    <Portal>
      <FocusScope
        contentRef={floatingRef}
        triggerRef={triggerRef}
        firstControlLabel={firstControlLabel}
        lastControlLabel={lastControlLabel}
        getInitialFocus={getInitialFocus}
      >
        <div
          id={`${idPrefix}-menu`}
          role='menu'
          aria-orientation='vertical'
          aria-labelledby={props['aria-label'] ? undefined : triggerId}
          ref={contentRef}
          className={clsx(styles.dropdown_menu, className)}
          style={{
            ...floatingStyles,
            ...style,
          }}
          tabIndex={-1}
          {...props}
          onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
        >
          {children}
        </div>
      </FocusScope>
    </Portal>
  );
});
DropdownMenuContent.displayName = 'DropdownMenu.Content';

export type DropdownMenuItemProps =
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    destructive?: boolean;
    disabled?: boolean;
    onSelect?: () => void;
  };

type DropdownMenuItemComponent = React.ForwardRefExoticComponent<
  Readonly<DropdownMenuItemProps> & React.RefAttributes<HTMLButtonElement>
>;

const DropdownMenuItem: DropdownMenuItemComponent = React.forwardRef<
  HTMLButtonElement,
  Readonly<DropdownMenuItemProps>
>(function DropdownMenuItem(
  { disabled, destructive, onSelect, onClick, className, children, ...props },
  ref
) {
  const { onOpenChange, menuItems } = useDropdownMenuContext();
  const itemRef = useRef<HTMLButtonElement | null>(null);
  const itemId = useId();
  const mergedRef = useMergedRefs(ref, itemRef);

  useEffect(() => {
    menuItems.registerItem(itemId, itemRef.current, {
      disabled: Boolean(disabled),
    });

    return () => {
      menuItems.unregisterItem(itemId);
    };
  }, [menuItems, itemId, disabled]);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    onSelect?.();
    onClick?.(event);
    onOpenChange(false);
  };

  return (
    <div className={styles.dropdown_menu_item_container}>
      <button
        ref={mergedRef}
        type='button'
        role='menuitem'
        disabled={disabled}
        onClick={handleClick}
        className={clsx(styles.dropdown_menu_item, className, {
          [styles.dropdown_menu_item_destructive]: destructive,
        })}
        {...props}
      >
        {children}
      </button>
    </div>
  );
});
DropdownMenuItem.displayName = 'DropdownMenu.Item';

type RadioGroupValue = {
  value: string;
  onValueChange: (value: string) => void;
};

const RadioGroupContext = React.createContext<
  (RadioGroupValue & { values: Set<string> }) | null
>(null);

export type DropdownMenuRadioGroupProps = RadioGroupValue &
  Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> &
  ({ 'aria-label': string } | { 'aria-labelledby': string });

const DropdownMenuRadioGroup: React.ForwardRefExoticComponent<
  DropdownMenuRadioGroupProps & React.RefAttributes<HTMLDivElement>
> = React.forwardRef<HTMLDivElement, DropdownMenuRadioGroupProps>(
  function DropdownMenuRadioGroup(
    { value, onValueChange, children, ...props },
    ref
  ) {
    const [values] = React.useState(() => new Set<string>());
    const group = React.useMemo(
      () => ({ value, onValueChange, values }),
      [value, onValueChange, values]
    );
    return (
      <RadioGroupContext.Provider value={group}>
        {/* biome-ignore lint/a11y/useSemanticElements: group menuitemradio commands within a menu without a form fieldset. */}
        <div {...props} ref={ref} role='group'>
          {children}
        </div>
      </RadioGroupContext.Provider>
    );
  }
);
DropdownMenuRadioGroup.displayName = 'DropdownMenu.RadioGroup';

export type DropdownMenuRadioItemProps = Omit<
  DropdownMenuItemProps,
  'value' | 'role' | 'aria-checked' | 'onSelect'
> & {
  /** Unique within this RadioGroup. */
  value: string;
  onSelect?: () => void;
};

const DropdownMenuRadioItem: React.ForwardRefExoticComponent<
  DropdownMenuRadioItemProps & React.RefAttributes<HTMLButtonElement>
> = React.forwardRef<HTMLButtonElement, DropdownMenuRadioItemProps>(
  function DropdownMenuRadioItem({ value, onSelect, ...props }, ref) {
    const group = React.useContext(RadioGroupContext);
    if (!group) {
      throw new Error(
        'DropdownMenu.RadioItem must be wrapped in <DropdownMenu.RadioGroup>'
      );
    }
    const { values } = group;
    useEffect(() => {
      if (values.has(value)) {
        throw new Error(
          'DropdownMenu.RadioItem values must be unique within a RadioGroup'
        );
      }
      values.add(value);
      return () => {
        values.delete(value);
      };
    }, [values, value]);
    const checked = group.value === value;
    return (
      <DropdownMenuItem
        {...props}
        ref={ref}
        role='menuitemradio'
        aria-checked={checked}
        value={value}
        onSelect={() => {
          onSelect?.();
          if (!checked) group.onValueChange(value);
        }}
      />
    );
  }
);
DropdownMenuRadioItem.displayName = 'DropdownMenu.RadioItem';

type DropdownMenuComponent = typeof DropdownMenuRoot & {
  Trigger: typeof DropdownMenuTrigger;
  Content: typeof DropdownMenuContent;
  Item: typeof DropdownMenuItem;
  RadioGroup: typeof DropdownMenuRadioGroup;
  RadioItem: typeof DropdownMenuRadioItem;
};

export const DropdownMenu: DropdownMenuComponent = Object.assign(
  DropdownMenuRoot,
  {
    Trigger: DropdownMenuTrigger,
    Content: DropdownMenuContent,
    Item: DropdownMenuItem,
    RadioGroup: DropdownMenuRadioGroup,
    RadioItem: DropdownMenuRadioItem,
  }
);

export default DropdownMenu;
