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
  const liveRegions = [
    ...ownerDocument.querySelectorAll<HTMLElement>(
      '[aria-live], [role="alert"], [role="log"], [role="marquee"], [role="status"], [role="timer"], output'
    ),
  ];
  const keepElements = [content, ...liveRegions];
  const isolated: Element[] = [];

  const visit = (element: Element) => {
    if (element.matches('script, style, [inert]')) return;
    if (
      element.parentElement === content.parentElement &&
      element.hasAttribute('data-frey-focus-guard')
    )
      return;
    if (keepElements.includes(element as HTMLElement)) return;

    if (keepElements.some((keptElement) => element.contains(keptElement))) {
      [...element.children].forEach(visit);
      return;
    }

    element.setAttribute('inert', '');
    isolated.push(element);
  };

  [...ownerDocument.body.children].forEach(visit);
  return () => {
    isolated.forEach((element) => {
      element.removeAttribute('inert');
    });
  };
}

function refreshModalAccessibility(
  ownerDocument: Document,
  manager: ModalAccessibilityManager
): void {
  manager.cleanup?.();
  const top = manager.layers.at(-1);
  manager.cleanup = top && hideOutsideContents(ownerDocument, top.content);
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
        const top = current.layers.at(-1);
        if (
          top &&
          changes.some(({ target }) => !top.content.contains(target))
        ) {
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
        modalAccessibilityManagers.get(content.ownerDocument)?.layers.at(-1)
          ?.content !== content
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
          if (target && !target.matches(':disabled')) {
            press.preventDefault();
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
