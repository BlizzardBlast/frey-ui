import clsx from 'clsx';
import React from 'react';
import { useMergedRefs } from './mergeRefs';

type AnyProps = Record<string, unknown>;
type AnyEvent = {
  defaultPrevented?: boolean;
};

type EventHandler<EventType = AnyEvent> = (event: EventType) => void;

function isEventHandler(
  propName: string,
  value: unknown
): value is EventHandler {
  return propName.startsWith('on') && typeof value === 'function';
}

export function composeEventHandlers<EventType>(
  childHandler?: EventHandler<EventType>,
  slotHandler?: EventHandler<EventType>
): EventHandler<EventType> {
  return (event) => {
    childHandler?.(event);

    if (!(event as AnyEvent).defaultPrevented) {
      slotHandler?.(event);
    }
  };
}

function preventActivation(event: React.MouseEvent<HTMLElement>): void {
  event.preventDefault();
  event.stopPropagation();
}

// Capture disabled link activation before either composed handler can run.
const disabledSlotProps = {
  'aria-disabled': true,
  onClick: undefined,
  onAuxClick: undefined,
  onClickCapture: preventActivation,
  onAuxClickCapture: preventActivation,
};

function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const mergedProps: AnyProps = {
    ...slotProps,
    ...childProps,
  };

  if (slotProps.style || childProps.style) {
    mergedProps.style = {
      ...(slotProps.style as React.CSSProperties | undefined),
      ...(childProps.style as React.CSSProperties | undefined),
    };
  }

  if (slotProps.className || childProps.className) {
    mergedProps.className = clsx(
      slotProps.className as string | undefined,
      childProps.className as string | undefined
    );
  }

  if ('aria-describedby' in mergedProps) {
    const ids = [childProps['aria-describedby'], slotProps['aria-describedby']]
      .filter((value) => typeof value === 'string')
      .join(' ')
      .trim()
      .split(/\s+/);
    mergedProps['aria-describedby'] = [...new Set(ids)].join(' ') || undefined;
  }

  if (slotProps['aria-invalid'] === true) mergedProps['aria-invalid'] = true;

  for (const propName of Object.keys(slotProps)) {
    const slotValue = slotProps[propName];
    const childValue = childProps[propName];

    if (isEventHandler(propName, slotValue)) {
      mergedProps[propName] = composeEventHandlers(
        childValue as EventHandler | undefined,
        slotValue
      );
    }
  }

  return mergedProps;
}

function getElementRef(
  element: React.ReactElement
): React.Ref<unknown> | undefined {
  // Reading element.ref in React 19 or props.ref in React 18 may warn.
  const legacy = Object.getOwnPropertyDescriptor(element, 'ref')?.value;
  return legacy ?? (element.props as { ref?: React.Ref<unknown> }).ref;
}

export type SlotProps = React.HTMLAttributes<HTMLElement> & {
  children: React.ReactElement;
  disabled?: boolean;
  type?: React.ButtonHTMLAttributes<HTMLButtonElement>['type'];
};

export const Slot: React.ForwardRefExoticComponent<
  SlotProps & React.RefAttributes<HTMLElement>
> = React.forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, type, disabled, ...slotProps },
  forwardedRef
) {
  const childRef = React.isValidElement(children)
    ? getElementRef(children)
    : undefined;
  const ref = useMergedRefs(childRef as React.Ref<HTMLElement>, forwardedRef);
  if (!React.isValidElement(children)) {
    return null;
  }
  if (children.type === React.Fragment) {
    throw new Error(
      'asChild requires a single element that can receive props and a ref. React fragments are not supported.'
    );
  }

  const mergedProps = mergeProps(slotProps, children.props as AnyProps);
  if (children.type === 'button') {
    mergedProps.type ??= type ?? 'button';
  }
  if (disabled) {
    // Apply last so the child cannot re-enable the trigger or run capture handlers.
    Object.assign(mergedProps, disabledSlotProps);
    if (
      typeof children.type !== 'string' ||
      children.type === 'button' ||
      children.type === 'input'
    ) {
      mergedProps.disabled = true;
    }
  }

  return React.cloneElement(children, {
    ...mergedProps,
    ref,
  } as Record<string, unknown>);
});

Slot.displayName = 'Slot';
