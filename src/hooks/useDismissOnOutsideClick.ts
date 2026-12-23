import { type RefObject, useEffect } from 'react';

/**
 * Dismisses floating UI when a pointer event occurs outside its root element.
 * @param rootRef - Ref containing the floating UI and its trigger.
 * @param onDismiss - Callback that closes the floating UI.
 */
export const useDismissOnOutsideClick = (
  rootRef: RefObject<HTMLElement | null>,
  onDismiss: () => void
) => {
  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onDismiss();
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [onDismiss, rootRef]);
};
