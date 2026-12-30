import React from 'react';
export const useClientLayoutEffect: typeof React.useLayoutEffect =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;
