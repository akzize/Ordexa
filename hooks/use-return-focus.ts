import { useRef, type RefObject } from 'react';

const CONTROLS = 'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), [tabindex]';

/**
 * Props for a DialogContent or SheetContent that is opened through state instead of a trigger.
 * Radix only returns focus to a trigger, so without these the focus is lost on closing.
 *
 * When the opener is gone by then, such as the delete button of something that was deleted, the
 * focus goes to the nearest control that is left. An option in a select is already gone when the
 * dialog opens, so pass `near`: the element to search in instead.
 */
export function useReturnFocus(near?: RefObject<HTMLElement | null>) {
  // The opener and everything around it, from the inside out.
  const path = useRef<HTMLElement[]>([]);

  return {
    onOpenAutoFocus: () => {
      path.current = [];
      const focused = document.activeElement === document.body ? near?.current : document.activeElement;
      for (let element = focused; element instanceof HTMLElement; element = element.parentElement) {
        if (element !== document.body && element !== document.documentElement) path.current.push(element);
      }
    },
    onCloseAutoFocus: (event: Event) => {
      for (const element of path.current) {
        if (!element.isConnected) continue;
        const control = element.matches(CONTROLS) ? element : element.querySelector<HTMLElement>(CONTROLS);
        if (!control) continue;
        event.preventDefault();
        control.focus({ preventScroll: true });
        return;
      }
    },
  };
}
