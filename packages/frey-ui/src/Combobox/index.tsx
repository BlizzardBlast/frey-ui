import clsx from 'clsx';
import React from 'react';
import Field from '../Field';
import { useControllableValue } from '../hooks/useControllableState';
import { useFormReset } from '../hooks/useFormReset';
import { isCompositionKey, useListboxInput } from '../hooks/useListboxInput';
import { ChevronDownIcon } from '../Icons';
import { computeAriaProps } from '../utils/aria';
import { useMergedRefs } from '../utils/mergeRefs';
import styles from './combobox.module.css';

export type ComboboxSize = 'sm' | 'md' | 'lg';

export type ComboboxOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type ComboboxProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  | 'type'
  | 'size'
  | 'className'
  | 'style'
  | 'value'
  | 'defaultValue'
  | 'onChange'
> & {
  label: string;
  options: ReadonlyArray<ComboboxOption>;
  hideLabel?: boolean;
  error?: string;
  helperText?: string;
  size?: ComboboxSize;
  value?: string;
  defaultValue?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  noResultsText?: string;
  className?: string;
  style?: React.CSSProperties;
};

type ComboboxComponent = React.ForwardRefExoticComponent<
  Readonly<ComboboxProps> & React.RefAttributes<HTMLInputElement>
>;

const SizeClassMap: Record<ComboboxSize, string> = {
  sm: styles.combobox_input_sm,
  md: styles.combobox_input_md,
  lg: styles.combobox_input_lg,
};

function findNextEnabledOptionIndex(
  options: ReadonlyArray<ComboboxOption>,
  startIndex: number,
  direction: 1 | -1
) {
  if (options.length === 0) {
    return -1;
  }

  let currentIndex = startIndex < 0 && direction < 0 ? 0 : startIndex;

  for (const _option of options) {
    currentIndex = (currentIndex + direction + options.length) % options.length;
    if (!options[currentIndex]?.disabled) {
      return currentIndex;
    }
  }

  return -1;
}

function dispatchInputChangeEvent(input: HTMLInputElement, nextValue: string) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    globalThis.HTMLInputElement.prototype,
    'value'
  )?.set;

  const setInputValue =
    nativeInputValueSetter ??
    function setInputValueFallback(this: HTMLInputElement, value: string) {
      this.value = value;
    };

  setInputValue.call(input, nextValue);

  input.dispatchEvent(new Event('input', { bubbles: true }));
}

const Combobox: ComboboxComponent = React.forwardRef<
  HTMLInputElement,
  Readonly<ComboboxProps>
