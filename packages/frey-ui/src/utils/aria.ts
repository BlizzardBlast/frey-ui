import type React from 'react';

export function computeAriaProps(
  hasError: boolean,
  describedBy?: string,
  ariaDescribedBy?: string,
  ariaInvalid?: React.AriaAttributes['aria-invalid']
): Pick<React.AriaAttributes, 'aria-invalid' | 'aria-describedby'> {
  const mergedDescribedBy =
    [describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
  const isInvalid = hasError || (ariaInvalid === 'false' ? false : ariaInvalid);

  return {
    'aria-invalid': isInvalid || undefined,
    'aria-describedby': mergedDescribedBy,
  };
}

/** Escape whitespace and literal percent signs in ARIA ID references. */
export function encodeIdPart(value: string): string {
  return value.replace(/[%\s]/g, encodeURIComponent);
}
