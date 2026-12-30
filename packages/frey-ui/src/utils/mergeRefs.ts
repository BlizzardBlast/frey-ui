import React from 'react';

export function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined>
): React.RefCallback<T> {
  // React 18 expects a void ref callback. Keep cleanup inside the composition.
  const cleanups: Array<(() => void) | undefined> = [];
  return (node) => {
    refs.forEach((ref, index) => {
      if (!ref) return;
      if (typeof ref !== 'function') {
        (ref as { current: T | null }).current = node;
        return;
      }
      const cleanup = cleanups[index];
      if (cleanup) {
        cleanups[index] = undefined;
        cleanup();
      } else {
        const result = ref(node);
        if (typeof result === 'function') cleanups[index] = result;
      }
    });
  };
}

export function useMergedRefs<T>(
  first: React.Ref<T> | undefined,
  second: React.Ref<T>,
  third?: React.Ref<T>
): React.RefCallback<T> {
  return React.useMemo(
    () => mergeRefs(first, second, third),
    [first, second, third]
  );
}
