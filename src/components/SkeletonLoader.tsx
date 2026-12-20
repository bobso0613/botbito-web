import { type FC, memo, type ReactNode } from 'react';

import type { SkeletonLoaderProps } from '@/types';

import Table from './Table';

/**
 * Animated skeleton placeholder rendered while dashboard data is loading.
 *
 * Generates a configurable grid of pulsing blocks using the {@link Table}
 * component: one block per header column and one row of blocks per body row.
 * A wide title skeleton and a narrow subtitle skeleton are also rendered above
 * the table. Memoised with `React.memo`.
 * @param props - Skeleton dimensions.
 * @param props.rows - Number of placeholder body rows.
 * @param props.columns - Number of placeholder columns.
 * @returns The title, subtitle, and table skeleton.
 */
const SkeletonLoader: FC<SkeletonLoaderProps> = ({ rows = 5, columns = 4 }) => {
  const headers = Array.from({ length: columns }, (_, index) => (
    <div key={index} className="h-5 rounded-md bg-slate-700 animate-pulse" />
  ));

  const bodyRows = Array.from({ length: rows }, (_, rowIndex) => {
    const rowsList: ReactNode[] = Array.from({ length: columns }, (_, cellIndex) => (
      <div
        key={`row-${rowIndex}-${cellIndex}`}
        className="h-5 rounded-md bg-slate-500 animate-pulse"
      />
    ));

    return rowsList;
  });

  return (
    <>
      <div className="h-10 max-w-xs w-7xl my-3.5 rounded-md bg-slate-700 animate-pulse" />
      <div className="h-5 max-w-xs rounded-md my-3.5 bg-slate-700 animate-pulse" />

      <Table rows={bodyRows} headers={headers} />
    </>
  );
};

export default memo(SkeletonLoader);
