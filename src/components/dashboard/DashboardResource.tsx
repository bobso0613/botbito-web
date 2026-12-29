import { type ReactElement, type ReactNode, useId, useState } from 'react';

import type { DashboardSectionState } from '../../hooks/useDashboardSection';
import { DropdownChevron } from '../DropdownChevron';
import ErrorDetails from '../ErrorDetails';

export type DashboardSkeletonVariant = 'payout' | 'list' | 'stats' | 'cooldowns';

const skeletonBlockClass = 'animate-pulse rounded-md border border-white/10 bg-slate-800/80';
const headerActionClassName =
  'flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center text-slate-600 transition-colors hover:text-slate-200 disabled:cursor-wait disabled:opacity-50';

const getSkeletonContent = (variant: DashboardSkeletonVariant): ReactElement => {
  if (variant === 'payout') {
    return (
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className={`h-24 ${skeletonBlockClass}`} />
        ))}
      </div>
    );
  }
  if (variant === 'cooldowns') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((row) => (
          <div key={row} className={`h-20 ${skeletonBlockClass}`} />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {[0, 1].map((row) => (
        <div
          key={row}
          className={`${variant === 'stats' ? 'h-14' : 'h-24'} ${skeletonBlockClass}`}
        />
      ))}
    </div>
  );
};

const DashboardSkeleton = ({ variant }: { variant: DashboardSkeletonVariant }) => (
  <output className="block space-y-3" aria-live="polite" aria-label="Loading dashboard section">
    {getSkeletonContent(variant)}
  </output>
);

export interface DashboardResourceProps<T> {
  id?: string;
  title: ReactNode;
  refreshLabel: string;
  skeletonVariant: DashboardSkeletonVariant;
  state: DashboardSectionState<T>;
  className?: string;
  fillHeight?: boolean;
  children: (data: T) => ReactElement;
}

const getDashboardContent = <T,>(
  state: DashboardSectionState<T>,
  skeletonVariant: DashboardSkeletonVariant,
  children: (data: T) => ReactElement
): ReactElement => {
  if (state.loading) return <DashboardSkeleton variant={skeletonVariant} />;
  if (state.data !== null) {
    return (
      <>
        {children(state.data)}
        {state.error !== null ? (
          <div className="mt-4" role="alert" title={state.error}>
            <button
              type="button"
              className="text-sm font-semibold text-red-300 underline"
              onClick={state.reload}
            >
              Refresh failed. Retry
            </button>
          </div>
        ) : null}
      </>
    );
  }
  if (state.error !== null) {
    return <ErrorDetails message={state.error} retryOnClick={state.reload} />;
  }
  return <DashboardSkeleton variant={skeletonVariant} />;
};

const getSectionLayoutClassName = (expanded: boolean, fillHeight: boolean): string => {
  if (!expanded) return 'self-start';
  if (fillHeight) return 'self-stretch flex min-h-0 flex-col';
  return 'self-stretch';
};

/**
 * Wraps one independently loaded dashboard section with refresh, loading, and error states.
 * @param props - Section identity, request state, and populated content.
 * @param props.id - Optional anchor identifier for section navigation.
 * @param props.title - Visible section heading.
 * @param props.refreshLabel - Accessible refresh-action description.
 * @param props.skeletonVariant - Loading layout matching the section content.
 * @param props.state - Independent request state and retry callback.
 * @param props.className - Optional layout classes applied to the section.
 * @param props.fillHeight - Lets section content fill an equal-height grid row.
 * @param props.children - Renderer for a successful section response.
 * @returns A title and independently refreshable dashboard section.
 */
export const DashboardResource = <T,>({
  id,
  title,
  refreshLabel,
  skeletonVariant,
  state,
  className = '',
  fillHeight = false,
  children,
}: DashboardResourceProps<T>): ReactElement => {
  const [expanded, setExpanded] = useState(true);
  const contentId = `${useId()}-content`;
  const content = getDashboardContent(state, skeletonVariant, children);
  const sectionLayoutClassName = getSectionLayoutClassName(expanded, fillHeight);

  return (
    <section
      id={id}
      className={`min-w-0 rounded-md ${sectionLayoutClassName} scroll-mt-24 ${className}`}
      style={expanded ? undefined : { height: 'auto' }}
    >
      <header className="shrink-0 px-3 pt-2.5 sm:px-4">
        <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-2.5">
          <h2 className="min-w-0 text-sm font-semibold text-slate-300">{title}</h2>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className={headerActionClassName}
              aria-label={`Refresh ${refreshLabel}`}
              title="Refresh this section"
              disabled={state.loading}
              onClick={state.reload}
            >
              <span aria-hidden="true" className="text-[22px] leading-none opacity-70">
                ↻
              </span>
            </button>
            <button
              type="button"
              className={headerActionClassName}
              aria-expanded={expanded}
              aria-controls={contentId}
              aria-label={`${expanded ? 'Collapse' : 'Expand'} ${refreshLabel}`}
              title={`${expanded ? 'Collapse' : 'Expand'} this section`}
              onClick={() => setExpanded((current) => !current)}
            >
              <DropdownChevron open={expanded} />
            </button>
          </div>
        </div>
      </header>
      <div
        id={contentId}
        aria-hidden={!expanded}
        inert={!expanded}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        } ${fillHeight ? 'min-h-0 flex-1' : ''}`}
      >
        <div className={`min-h-0 overflow-hidden ${fillHeight ? 'flex-1' : ''}`}>
          <div
            className={`${
              fillHeight ? 'flex h-full min-h-0 flex-col overflow-y-auto' : ''
            } p-3 sm:p-4`}
          >
            {content}
          </div>
        </div>
      </div>
    </section>
  );
};
