import { type RefObject, useEffect } from 'react';

/**
 * Dismisses floating UI when clicked outside or when Escape is pressed.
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
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [onDismiss, rootRef]);
};
