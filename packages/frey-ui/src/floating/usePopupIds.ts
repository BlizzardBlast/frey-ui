import { type RefObject, useState } from 'react';
import { useClientLayoutEffect } from '../hooks/useClientLayoutEffect';

// Both ends can have consumer IDs, including a slotted trigger. Read the
// committed nodes so the ARIA references follow the actual DOM.
export function usePopupIds(
  trigger: RefObject<HTMLElement | null>,
  content: RefObject<HTMLElement | null>
): { triggerId: string | undefined; contentId: string | undefined } {
  const [triggerId, setTriggerId] = useState<string>();
  const [contentId, setContentId] = useState<string>();
  useClientLayoutEffect(() => {
    setTriggerId(trigger.current?.id);
    setContentId(content.current?.id);
  });
  return { triggerId, contentId };
}
