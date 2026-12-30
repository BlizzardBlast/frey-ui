import React from 'react';
import { isSafari } from './platform';
import { focusableSelector, getTabbableElements } from './tabbable';

export type FocusGuardLabels = {
  firstControlLabel?: string;
  lastControlLabel?: string;
};

export type FocusScopeProps = FocusGuardLabels & {
  children: React.ReactNode;
  contentRef: React.RefObject<HTMLElement | null>;
  triggerRef: React.RefObject<HTMLElement | null>;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  getInitialFocus?: (content: HTMLElement) => HTMLElement;
  modal?: boolean;
  restoreFocus?: boolean;
};

type ModalAccessibilityManager = {
  layers: { content: HTMLElement; trigger: HTMLElement | null }[];
  observer: MutationObserver;
  cleanup?: () => void;
};

const modalAccessibilityManagers = new WeakMap<
  Document,
  ModalAccessibilityManager
>();
const focusGuardStyle: React.CSSProperties = {
  border: 0,
  clip: 'rect(0 0 0 0)',
  height: 1,
  margin: -1,
  overflow: 'hidden',
  padding: 0,
  position: 'fixed',
  whiteSpace: 'nowrap',
  width: 1,
  top: 0,
  left: 0,
};

type FocusGuardProps = {
  label: string;
  position: 'after' | 'before';
  onFocus: React.FocusEventHandler<HTMLSpanElement>;
};

function FocusGuard({
  label,
  position,
  onFocus,
}: Readonly<FocusGuardProps>): React.JSX.Element {
  // Safari VoiceOver only forwards virtual-cursor focus to a guard exposed as
  // a button. Keep the non-native span sentinel to avoid native activation
  // behavior: https://github.com/floating-ui/floating-ui/blob/master/packages/react/src/components/FocusGuard.tsx
  const guard = {
    'data-frey-focus-guard': position,
    onFocus,
    style: focusGuardStyle,
  };
  return typeof window !== 'undefined' && isSafari(window) ? (
    // biome-ignore lint/a11y/useSemanticElements: VoiceOver needs a button role without native button activation.
    <span {...guard} role='button' aria-label={label} tabIndex={0} />
  ) : (
    <span {...guard} aria-hidden tabIndex={-1} />
  );
}

function focusElement(element: HTMLElement | null, preventScroll = true): void {
  if (!element) return;
  try {
    element.focus({ preventScroll });
  } catch {
    element.focus();
  }
}

function trapTabKey(content: HTMLElement, event: KeyboardEvent): void {
  if (
    event.defaultPrevented ||
    event.key !== 'Tab' ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    !event.target ||
    !content.contains(event.target as Node)
  ) {
    return;
  }

  const tabbableElements = getTabbableElements(content);
  const activeElement = content.ownerDocument.activeElement;
  const currentIndex = tabbableElements.indexOf(activeElement as HTMLElement);
  let target: HTMLElement;

  if (tabbableElements.length === 0) {
    target = content;
  } else if (event.shiftKey) {
    const [lastTabbableElement] = tabbableElements.slice(-1);
    target =
      currentIndex > 0
        ? tabbableElements[currentIndex - 1]
        : lastTabbableElement;
  } else {
    target =
      currentIndex >= 0 && currentIndex < tabbableElements.length - 1
        ? tabbableElements[currentIndex + 1]
        : tabbableElements[0];
  }

  event.preventDefault();
  focusElement(target, false);
}

