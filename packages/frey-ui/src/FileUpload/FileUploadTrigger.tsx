import React from 'react';
import { computeAriaProps } from '../utils/aria';
import { useMergedRefs } from '../utils/mergeRefs';
import { Slot } from '../utils/slot';
import { useFileUploadContext } from './FileUploadContext';

export type FileUploadTriggerProps = {
  children: React.ReactNode;
  asChild?: boolean;
} & Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'disabled'
> & {
    disabled?: boolean;
  };

type FileUploadTriggerComponent = React.ForwardRefExoticComponent<
  Readonly<FileUploadTriggerProps> & React.RefAttributes<HTMLElement>
>;

export const FileUploadTrigger: FileUploadTriggerComponent = React.forwardRef<
  HTMLElement,
  Readonly<FileUploadTriggerProps>
>(function FileUploadTrigger(
  {
    children,
    asChild = false,
    disabled: disabledProp,
    onClick,
    type,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    ...triggerProps
  },
  forwardedRef
) {
  const context = useFileUploadContext();
  const disabled = context.disabled || Boolean(disabledProp);
  const ref = useMergedRefs<HTMLElement>(
    forwardedRef,
    context.triggerRef as React.Ref<HTMLElement>
  );

  const handleClick: React.MouseEventHandler<HTMLElement> = (event) => {
    onClick?.(event as React.MouseEvent<HTMLButtonElement>);

    if (event.defaultPrevented || disabled) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    context.openFileDialog();
  };

  const accessibilityProps = {
    'aria-controls': context.inputId,
    ...computeAriaProps(
      context.hasError,
      context.describedBy,
      ariaDescribedBy,
      ariaInvalid
    ),
    'aria-disabled': disabled || undefined,
    'data-disabled': disabled ? true : undefined,
  };

  if (asChild) {
    if (!React.isValidElement(children)) {
      throw new Error(
        'FileUpload.Trigger with asChild expects a single valid React element child; fragments are not supported.'
      );
    }

    return (
      <Slot
        {...triggerProps}
        {...accessibilityProps}
        ref={ref}
        disabled={disabled}
        type={type ?? 'button'}
        onClick={handleClick}
      >
        {children}
      </Slot>
    );
  }

  return (
    <button
      {...triggerProps}
      {...accessibilityProps}
      ref={ref as React.Ref<HTMLButtonElement>}
      type={type ?? 'button'}
      disabled={disabled}
      onClick={handleClick as React.MouseEventHandler<HTMLButtonElement>}
    >
      {children}
    </button>
  );
});

FileUploadTrigger.displayName = 'FileUpload.Trigger';
