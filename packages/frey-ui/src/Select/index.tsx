import clsx from 'clsx';
import React from 'react';
import Field from '../Field';
import { useClientLayoutEffect } from '../hooks/useClientLayoutEffect';
import { ChevronDownIcon } from '../Icons';
import { computeAriaProps } from '../utils/aria';
import { useMergedRefs } from '../utils/mergeRefs';
import styles from './select.module.css';

export type SelectSize = 'sm' | 'md' | 'lg';

export type SelectProps = Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  'size' | 'className' | 'style'
> & {
  label: string;
  hideLabel?: boolean;
  error?: string;
  helperText?: string;
  placeholder?: string;
  size?: SelectSize;
  className?: string;
  style?: React.CSSProperties;
};

type SelectComponent = React.ForwardRefExoticComponent<
  Readonly<SelectProps> & React.RefAttributes<HTMLSelectElement>
>;

const SizeClassMap: Record<SelectSize, string> = {
  sm: styles.select_sm,
  md: styles.select_md,
  lg: styles.select_lg,
};

const Select: SelectComponent = React.forwardRef<
  HTMLSelectElement,
  Readonly<SelectProps>
>(function Select(
  {
    label,
    hideLabel = false,
    error,
    helperText,
    placeholder,
    size = 'md',
    className,
    style,
    id,
    disabled = false,
    required = false,
    multiple = false,
    value,
    defaultValue,
    children,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    ...selectProps
  },
  ref
) {
  const selectRef = React.useRef<HTMLSelectElement>(null);
  const mergedRef = useMergedRefs(selectRef, ref);

  // React controls selection, but form.reset() reads the native defaults.
  // Mirror the committed options so single and multiple selects reset silently.
  useClientLayoutEffect(() => {
    if (value === undefined || !selectRef.current) return;
    for (const option of selectRef.current.options) {
      if (option.defaultSelected !== option.selected) {
        option.defaultSelected = option.selected;
      }
    }
  });

  return (
    <Field
      label={label}
      hideLabel={hideLabel}
      error={error}
      helperText={helperText}
      disabled={disabled}
      required={required}
      id={id}
      className={className}
      style={style}
    >
      {({ inputId, describedBy, hasError }) => {
        return (
          <div className={styles.select_wrapper}>
            <select
              id={inputId}
              ref={mergedRef}
              disabled={disabled}
              required={required}
              multiple={multiple}
              value={value}
              defaultValue={
                defaultValue ??
                (placeholder && !multiple && value === undefined
                  ? ''
                  : undefined)
              }
              className={clsx(
                styles.select,
                SizeClassMap[size],
                hasError && styles.select_error,
                multiple && styles.select_multiple
              )}
              {...computeAriaProps(
                hasError,
                describedBy,
                ariaDescribedBy,
                ariaInvalid
              )}
              {...selectProps}
            >
              {placeholder && !multiple && (
                <option value='' disabled hidden>
                  {placeholder}
                </option>
              )}
              {children}
            </select>
            {!multiple && (
              <ChevronDownIcon className={styles.select_icon} size={16} />
            )}
          </div>
        );
      }}
    </Field>
  );
});

Select.displayName = 'Select';

export default Select;