function hideOutsideContents(
  ownerDocument: Document,
  content: HTMLElement
): () => void {
  const liveSelector =
    '[aria-live="polite"], [aria-live="assertive"], [role="alert"], [role="log"], [role="status"], output';
  const liveRegions = [...ownerDocument.querySelectorAll(liveSelector)].filter(
    (region) => !region.matches('[aria-live="off"]')
  );
  const restore: (() => void)[] = [];
  const needsFallback = !('inert' in ownerDocument.body);
  function isolate(element: Element) {
    element.setAttribute('inert', '');
    restore.push(() => element.removeAttribute('inert'));
    if (!needsFallback) return;
    const hidden = element.getAttribute('aria-hidden');
    element.setAttribute('aria-hidden', 'true');
    restore.push(() => {
      if (hidden === null) element.removeAttribute('aria-hidden');
      else element.setAttribute('aria-hidden', hidden);
    });
    for (const node of [
      element,
      ...element.querySelectorAll(focusableSelector),
    ]) {
      if (!node.matches(focusableSelector)) continue;
      const tab = node.getAttribute('tabindex');
      node.setAttribute('tabindex', '-1');
      restore.push(() => {
        if (tab === null) node.removeAttribute('tabindex');
        else node.setAttribute('tabindex', tab);
      });
    }
  }
  function visit(element: Element, announcing = false) {
    if (element === content || element.matches('script, style, [inert]'))
      return;
    if (
      element.parentElement === content.parentElement &&
      element.hasAttribute('data-frey-focus-guard')
    )
      return;
    // A modal escapes ancestor inertness. Keep its portal traversable by
    // assistive technology and let showModal isolate the layers below it.
    if (
      element.matches('[data-frey-portal]') &&
      element.firstElementChild?.tagName === 'DIALOG' &&
      !element.contains(content)
    )
      return;
    // Keep announcement text, but never exempt a toast action or other control.
    const live = announcing || liveRegions.includes(element);
    if (
      element.contains(content) ||
      (live && !element.matches(focusableSelector)) ||
      (!live && liveRegions.some((region) => element.contains(region)))
    ) {
      for (const child of element.children) visit(child, live);
      return;
    }
    isolate(element);
  }
  for (const child of ownerDocument.body.children) visit(child);
  if (needsFallback) {
    const block = (event: Event) => {
      if (
        !(event.target instanceof Element) ||
        !event.target.closest('[inert]')
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === 'focusin') focusElement(content);
    };
    // Keep pointerdown available to the outside-dismiss listener.
    for (const type of ['click', 'mousedown', 'focusin']) {
      ownerDocument.addEventListener(type, block, true);
      restore.push(() => ownerDocument.removeEventListener(type, block, true));
    }
  }
  return () => {
    for (const undo of restore) undo();
  };
}

function topContent(manager: ModalAccessibilityManager) {
  return manager.layers[manager.layers.length - 1]?.content;
}

function refreshModalAccessibility(
  ownerDocument: Document,
  manager: ModalAccessibilityManager
): void {
  manager.cleanup?.();
  const top = topContent(manager);
  manager.cleanup = top && hideOutsideContents(ownerDocument, top);
}

function registerModalContent(
  content: HTMLElement,
  trigger: HTMLElement | null
): () => void {
  const ownerDocument = content.ownerDocument;
  let manager = modalAccessibilityManagers.get(ownerDocument);
  if (!manager) {
    // Portals and live announcements can mount after the scope's effect.
    const current: ModalAccessibilityManager = {
      layers: [],
      observer: new MutationObserver((changes) => {
        const top = topContent(current);
        if (top && changes.some(({ target }) => !top.contains(target))) {
          refreshModalAccessibility(ownerDocument, current);
        }
      }),
    };
    current.observer.observe(ownerDocument.body, {
      childList: true,
      subtree: true,
    });
    manager = current;
    modalAccessibilityManagers.set(ownerDocument, manager);
  }
  // Child effects can register first when both portals mount together.
  const layer = { content, trigger };
  const child = manager.layers.findIndex((other) =>
    content.contains(other.trigger)
  );
  manager.layers.splice(child < 0 ? manager.layers.length : child, 0, layer);
  refreshModalAccessibility(ownerDocument, manager);

  return () => {
    manager.layers.splice(manager.layers.indexOf(layer), 1);
    refreshModalAccessibility(ownerDocument, manager);
    if (manager.layers.length === 0) {
      manager.observer.disconnect();
      modalAccessibilityManagers.delete(ownerDocument);
    }
  };
}

