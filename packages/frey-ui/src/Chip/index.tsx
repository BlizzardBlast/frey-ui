import clsx from 'clsx';
import React from 'react';
import type { PolymorphicComponentProps } from '../types/polymorphic';
import { composeEventHandlers } from '../utils/slot';
import styles from './chip.module.css';

export type Variant = 'default' | 'outlined';

export type ChipElement = 'button' | 'div' | 'span' | 'a';

type ChipElementNode<E extends ChipElement> = E extends 'button'
  ? HTMLButtonElement
  : E extends 'a'
    ? HTMLAnchorElement
    : E extends 'div'
      ? HTMLDivElement
      : HTMLSpanElement;

type ChipBaseProps = {
  label: string;
  variant?: Variant;
  style?: React.CSSProperties;
  className?: string;
};

export type ChipProps<E extends ChipElement = 'span'> =
  PolymorphicComponentProps<
    E,
    ChipBaseProps & {
      onClick?: React.MouseEventHandler<ChipElementNode<E>>;
      onKeyDown?: React.KeyboardEventHandler<ChipElementNode<E>>;
      children?: never;
    }
  >;

const VariantDefaultMap: Record<Variant, string> = {
  default: styles['chip-default'],
  outlined: styles['chip-outlined'],
};

const VariantClickableMap: Record<Variant, string> = {
  default: styles['chip-default-clickable'],
  outlined: styles['chip-outlined-clickable'],
};

type ChipComponent = (<E extends ChipElement = 'span'>(
  props: Readonly<ChipProps<E>> & { ref?: React.Ref<ChipElementNode<E>> }
) => React.ReactElement | null) & { displayName?: string };

function activateOnKeyDown(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    event.currentTarget.click();
  }
}

const Chip = React.forwardRef(function Chip<E extends ChipElement = 'span'>(
  {
    label,
    onClick,
    onKeyDown,
    role,
    tabIndex,
    as,
    style,
    className,
    variant = 'default',
    ...elementProps
  }: Readonly<ChipProps<E>>,
  ref: React.ForwardedRef<unknown>
) {
  const resolvedElement = as ?? (onClick ? 'button' : 'span');
  const Component = resolvedElement as React.ElementType;
  const href = 'href' in elementProps ? elementProps.href : undefined;
  const type = 'type' in elementProps ? elementProps.type : undefined;
  const hasHref = typeof href === 'string' && href.trim().length > 0;
  const isNativeAction =
    resolvedElement === 'button' || (resolvedElement === 'a' && hasHref);
  const isNonNativeInteractive = !isNativeAction && Boolean(onClick);
  const keyboardProps = isNonNativeInteractive
    ? {
        role: role ?? 'button',
        tabIndex: tabIndex ?? 0,
        onKeyDown: composeEventHandlers<
          React.KeyboardEvent<ChipElementNode<E>>
        >(onKeyDown, activateOnKeyDown),
      }
    : { role, tabIndex, onKeyDown };

  const classes = clsx(
    VariantDefaultMap[variant],
    {
      [VariantClickableMap[variant]]: isNativeAction || isNonNativeInteractive,
    },
    className
  );

  return (
    <Component
      {...elementProps}
      ref={ref}
      className={classes}
      onClick={onClick}
      style={style}
      href={hasHref ? href : undefined}
      type={type ?? (resolvedElement === 'button' ? 'button' : undefined)}
      {...keyboardProps}
    >
      <span className={styles['chip-text']}>{label}</span>
    </Component>
  );
}) as ChipComponent;

Chip.displayName = 'Chip';

export default Chip;
