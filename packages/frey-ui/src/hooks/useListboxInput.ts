import React from 'react';
import { getCssZoom } from '../utils/getCssZoom';
import { useClientLayoutEffect } from './useClientLayoutEffect';

// Both listboxes retain DOM focus on their text input.
export function useListboxInput(
  input: React.RefObject<HTMLInputElement | null>,
  active: string | number | null,
  query: string
): React.RefObject<boolean> {
  const composing = React.useRef(false);
  React.useEffect(() => {
    const node = input.current as HTMLInputElement;
    function start() {
      composing.current = true;
    }
    function end() {
      composing.current = false;
    }
    node.addEventListener('compositionstart', start);
    node.addEventListener('compositionend', end);
    node.addEventListener('blur', end);
    return () => {
      node.removeEventListener('compositionstart', start);
      node.removeEventListener('compositionend', end);
      node.removeEventListener('blur', end);
    };
  }, [input]);
  useClientLayoutEffect(() => {
    const node = input.current as HTMLInputElement;
    const id = node.getAttribute('aria-activedescendant');
    if (!id) return;
    const option = node.ownerDocument.getElementById(id);
    const list = option?.closest<HTMLElement>('[role="listbox"]');
    if (!list || !option) return;
    const zoom = getCssZoom(list);
    // Keep the list's padding around the option. Integer client sizes
    // can otherwise leave an edge clipped at fractional zoom.
    const style = getComputedStyle(list);
    const origin = list.getBoundingClientRect().top + list.clientTop * zoom;
    const top = origin + (Number.parseFloat(style.paddingTop) || 0) * zoom;
    const bottom =
      origin +
      (list.clientHeight - (Number.parseFloat(style.paddingBottom) || 0)) *
        zoom;
    const rect = option.getBoundingClientRect();
    const delta =
      rect.top < top ? rect.top - top : Math.max(0, rect.bottom - bottom);
    if (delta) list.scrollTop += delta / zoom;
  }, [input, active, query]);
  return composing;
}
export function isCompositionKey(
  event: React.KeyboardEvent<HTMLInputElement>,
  composing: boolean
): boolean {
  if (!composing && !event.nativeEvent.isComposing && event.keyCode !== 229)
    return false;
  if (
    event.key === 'Escape' ||
    (event.key === 'Enter' && !event.nativeEvent.isComposing)
  )
    event.preventDefault();
  return true;
}