function getInitialFocusTarget(
  content: HTMLElement,
  initialFocusRef?: React.RefObject<HTMLElement | null>
): HTMLElement {
  return initialFocusRef?.current ?? getTabbableElements(content)[0] ?? content;
}

export function FocusScope({
  children,
  contentRef,
  triggerRef,
  initialFocusRef,
  getInitialFocus,
  firstControlLabel = 'Move to first control',
  lastControlLabel = 'Move to last control',
  modal = true,
  restoreFocus = true,
}: Readonly<FocusScopeProps>): React.JSX.Element {
  // The opening policy belongs to this mount. Changing a selection must
  // never restart isolation or take focus from an item being explored.
  const openingFocus = React.useRef(getInitialFocus);
  const focusFirst = React.useCallback(() => {
    const content = contentRef.current;
    if (!content) return;
    focusElement(getTabbableElements(content)[0] ?? content, false);
  }, [contentRef]);
  const focusLast = React.useCallback(() => {
    const content = contentRef.current;
    if (!content) return;
    const tabbableElements = getTabbableElements(content);
    const [lastTabbableElement] = tabbableElements.slice(-1);
    focusElement(lastTabbableElement ?? content, false);
  }, [contentRef]);

  React.useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const cleanupOutsideContent = modal
      ? registerModalContent(content, triggerRef.current)
      : undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      trapTabKey(content, event);
    };
    let press: PointerEvent | undefined;
    const handlePointerDown = (event: PointerEvent) => {
      press = content.contains(event.target as Node) ? undefined : event;
    };
    if (modal) {
      content.ownerDocument.addEventListener('keydown', handleKeyDown);
      content.ownerDocument.addEventListener(
        'pointerdown',
        handlePointerDown,
        true
      );
    }
    let active = true;

    queueMicrotask(() => {
      if (!active || !content.isConnected) return;
      if (
        modal &&
        modalAccessibilityManagers
          .get(content.ownerDocument)
          ?.layers.slice(-1)[0]?.content !== content
      )
        return;
      if (!content.contains(content.ownerDocument.activeElement)) {
        focusElement(
          openingFocus.current?.(content) ??
            getInitialFocusTarget(content, initialFocusRef),
          !openingFocus.current
        );
      }
    });

    return () => {
      active = false;
      content.ownerDocument.removeEventListener('keydown', handleKeyDown);
      content.ownerDocument.removeEventListener(
        'pointerdown',
        handlePointerDown,
        true
      );
      cleanupOutsideContent?.();
      if (!restoreFocus) return;

      const activeElement = content.ownerDocument.activeElement;
      if (
        activeElement === content.ownerDocument.body ||
        activeElement === null ||
        content.contains(activeElement)
      ) {
        // An inert subtree retargets the press to its ancestor. Only hit-test
        // during that same press, after isolation has been lifted. Never
        // replay the click or move focus on a later controlled close.
        if (
          press?.eventPhase &&
          press.button === 0 &&
          !press.defaultPrevented
        ) {
          const target = content.ownerDocument
            .elementFromPoint(press.clientX, press.clientY)
            ?.closest<HTMLElement>(focusableSelector);
          // Suppress the following mousedown blur even on an empty gutter.
          press.preventDefault();
          if (target && !target.matches(':disabled')) {
            focusElement(target);
            return;
          }
        }
        focusElement(triggerRef.current);
      }
    };
  }, [contentRef, initialFocusRef, modal, restoreFocus, triggerRef]);

  return (
    <>
      {modal ? (
        <FocusGuard
          label={lastControlLabel}
          position='before'
          onFocus={focusLast}
        />
      ) : null}
      {children}
      {modal ? (
        <FocusGuard
          label={firstControlLabel}
          position='after'
          onFocus={focusFirst}
        />
      ) : null}
    </>
  );
}
