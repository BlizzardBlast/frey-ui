import React from 'react';
import { useClientLayoutEffect } from './useClientLayoutEffect';

// Resolve the owner at dispatch time. An input's form attribute can point
// outside the subtree, and its owner can be replaced without a React render.
export function useFormReset<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  reset: (node: T) => void
): void {
  const latest = React.useRef(reset);
  useClientLayoutEffect(() => {
    latest.current = reset;
  });
  useClientLayoutEffect(() => {
    const doc = ref.current?.ownerDocument;
    if (!doc) return;
    const pending = new Set<() => void>();
    const handle = (event: Event) => {
      const node = ref.current;
      if (!node) return;
      const owner =
        node instanceof HTMLInputElement ? node.form : node.closest('form');
      if (event.target !== owner) return;
      // Wait for the native default action and all cancellation handlers.
      // An input event after reset belongs to the next edit and must win.
      const cancel = () => {
        clearTimeout(timer);
        node.removeEventListener('input', cancel, true);
        pending.delete(cancel);
      };
      const timer = setTimeout(() => {
        cancel();
        if (!event.defaultPrevented && ref.current === node)
          latest.current(node);
      });
      pending.add(cancel);
      node.addEventListener('input', cancel, true);
    };
    doc.addEventListener('reset', handle, true);
    return () => {
      doc.removeEventListener('reset', handle, true);
      for (const cancel of pending) cancel();
    };
  }, [ref]);
}

export function useRadioGroupReset(
  ref: React.RefObject<HTMLDivElement | null>,
  name: string,
  reset: () => string | null
): void {
  useFormReset(ref, (group) => {
    const value = reset();
    for (const input of group.querySelectorAll<HTMLInputElement>(
      'input[type="radio"]'
    )) {
      if (input.name === name) input.checked = input.value === value;
    }
  });
}
