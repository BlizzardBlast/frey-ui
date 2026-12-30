import clsx from 'clsx';
import React, { createContext, useContext, useId } from 'react';
import { useClientLayoutEffect } from '../hooks/useClientLayoutEffect';
import { useRovingCollection } from '../hooks/useRovingCollection';
import { encodeIdPart } from '../utils/aria';
import { useMergedRefs } from '../utils/mergeRefs';
import { composeEventHandlers } from '../utils/slot';
import styles from './tabs.module.css';

type TabsContextValue = {
  entry: string | null;
  value: string | undefined;
  onValueChange: (value: string) => void;
  idPrefix: string;
  triggerCollection: ReturnType<typeof useRovingCollection>;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error(
      'Tabs compound components must be rendered within a Tabs component'
    );
  }
  return context;
}

export type TabsProps = React.HTMLAttributes<HTMLDivElement> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

type TabsRootComponent = React.ForwardRefExoticComponent<
  Readonly<TabsProps> & React.RefAttributes<HTMLDivElement>
>;

const TabsRoot: TabsRootComponent = React.forwardRef<
  HTMLDivElement,
  Readonly<TabsProps>
>(function Tabs(
  { value, defaultValue, onValueChange, className, ...props },
  ref
) {
  const idPrefix = useId();
  const triggerCollection = useRovingCollection();
  const [local, setLocal] = React.useState(defaultValue);
  const currentValue = value ?? local;
  const [entry, setEntry] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const controlled = value !== undefined;
  const handleValueChange = React.useCallback(
    (next: string) => {
      if (!controlled) setLocal(next);
      onValueChange?.(next);
    },
    [controlled, onValueChange]
  );

  const reconcile = React.useCallback(() => {
    const eligible = triggerCollection.getEnabledElements();
    const selected = eligible.find(
      (element) =>
        triggerCollection.findItemIdByElement(element) === currentValue
    );
    const next = triggerCollection.findItemIdByElement(
      selected ?? eligible[0] ?? null
    );
    setEntry(next);
    if (!controlled && next !== null) setLocal(next);
  }, [triggerCollection, currentValue, controlled]);

  useClientLayoutEffect(() => {
    const node = root.current as HTMLDivElement;
    const observer = new MutationObserver(reconcile);
    let disposed = false;
    function observe() {
      if (disposed) return;
      reconcile();
      const attributeFilter = [
        'class',
        'disabled',
        'hidden',
        'style',
        'inert',
        'id',
        'open',
      ];
      observer.observe(node, {
        subtree: true,
        childList: true,
        attributeFilter,
      });
      // A dialog, details element or hidden wrapper can reveal the entire
      // list without mutating any tabs. Ignore unrelated sibling subtrees.
      for (
        let parent = node.parentElement;
        parent;
        parent = parent.parentElement
      ) {
        observer.observe(parent, { attributeFilter });
      }
    }

    // A parent portal attaches its container later in the same commit.
    if (node.isConnected) observe();
    else queueMicrotask(observe);
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [reconcile]);

  const contextValue = React.useMemo(
    () => ({
      value: currentValue,
      entry,
      onValueChange: handleValueChange,
      idPrefix,
      triggerCollection,
    }),
    [currentValue, entry, handleValueChange, idPrefix, triggerCollection]
  );

  return (
    <TabsContext.Provider value={contextValue}>
      <div ref={rootRef} className={clsx(styles.tabs, className)} {...props} />
    </TabsContext.Provider>
  );
});
TabsRoot.displayName = 'Tabs';

export type TabsListProps = React.HTMLAttributes<HTMLDivElement>;

type TabsListComponent = React.ForwardRefExoticComponent<
  Readonly<TabsListProps> & React.RefAttributes<HTMLDivElement>
>;

const TabsList: TabsListComponent = React.forwardRef<
  HTMLDivElement,
  Readonly<TabsListProps>
>(function TabsList({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      role='tablist'
      className={clsx(styles.tabs_list, className)}
      {...props}
    />
  );
});
TabsList.displayName = 'Tabs.List';

export type TabsTriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  value: string;
};