>(function Combobox(
  {
    label,
    options,
    hideLabel = false,
    error,
    helperText,
    size = 'md',
    value,
    defaultValue,
    onChange,
    noResultsText = 'No results found',
    className,
    style,
    id,
    disabled = false,
    readOnly = false,
    required = false,
    autoComplete,
    onFocus,
    onBlur,
    onClick,
    onKeyDown,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    ...inputProps
  },
  ref
) {
  const [currentValue, setCurrentValue, resetValue] =
    useControllableValue<string>(value, defaultValue ?? '');
  const [open, setOpen] = React.useState(false);
  const [activeValue, setActiveValue] = React.useState<string | null>(null);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const mergedInputRef = useMergedRefs(inputRef, ref);
  const suppressOpenOnNextInputChangeRef = React.useRef(false);

  const query = currentValue.trim().toLowerCase();
  const filteredOptions = React.useMemo(() => {
    // An ambiguous value cannot identify a candidate, even if filtering hides its twin.
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const { value } of options) {
      if (seen.has(value)) duplicates.add(value);
      seen.add(value);
    }
    return options.filter((option) => {
      if (duplicates.has(option.value)) return false;
      const candidate = `${option.label} ${option.value}`.toLowerCase();
      return candidate.includes(query);
    });
  }, [options, query]);

  function enabledIndex(value: string | null) {
    const index = filteredOptions.findIndex((option) => option.value === value);
    if (index < 0 || filteredOptions[index].disabled) return -1;
    return index;
  }
  const activeIndex = enabledIndex(activeValue);
  const locked = disabled || readOnly;
  const composing = useListboxInput(inputRef, open ? activeIndex : null, query);
  const closeOptions = React.useCallback(() => {
    setOpen(false);
    setActiveValue(null);
  }, []);

  useFormReset(inputRef, (input) => {
    input.value = resetValue();
    closeOptions();
  });
  function selectOption(value: string) {
    const option = filteredOptions[enabledIndex(value)];
    if (locked || !option) return;
    setCurrentValue(option.label);
    closeOptions();
    if (onChange && inputRef.current) {
      suppressOpenOnNextInputChangeRef.current = true;
      dispatchInputChangeEvent(inputRef.current, option.label);
      suppressOpenOnNextInputChangeRef.current = false;
    }
  }

  React.useEffect(() => {
    if (locked) {
      closeOptions();
    }
  }, [closeOptions, locked]);

  React.useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        rootRef.current &&
        event.target instanceof Node &&
        !rootRef.current.contains(event.target)
      ) {
        closeOptions();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [closeOptions, open]);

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
      {({ inputId, labelId, describedBy, hasError }) => {
        const listboxId = `${inputId}-listbox`;
        const activeOptionId =
          activeIndex >= 0 && activeIndex < filteredOptions.length
            ? `${inputId}-option-${activeIndex}`
            : undefined;
        const isPopupVisible = open && !locked;
        const isListboxVisible = isPopupVisible && filteredOptions.length > 0;

        const handleInputChange: React.ChangeEventHandler<HTMLInputElement> = (
          event
        ) => {
          const shouldKeepClosed = suppressOpenOnNextInputChangeRef.current;
          suppressOpenOnNextInputChangeRef.current = false;

          setCurrentValue(event.target.value);

          if (!shouldKeepClosed) {
            setOpen(true);
            setActiveValue(null);
          }

          onChange?.(event);
        };

        const handleInputFocus: React.FocusEventHandler<HTMLInputElement> = (
          event
        ) => {
          onFocus?.(event);
          if (!event.defaultPrevented && !locked) {
            setOpen(true);
          }
        };

        const handleInputBlur: React.FocusEventHandler<HTMLInputElement> = (
          event
        ) => {
          onBlur?.(event);
          const nextFocused = event.relatedTarget;

          if (
            !nextFocused ||
            (nextFocused instanceof Node &&
              rootRef.current &&
              !rootRef.current.contains(nextFocused))
          ) {
            closeOptions();
          }
        };

        const handleInputClick: React.MouseEventHandler<HTMLInputElement> = (
          event
        ) => {
          onClick?.(event);
          if (!event.defaultPrevented && !locked) {
            setOpen(true);
          }
        };

        const handleInputKeyDown: React.KeyboardEventHandler<
          HTMLInputElement
        > = (event) => {
          onKeyDown?.(event);
          if (
            event.defaultPrevented ||
            locked ||
            isCompositionKey(event, composing.current)
          ) {
            return;
          }

          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            const index = findNextEnabledOptionIndex(
              filteredOptions,
              activeIndex,
              event.key === 'ArrowDown' ? 1 : -1
            );
            setActiveValue(filteredOptions[index]?.value ?? null);
            return;
          }
          if (event.key === 'Enter' && open && activeValue !== null) {
            event.preventDefault();
            selectOption(activeValue);
            return;
          }

          if (event.key === 'Escape' && open) {
            event.preventDefault();
            closeOptions();
          }
        };

        return (
          <div ref={rootRef} className={styles.combobox_root}>
            <div className={styles.combobox_input_wrapper}>
              <input
                ref={mergedInputRef}
                id={inputId}
                type='text'
                role='combobox'
                value={currentValue}
                disabled={disabled}
                required={required}
                readOnly={readOnly}
                autoComplete={autoComplete ?? 'off'}
                aria-autocomplete='list'
                aria-haspopup='listbox'
                aria-expanded={isListboxVisible}
                aria-controls={isListboxVisible ? listboxId : undefined}
                aria-activedescendant={
                  isListboxVisible ? activeOptionId : undefined
                }
                className={clsx(
                  styles.combobox_input,
                  SizeClassMap[size],
                  hasError && styles.combobox_input_error
                )}
                onChange={handleInputChange}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
                onClick={handleInputClick}
                onKeyDown={handleInputKeyDown}
                {...computeAriaProps(
                  hasError,
                  describedBy,
                  ariaDescribedBy,
                  ariaInvalid
                )}
                {...inputProps}
              />
              <ChevronDownIcon className={styles.combobox_icon} size={16} />
            </div>

            {isPopupVisible && !isListboxVisible && (
              <div
                role='status'
                aria-live='polite'
                className={styles.combobox_listbox}
              >
                <p className={styles.combobox_empty_state}>{noResultsText}</p>
              </div>
            )}

            {isListboxVisible && (
              <div
                id={listboxId}
                role='listbox'
                aria-labelledby={labelId}
                className={styles.combobox_listbox}
              >
                {filteredOptions.map((option, index) => {
                  const isActive = activeIndex === index;
                  const isDisabled = Boolean(option.disabled);

                  return (
                    <button
                      key={option.value}
                      id={`${inputId}-option-${index}`}
                      type='button'
                      role='option'
                      disabled={isDisabled}
                      tabIndex={-1}
                      aria-selected={isActive}
                      aria-disabled={isDisabled || undefined}
                      className={clsx(styles.combobox_option, {
                        [styles.combobox_option_active]: isActive,
                        [styles.combobox_option_disabled]: isDisabled,
                      })}
                      onMouseEnter={
                        isDisabled
                          ? undefined
                          : () => setActiveValue(option.value)
                      }
                      onMouseDown={
                        isDisabled
                          ? undefined
                          : (event) => {
                              event.preventDefault();
                            }
                      }
                      onClick={
                        isDisabled
                          ? undefined
                          : () => selectOption(option.value)
                      }
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      }}
    </Field>
  );
});

Combobox.displayName = 'Combobox';

export default Combobox;
