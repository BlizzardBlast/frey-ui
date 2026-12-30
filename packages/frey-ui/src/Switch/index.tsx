import clsx from 'clsx';
import React, { useId } from 'react';
import { useControllableValue } from '../hooks/useControllableState';
import { useFormReset } from '../hooks/useFormReset';
import { useMergedRefs } from '../utils/mergeRefs';
import styles from './switch.module.css';

export type SwitchSize = 'sm' | 'md' | 'lg';

export type SwitchProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size' | 'className' | 'style'
> & {
  label: string;
  hideLabel?: boolean;
  size?: SwitchSize;
  className?: string;
  style?: React.CSSProperties;
};

type SwitchComponent = React.ForwardRefExoticComponent<
  Readonly<SwitchProps> & React.RefAttributes<HTMLInputElement>
>;

const SizeClassMap: Record<SwitchSize, string> = {
  sm: styles['switch-sm'],
  md: styles['switch-md'],
  lg: styles['switch-lg'],
};

const Switch: SwitchComponent = React.forwardRef<
  HTMLInputElement,
  Readonly<SwitchProps>
>(function Switch(
  {
    label,
    hideLabel = false,
    size = 'md',
    className,
    style,
    id,
    disabled = false,
    onChange,
    onKeyDown,
    checked,
    defaultChecked,
    ...inputProps
  },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [currentChecked, setCurrentChecked, resetValue] =
    useControllableValue<boolean>(checked, Boolean(defaultChecked));

  const ownerRef = React.useRef<HTMLInputElement>(null);
  const mergedRef = useMergedRefs(ownerRef, ref);
  useFormReset(ownerRef, (input) => {
    input.checked = resetValue();
  });
  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (event) => {
    setCurrentChecked(event.target.checked);

    onChange?.(event);
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (
    event
  ) => {
    onKeyDown?.(event);
    if (event.key === 'Enter' && !disabled && !event.defaultPrevented) {
      event.preventDefault();
      event.currentTarget.click();
    }
  };

  return (
    <div className={clsx(styles['switch-container'], className)} style={style}>
      <span
        className={clsx(styles.switch, SizeClassMap[size], {
          [styles['switch-disabled']]: disabled,
        })}
        aria-disabled={disabled || undefined}
      >
        <input
          type='checkbox'
          role='switch'
          id={inputId}
          checked={currentChecked}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-checked={currentChecked}
          ref={mergedRef}
          {...inputProps}
        />
        <span className={styles.slider} aria-hidden='true'></span>
      </span>
      <label
        htmlFor={inputId}
        className={clsx(styles.label, {
          [styles.visually_hidden]: hideLabel,
        })}
      >
        {label}
      </label>
    </div>
  );
});

Switch.displayName = 'Switch';

export default Switch;
