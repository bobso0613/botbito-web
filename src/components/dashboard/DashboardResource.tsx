import type { ReactElement, ReactNode } from 'react';

import type { DashboardSectionState } from '../../hooks/useDashboardSection';
import ErrorDetails from '../ErrorDetails';

export type DashboardSkeletonVariant = 'payout' | 'list' | 'stats' | 'cooldowns';

const skeletonBlockClass = 'animate-pulse rounded-md border border-white/10 bg-slate-800/80';

const getSkeletonContent = (variant: DashboardSkeletonVariant): ReactElement => {
  if (variant === 'payout') {
    return (
      <div className="grid grid-cols-2 gap-3">
        <div className={`col-span-2 h-24 ${skeletonBlockClass}`} />
        <div className={`h-24 ${skeletonBlockClass}`} />
        <div className={`h-24 ${skeletonBlockClass}`} />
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
  title: ReactNode;
  refreshLabel: string;
  skeletonVariant: DashboardSkeletonVariant;
  state: DashboardSectionState<T>;
  className?: string;
  children: (data: T) => ReactElement;
}

/**
 * Wraps one independently loaded dashboard section with refresh, loading, and error states.
 * @param props - Section identity, request state, and populated content.
 * @param props.title - Visible section heading.
 * @param props.refreshLabel - Accessible refresh-action description.
 * @param props.skeletonVariant - Loading layout matching the section content.
 * @param props.state - Independent request state and retry callback.
 * @param props.className - Optional layout classes applied to the section.
 * @param props.children - Renderer for a successful section response.
 * @returns A title and independently refreshable dashboard section.
 */
export const DashboardResource = <T,>({
  title,
  refreshLabel,
  skeletonVariant,
  state,
  className = '',
  children,
}: DashboardResourceProps<T>): ReactElement => {
  let content: ReactElement;
  if (state.loading) {
    content = <DashboardSkeleton variant={skeletonVariant} />;
  } else if (state.data !== null) {
    content = (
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
  } else if (state.error !== null) {
    content = <ErrorDetails message={state.error} retryOnClick={state.reload} />;
  } else {
    content = <DashboardSkeleton variant={skeletonVariant} />;
  }

  return (
    <section className={`min-w-0 rounded-md ${className}`}>
      <header className="px-3 pt-2.5 sm:px-4">
        <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-2.5">
          <h2 className="min-w-0 text-sm font-semibold text-slate-300">{title}</h2>
          <button
            type="button"
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center text-slate-600 transition-colors hover:text-slate-200 disabled:cursor-wait disabled:opacity-50"
            aria-label={`Refresh ${refreshLabel}`}
            title="Refresh this section"
            disabled={state.loading}
            onClick={state.reload}
          >
            <span aria-hidden="true" className="text-[22px] opacity-70 leading-none">
              ↻
            </span>
          </button>
        </div>
      </header>
      <div className="p-3 sm:p-4">{content}</div>
    </section>
  );
};
