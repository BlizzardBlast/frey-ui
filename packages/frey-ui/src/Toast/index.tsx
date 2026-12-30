import clsx from 'clsx';
import React from 'react';
import {
  CircleCheckIcon,
  CircleInfoIcon,
  CircleXIcon,
  CloseIcon,
  TriangleAlertIcon,
} from '../Icons';
import Portal from '../utils/Portal';
import styles from './toast.module.css';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export type ToastPlacement =
  'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastOptions = {
  id?: string;
  title?: string;
  description: string;
  variant?: ToastVariant;
  duration?: number;
  action?: ToastAction;
};

export type ToastProviderProps = {
  children: React.ReactNode;
  placement?: ToastPlacement;
  limit?: number;
  className?: string;
  style?: React.CSSProperties;
};

type ToastRecord = Required<Pick<ToastOptions, 'description'>> &
  Omit<ToastOptions, 'description'> & {
    id: string;
    variant: ToastVariant;
    duration: number;
  };

type ToastContextValue = {
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

const VariantIconMap: Record<ToastVariant, React.ReactNode> = {
  info: <CircleInfoIcon size='lg' className={styles.toast_icon_svg} />,
  success: <CircleCheckIcon size='lg' className={styles.toast_icon_svg} />,
  warning: <TriangleAlertIcon size='lg' className={styles.toast_icon_svg} />,
  error: <CircleXIcon size='lg' className={styles.toast_icon_svg} />,
};

const PlacementClassMap: Record<ToastPlacement, string> = {
  'top-right': styles.toast_viewport_top_right,
  'top-left': styles.toast_viewport_top_left,
  'bottom-right': styles.toast_viewport_bottom_right,
  'bottom-left': styles.toast_viewport_bottom_left,
};

let toastCounter = 0;

function generateToastId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  toastCounter += 1;
  return `toast-${toastCounter}`;
}

function ToastItem({
  toastItem,
  dismiss,
}: Readonly<{ toastItem: ToastRecord; dismiss: (item: ToastRecord) => void }>) {
  // Start timers only for committed notifications. Replacement or eviction
  // cleans up the prior timer without restarting unrelated notifications.
  React.useEffect(() => {
    if (toastItem.duration <= 0 || !Number.isFinite(toastItem.duration)) return;
    const timer = setTimeout(() => dismiss(toastItem), toastItem.duration);
    return () => clearTimeout(timer);
  }, [toastItem, dismiss]);
  return (
    <li className={styles.toast_list_item}>
      <output
        className={clsx(styles.toast, styles[`toast_${toastItem.variant}`])}
        aria-live={toastItem.variant === 'error' ? 'assertive' : 'polite'}
        aria-atomic='true'
      >
        <span className={styles.toast_icon}>
          {VariantIconMap[toastItem.variant]}
        </span>

        <span className={styles.toast_body}>
          {toastItem.title && (
            <strong className={styles.toast_title}>{toastItem.title}</strong>
          )}
          <span className={styles.toast_description}>
            {toastItem.description}
          </span>
        </span>

        {toastItem.action && (
          <button
            type='button'
            className={styles.toast_action}
            onClick={() => {
              toastItem.action?.onClick();
              dismiss(toastItem);
            }}
          >
            {toastItem.action.label}
          </button>
        )}

        <button
          type='button'
          className={styles.toast_close}
          onClick={() => dismiss(toastItem)}
          aria-label='Dismiss notification'
        >
          <CloseIcon size='sm' />
        </button>
      </output>
    </li>
  );
}

export function ToastProvider({
  children,
  placement = 'top-right',
  limit = 4,
  className,
  style,
}: Readonly<ToastProviderProps>): React.JSX.Element {
  const [toasts, setToasts] = React.useState<ReadonlyArray<ToastRecord>>([]);
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 4;
  // Apply the current limit here, even for a toast queued by an older callback.
  if (toasts.length > safeLimit) setToasts(toasts.slice(0, safeLimit));
  const dismiss = React.useCallback((target: string | ToastRecord) => {
    setToasts((current) =>
      current.filter((item) => item !== target && item.id !== target)
    );
  }, []);
  const dismissAll = React.useCallback(() => setToasts([]), []);

  const toast = React.useCallback((options: ToastOptions) => {
    const id = options.id ?? generateToastId();
    const duration =
      typeof options.duration === 'number' ? options.duration : 4000;
    const nextToast: ToastRecord = {
      id,
      title: options.title,
      description: options.description,
      variant: options.variant ?? 'info',
      duration,
      action: options.action,
    };

    setToasts((current) => [
      nextToast,
      ...current.filter((item) => item.id !== id),
    ]);
    return id;
  }, []);

  const contextValue = React.useMemo(
    () => ({ toast, dismiss, dismissAll }),
    [dismiss, dismissAll, toast]
  );

  const viewport = (
    <section
      className={clsx(
        styles.toast_viewport,
        PlacementClassMap[placement],
        className
      )}
      style={style}
      aria-label='Notifications'
    >
      <ol className={styles.toast_list}>
        {toasts.map((toastItem) => (
          <ToastItem
            key={toastItem.id}
            toastItem={toastItem}
            dismiss={dismiss}
          />
        ))}
      </ol>
    </section>
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {typeof document === 'undefined' ? viewport : <Portal>{viewport}</Portal>}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const contextValue = React.useContext(ToastContext);

  if (!contextValue) {
    throw new Error('useToast must be used within a ToastProvider.');
  }

  return contextValue;
}
