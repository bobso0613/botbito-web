import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { TOOLTIP_POSITION } from '@/constants/index.ts';
import type { TooltipProps } from '@/types';

const getTooltipStyle = (
  triggerRect: DOMRect,
  tooltipRect: DOMRect,
  placement: string
): React.CSSProperties => {
  const offset = 8;
  const positions: Record<string, React.CSSProperties> = {
    [TOOLTIP_POSITION.TOP]: {
      top: `${triggerRect.top - tooltipRect.height - offset}px`,
      left: `${triggerRect.left + triggerRect.width / 2}px`,
      transform: 'translateX(-50%)',
    },
    [TOOLTIP_POSITION.BOTTOM]: {
      top: `${triggerRect.bottom + offset}px`,
      left: `${triggerRect.left + triggerRect.width / 2}px`,
      transform: 'translateX(-50%)',
    },
    [TOOLTIP_POSITION.LEFT]: {
      top: `${triggerRect.top + triggerRect.height / 2}px`,
      left: `${triggerRect.left - offset}px`,
      transform: 'translate(-100%, -50%)',
    },
    [TOOLTIP_POSITION.RIGHT]: {
      top: `${triggerRect.top + triggerRect.height / 2}px`,
      left: `${triggerRect.right + offset}px`,
      transform: 'translateY(-50%)',
    },
  };

  return positions[placement] ?? {};
};

/**
 * Portal-based tooltip that positions itself relative to its trigger element.
 *
 * The tooltip is rendered via `ReactDOM.createPortal` directly into
 * `document.body` so it is never clipped by `overflow: hidden` ancestors.
 * Position is recalculated on every mouse-enter and on `resize`/`scroll`
 * events while visible. The four placement options (`top`, `bottom`, `left`,
 * `right`) map to fixed offset CSS transforms.
 * @param props - Tooltip trigger and positioning configuration.
 * @param props.content - Content rendered in the portal.
 * @param props.children - Always-visible trigger content.
 * @param props.className - Additional classes for the trigger wrapper.
 * @param props.placement - One of the supported tooltip position constants.
 * @param props.onClick - Optional click action that makes the trigger a button.
 * @returns The trigger and, while visible, its body-level portal.
 */
const Tooltip = ({
  content,
  children,
  className = '',
  placement = TOOLTIP_POSITION.TOP,
  onClick,
}: TooltipProps) => {
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});

  const updateTooltipPosition = useCallback(() => {
    if (!triggerRef.current || !tooltipRef.current) {
      return;
    }

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    setTooltipStyle(getTooltipStyle(triggerRect, tooltipRect, placement));
  }, [placement]);

  const handleMouseEnter = () => {
    setIsVisible(true);
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
  };

  useEffect(() => {
    if (!isVisible) {
      return () => {};
    }

    updateTooltipPosition();

    const handleViewportChange = () => {
      updateTooltipPosition();
    };

    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isVisible, placement, updateTooltipPosition]);

  return (
    <div
      ref={triggerRef}
      className={`inline-flex ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {onClick ? (
        <button
          type="button"
          className="cursor-help appearance-none border-0 bg-transparent p-0 font-inherit text-inherit"
          onClick={onClick}
        >
          {children}
        </button>
      ) : (
        <div className="w-full min-w-0 cursor-help">{children}</div>
      )}
      {isVisible &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            className="pointer-events-none fixed z-50 whitespace-nowrap rounded-md bg-slate-900 px-3 py-2 text-md text-white scale-95 animate-in fade-in zoom-in-95 duration-150"
            style={tooltipStyle}
          >
            {content}
          </div>,
          document.body
        )}
    </div>
  );
};

export default React.memo(Tooltip);
