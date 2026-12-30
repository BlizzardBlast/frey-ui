import React from 'react';
import { createPortal } from 'react-dom';
import { useClientLayoutEffect } from '../hooks/useClientLayoutEffect';
import { ThemeContext } from '../ThemeProvider';

// undefined means no dialog. null means its host is pending or closing.
export const PortalHost: React.Context<HTMLElement | null | undefined> =
  React.createContext<HTMLElement | null | undefined>(undefined);

export type PortalProps = {
  children: React.ReactNode;
  container?: HTMLElement | null;
};

function Portal({
  children,
  container,
}: Readonly<PortalProps>): React.ReactPortal | null {
  const host = React.useContext(PortalHost);
  const target = container ?? host;
  const themeContext = React.useContext(ThemeContext);
  const [portalNode] = React.useState<HTMLElement | null>(() => {
    if (typeof document === 'undefined') {
      return null;
    }

    return (target?.ownerDocument ?? document).createElement('div');
  });

  // Attach before descendant passive effects register modal isolation.
  useClientLayoutEffect(() => {
    if (!portalNode || target === null) {
      return;
    }

    const targetContainer = target ?? portalNode.ownerDocument.body;
    portalNode.dataset.freyPortal = 'true';
    targetContainer.appendChild(portalNode);

    return () => {
      portalNode.remove();
    };
  }, [target, portalNode]);

  React.useEffect(() => {
    if (!portalNode) {
      return;
    }

    portalNode.classList.add('frey-theme-provider');

    if (!themeContext) {
      delete portalNode.dataset.freyTheme;
      delete portalNode.dataset.freyHighContrast;
      return;
    }

    portalNode.dataset.freyTheme = themeContext.resolvedTheme;
    portalNode.dataset.freyHighContrast = String(themeContext.highContrast);
  }, [portalNode, themeContext]);

  if (!portalNode || target === null) {
    return null;
  }

  return createPortal(children, portalNode);
}

export default Portal;