type TabsTriggerComponent = React.ForwardRefExoticComponent<
  Readonly<TabsTriggerProps> & React.RefAttributes<HTMLButtonElement>
>;

const TabsTrigger: TabsTriggerComponent = React.forwardRef<
  HTMLButtonElement,
  Readonly<TabsTriggerProps>
>(function TabsTrigger(
  {
    value: triggerValue,
    className,
    disabled = false,
    onClick,
    onKeyDown,
    ...props
  },
  ref
) {
  const {
    value: selectedValue,
    entry,
    onValueChange,
    idPrefix,
    triggerCollection,
  } = useTabsContext();
  const isSelected = selectedValue === triggerValue;
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const mergedRef = useMergedRefs(ref, triggerRef);

  useClientLayoutEffect(() => {
    triggerCollection.registerItem(triggerValue, triggerRef.current, {
      disabled,
      value: triggerValue,
    });

    return () => {
      triggerCollection.unregisterItem(triggerValue);
    };
  }, [triggerCollection, triggerValue, disabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const currentId = triggerCollection.findItemIdByElement(e.currentTarget);
    if (currentId === null) return;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextId = triggerCollection.focusNext(currentId);
      if (nextId !== null) {
        onValueChange(nextId);
      }
      return;
    }

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const previousId = triggerCollection.focusPrevious(currentId);
      if (previousId !== null) {
        onValueChange(previousId);
      }
      return;
    }

    if (e.key === 'Home') {
      e.preventDefault();
      const firstId = triggerCollection.focusFirst();
      if (firstId !== null) {
        onValueChange(firstId);
      }
      return;
    }

    if (e.key === 'End') {
      e.preventDefault();
      const lastId = triggerCollection.focusLast();
      if (lastId !== null) {
        onValueChange(lastId);
      }
    }
  };

  return (
    <button
      ref={mergedRef}
      type='button'
      role='tab'
      id={`${idPrefix}-tab-${encodeIdPart(triggerValue)}`}
      aria-controls={`${idPrefix}-panel-${encodeIdPart(triggerValue)}`}
      aria-selected={isSelected}
      tabIndex={entry === triggerValue ? 0 : -1}
      disabled={disabled}
      onClick={composeEventHandlers(onClick, () => onValueChange(triggerValue))}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
      className={clsx(styles.tabs_trigger, className)}
      {...props}
    />
  );
});
TabsTrigger.displayName = 'Tabs.Trigger';

export type TabsContentProps = React.HTMLAttributes<HTMLDivElement> & {
  value: string;
};

type TabsContentComponent = React.ForwardRefExoticComponent<
  Readonly<TabsContentProps> & React.RefAttributes<HTMLDivElement>
>;

const TabsContent: TabsContentComponent = React.forwardRef<
  HTMLDivElement,
  Readonly<TabsContentProps>
>(function TabsContent(
  { value: contentValue, className, children, ...props },
  ref
) {
  const { value: selectedValue, idPrefix } = useTabsContext();
  const isSelected = selectedValue === contentValue;

  if (!isSelected) {
    return null;
  }

  return (
    <div
      ref={ref}
      role='tabpanel'
      id={`${idPrefix}-panel-${encodeIdPart(contentValue)}`}
      aria-labelledby={`${idPrefix}-tab-${encodeIdPart(contentValue)}`}
      className={clsx(styles.tabs_content, className)}
      {...props}
    >
      {children}
    </div>
  );
});
TabsContent.displayName = 'Tabs.Content';

type TabsComponent = typeof TabsRoot & {
  List: typeof TabsList;
  Trigger: typeof TabsTrigger;
  Content: typeof TabsContent;
};

export const Tabs: TabsComponent = Object.assign(TabsRoot, {
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
});

export default Tabs;
