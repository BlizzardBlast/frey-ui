import { useCallback, useState } from 'react';

/**
 * Manages a value that can be either controlled (value supplied by parent)
 * or uncontrolled (managed internally with an optional callback).
 */
export function useControllableValue<Value>(
  controlled: Value | undefined,
  defaultValue: Value,
  onChange?: (value: Value) => void
): [Value, (next: Value) => void, () => Value] {
  const isControlled = controlled !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultValue);

  const value = isControlled ? controlled : uncontrolled;

  const setValue = useCallback(
    (next: Value) => {
      if (!isControlled) {
        setUncontrolled(next);
      }

      onChange?.(next);
    },
    [isControlled, onChange]
  );

  function reset(): Value {
    if (controlled !== undefined) return controlled;
    setUncontrolled(defaultValue);
    return defaultValue;
  }
  return [value, setValue, reset];
}
