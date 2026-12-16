import { useRef } from 'react';

/**
 * Props for a DialogContent or SheetContent that is opened through state instead of a trigger.
 * Radix only returns focus to a trigger, so without these the focus is lost on closing.
 */
export function useReturnFocus() {
  const opener = useRef<HTMLElement | null>(null);

  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    },
    onCloseAutoFocus: (event: Event) => {
      if (!opener.current?.isConnected) return;
      event.preventDefault();
      opener.current.focus({ preventScroll: true });
    },
  };
}
