import { useLayoutEffect, useRef } from 'react';

const DESKTOP_BREAKPOINT = 1024;

export type DashboardRowAnchor = 'left' | 'right';

/**
 * Applies the one-time height constraint to a paired dashboard row.
 * @param left - Left dashboard-column wrapper.
 * @param right - Right dashboard-column wrapper.
 * @param anchorSide - Optional column whose natural height must be preserved.
 * @returns Nothing.
 */
const applyInitialHeight = (
  left: HTMLDivElement,
  right: HTMLDivElement,
  anchorSide?: DashboardRowAnchor
) => {
  const leftHeight = Math.ceil(left.getBoundingClientRect().height);
  const rightHeight = Math.ceil(right.getBoundingClientRect().height);

  if (anchorSide === 'left') {
    if (leftHeight !== rightHeight) right.style.height = `${leftHeight}px`;
    return;
  }
  if (anchorSide === 'right') {
    if (leftHeight !== rightHeight) left.style.height = `${rightHeight}px`;
    return;
  }
  if (leftHeight === rightHeight) return;

  const shorterHeight = Math.min(leftHeight, rightHeight);
  const tallerColumn = leftHeight > rightHeight ? left : right;
  tallerColumn.style.height = `${shorterHeight}px`;
};

/**
 * Captures and applies the initial paired dashboard-column height.
 * @param requestsSettled - Whether every request controlling the row has finished.
 * @param anchorSide - Optional column whose natural height must be preserved.
 * @returns Refs for the two columns that should be measured once.
 */
export const useInitialDashboardRowHeight = (
  requestsSettled: boolean,
  anchorSide?: DashboardRowAnchor
) => {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const left = leftRef.current;
    const right = rightRef.current;
    if (left === null || right === null) return;

    left.style.removeProperty('height');
    right.style.removeProperty('height');
    if (!requestsSettled || window.innerWidth < DESKTOP_BREAKPOINT) return;

    applyInitialHeight(left, right, anchorSide);
  }, [anchorSide, requestsSettled]);

  return { leftRef, rightRef };
};
