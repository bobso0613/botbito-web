import { type RefObject, useEffect, useState } from 'react';

import { getComputedScrollTop, resolveScrollableTarget } from '@/utils/scroll-utils';

export type StickyButtonProps = {
  scrollContainerRef: RefObject<HTMLElement | null>;
  trackRootOnly?: boolean;
};

/**
 * Floating scroll-to-top button that becomes visible after the user scrolls
 * past the scroll threshold (~180 px). Fixed to the viewport on mobile and
 * positioned within its tab on larger screens.
 *
 * Attaches listeners to both `window` and the resolved scrollable target
 * (via {@link resolveScrollableTarget}) so it works regardless of whether the
 * page itself or a nested overflow container is scrolling. A `MutationObserver`
 * recalculates visibility when DOM children are added or removed.
 *
 * Visibility is controlled via opacity and `pointer-events` so the button
 * fades in/out without layout shifts.
 * @param scrollContainerRef - Component properties.
 * @param scrollContainerRef.scrollContainerRef - Ref whose subtree supplies the scroll target.
 * @param scrollContainerRef.trackRootOnly - Tracks only the root instead of nested scroll containers.
 * @returns The viewport- or tab-positioned scroll control.
 */
export const StickyButton = ({ scrollContainerRef, trackRootOnly = false }: StickyButtonProps) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const target = trackRootOnly
        ? scrollContainerRef.current
        : resolveScrollableTarget(scrollContainerRef);
      const { isVisible: visible } = getComputedScrollTop(target);
      setIsVisible(visible);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    window.addEventListener('resize', handleScroll);

    const observerRoot = scrollContainerRef.current;
    const mutationObserver =
      observerRoot !== null
        ? new MutationObserver(() => {
            handleScroll();
          })
        : null;

    if (mutationObserver && observerRoot) {
      mutationObserver.observe(observerRoot, { childList: true, subtree: true });
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
      mutationObserver?.disconnect();
    };
  }, [scrollContainerRef, trackRootOnly]);

  const handleScrollTop = () => {
    const target = trackRootOnly
      ? scrollContainerRef.current
      : resolveScrollableTarget(scrollContainerRef);

    if (target) {
      target.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      aria-label="Scroll to top"
      onClick={handleScrollTop}
      className={`fixed right-4 bottom-4 z-50 h-12 w-12 rounded-full border border-sky-300/50 bg-sky-500/90 text-white shadow-lg shadow-sky-900/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-sky-400 sm:right-6 sm:bottom-6 ${
        isVisible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <span className="text-2xl leading-none">↑</span>
    </button>
  );
};

export default StickyButton;
