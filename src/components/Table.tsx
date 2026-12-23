import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  type DynamicRowHeight,
  List,
  type ListImperativeAPI,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';

import type { TableProps } from '@/types';
import {
  calculateViewportHeight,
  compareValues,
  computeColumnWidths,
  getElementHeight,
  getNextSortDirection,
  getSortValue,
  getWrapperChromeHeight,
  getWrapperMarginBottom,
} from '@/utils/table-utils';

const DEFAULT_VIRTUAL_ROW_HEIGHT = 56;
const DEFAULT_VIRTUAL_TABLE_HEIGHT = 520;
const DEFAULT_VIRTUAL_OVERSCAN = 12;
const MIN_VIRTUAL_TABLE_HEIGHT = 220;
const VIEWPORT_BOTTOM_GAP = 24;
const VIEWPORT_SAFETY_BUFFER = 12;
const MOBILE_BREAKPOINT = 640;

const getMatchMedia = () => (window as unknown as { matchMedia?: Window['matchMedia'] }).matchMedia;

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    () => getMatchMedia() !== undefined && window.innerWidth < MOBILE_BREAKPOINT
  );

  useEffect(() => {
    const matchMedia = getMatchMedia();
    if (matchMedia === undefined) return () => {};
    const mediaQuery = matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

    const update = () => setIsMobile(mediaQuery.matches);
    update();
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, []);

  return isMobile;
};

/**
 * Resolves the header `<table>`'s inline width style for virtualized vs. fixed-width modes.
 * @param shouldVirtualize - Whether the body is rendered by `react-window`.
 * @param listViewportWidth - Measured list width in pixels.
 * @returns The header width matching the active rendering mode.
 */
const getHeaderTableStyle = (
  shouldVirtualize: boolean,
  listViewportWidth: number
): React.CSSProperties => {
  if (!shouldVirtualize) {
    return { minWidth: '100%' };
  }

  return listViewportWidth > 0 ? { width: `${listViewportWidth}px` } : { width: '100%' };
};

/**
 * Resolves the sort-direction arrow (or the neutral indicator when unsorted).
 * @param isSorted - Whether this column currently drives sorting.
 * @param direction - Current ascending or descending direction.
 * @returns The appropriate sort indicator.
 */
const getSortIndicator = (isSorted: boolean, direction: 'asc' | 'desc' | undefined) => {
  if (!isSorted) {
    return <span className="opacity-30">⇅</span>;
  }

  return <span>{direction === 'asc' ? '↑' : '↓'}</span>;
};

type VirtualRowProps = {
  rows: Array<{ row: Array<React.ReactNode>; originalIndex: number }>;
  rowClassNames: string[];
  rowBackgroundClassNames?: string[];
  maxCols: number;
  columnWidths: number[];
  columnKeys: string[];
  tableWidth: number;
  dynamicRowHeight: DynamicRowHeight;
  compact: boolean;
  stackOnMobile: boolean;
};

type SortConfig = {
  column: number;
  direction: 'asc' | 'desc';
};

type IndexedRow = { row: React.ReactNode[]; originalIndex: number };
type ListRef = React.RefObject<ListImperativeAPI | null>;

const useSortedRows = (
  rows: React.ReactNode[][],
  sortConfig: SortConfig | null,
  sortValues: TableProps['sortValues'],
  sortExtractors: NonNullable<TableProps['sortExtractors']>
) =>
  useMemo((): IndexedRow[] => {
    if (sortConfig === null) {
      return rows.map((row, originalIndex) => ({ row, originalIndex }));
    }

    const { column, direction } = sortConfig;
    return rows
      .map((row, originalIndex) => ({ row, originalIndex }))
      .sort((a, b) => {
        const extractor = sortExtractors[column];
        const extract = (entry: IndexedRow): string => {
          if (sortValues !== undefined) {
            return String(sortValues[entry.originalIndex]?.[column] ?? '');
          }
          if (typeof extractor === 'function') {
            return String(extractor(entry.row[column]));
          }
          if (typeof extractor === 'string') {
            return String(getSortValue(entry.row[column], extractor));
          }
          return String(getSortValue(entry.row[column]));
        };

        const comparison = compareValues(extract(a), extract(b));
        return direction === 'asc' ? comparison : -comparison;
      });
  }, [sortConfig, rows, sortValues, sortExtractors]);

const useViewportHeight = ({
  shouldVirtualize,
  fitViewport,
  virtualTableHeight,
  wrapperRef,
  headerTableRef,
}: {
  shouldVirtualize: boolean;
  fitViewport: boolean;
  virtualTableHeight: number;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  headerTableRef: React.RefObject<HTMLTableElement | null>;
}) => {
  const [viewportHeight, setViewportHeight] = useState<number>(virtualTableHeight);

  useEffect(() => {
    if (!shouldVirtualize || !fitViewport) {
      return () => {};
    }

    const updateViewportHeight = () => {
      if (wrapperRef.current === null) return;
      const bounds = wrapperRef.current.getBoundingClientRect();
      const nextHeight = calculateViewportHeight(
        bounds,
        getElementHeight(headerTableRef.current),
        getElementHeight(document.querySelector('footer')),
        getWrapperChromeHeight(wrapperRef.current),
        getWrapperMarginBottom(wrapperRef.current),
        {
          viewportBottomGap: VIEWPORT_BOTTOM_GAP,
          viewportSafetyBuffer: VIEWPORT_SAFETY_BUFFER,
          minHeight: MIN_VIRTUAL_TABLE_HEIGHT,
          maxHeight: virtualTableHeight,
        }
      );
      setViewportHeight(nextHeight);
    };

    updateViewportHeight();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateViewportHeight);
      return () => window.removeEventListener('resize', updateViewportHeight);
    }
    const resizeObserver = new ResizeObserver(updateViewportHeight);
    if (wrapperRef.current !== null) resizeObserver.observe(wrapperRef.current);
    window.addEventListener('resize', updateViewportHeight);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateViewportHeight);
    };
  }, [shouldVirtualize, fitViewport, virtualTableHeight, wrapperRef, headerTableRef]);

  return viewportHeight;
};

const useListViewportWidth = (
  shouldVirtualize: boolean,
  maxCols: number,
  wrapperRef: React.RefObject<HTMLDivElement | null>,
  listRef: ListRef
) => {
  const [listViewportWidth, setListViewportWidth] = useState(0);

  useEffect(() => {
    if (!shouldVirtualize) {
      return () => {};
    }

    const syncWidth = () =>
      setListViewportWidth(
        listRef.current?.element?.clientWidth ?? wrapperRef.current?.clientWidth ?? 0
      );
    syncWidth();
    if (typeof ResizeObserver === 'undefined') return () => {};
    const resizeObserver = new ResizeObserver(syncWidth);
    if (wrapperRef.current !== null) resizeObserver.observe(wrapperRef.current);
    if (listRef.current?.element !== null && listRef.current?.element !== undefined) {
      resizeObserver.observe(listRef.current.element);
    }
    return () => resizeObserver.disconnect();
  }, [shouldVirtualize, maxCols, wrapperRef, listRef]);

  return listViewportWidth;
};

/**
 * Renders a single virtualised row inside the react-window `List`, syncing
 * its measured height back to the dynamic-row-height registry via a
 * `ResizeObserver` so that variable-height rows are handled correctly.
 * @param root0 - Row render properties supplied by `react-window`.
 * @param root0.index - Visible-list row index.
 * @param root0.style - Positioning style supplied by `react-window`.
 * @param root0.rows - Sorted rows paired with their original indices.
 * @param root0.rowClassNames - Per-column body classes.
 * @param root0.rowBackgroundClassNames - Classes aligned with original rows.
 * @param root0.maxCols - Maximum column count across headers and rows.
 * @param root0.columnWidths - Computed pixel widths for every column.
 * @param root0.columnKeys - Stable per-column React keys.
 * @param root0.tableWidth - Measured list viewport width in pixels.
 * @param root0.dynamicRowHeight - Registry receiving measured row heights.
 * @param root0.compact - Whether compact cell padding is active.
 * @param root0.stackOnMobile - Whether cells stack vertically on mobile.
 * @param root0.ariaAttributes - Accessibility attributes supplied by `react-window`.
 * @returns A measured, fixed-width table row.
 */
const VirtualTableRow = ({
  index,
  style,
  rows,
  rowClassNames,
  rowBackgroundClassNames,
  maxCols,
  columnWidths,
  columnKeys,
  tableWidth,
  dynamicRowHeight,
  compact,
  stackOnMobile,
  ariaAttributes,
}: RowComponentProps<VirtualRowProps>) => {
  const { row, originalIndex } = rows[index] ?? { row: [], originalIndex: index };
  const rowRef = useRef<HTMLDivElement>(null);
  const cellPadding = compact ? 'px-1 py-1' : 'px-4 py-1';

  useEffect(() => {
    const rowElement = rowRef.current;

    if (!rowElement) {
      return () => {};
    }

    const syncHeight = () => {
      const height = Math.ceil(rowElement.getBoundingClientRect().height);
      if (height > 0) {
        dynamicRowHeight.setRowHeight(index, height);
      }
    };

    syncHeight();

    if (typeof ResizeObserver === 'undefined') return () => {};
    const resizeObserver = new ResizeObserver(() => {
      syncHeight();
    });

    resizeObserver.observe(rowElement);

    return () => {
      resizeObserver.disconnect();
    };
  }, [index, dynamicRowHeight, row]);

  return (
    <div ref={rowRef} style={style} {...ariaAttributes}>
      <table
        className={`${stackOnMobile ? 'block sm:table' : ''} table-fixed border-collapse divide-y divide-slate-200/50`}
        style={tableWidth > 0 ? { width: `${tableWidth}px` } : { width: '100%' }}
      >
        <colgroup>
          {Array.from({ length: maxCols }).map((_, colIndex) => (
            <col
              key={columnKeys[colIndex] ?? colIndex}
              style={columnWidths[colIndex] ? { width: `${columnWidths[colIndex]}px` } : undefined}
            />
          ))}
        </colgroup>
        <tbody className={stackOnMobile ? 'block sm:table-row-group' : undefined}>
          <tr
            className={`${stackOnMobile ? 'block sm:table-row' : ''} text-slate-50 hover:bg-slate-50/20 ${rowBackgroundClassNames?.[originalIndex] ?? ''}`}
          >
            {row.map((cell, cellIndex) => (
              <td
                key={columnKeys[cellIndex] ?? cellIndex}
                className={`${stackOnMobile ? 'block sm:table-cell' : ''} ${rowClassNames[cellIndex] ?? ''} ${cellPadding}`}
              >
                {cell}
              </td>
            ))}
            {Array.from({ length: maxCols - row.length }).map((_, padIndex) => (
              <td
                key={columnKeys[row.length + padIndex] ?? `pad-${padIndex}`}
                className={`${stackOnMobile ? 'block sm:table-cell' : ''} ${cellPadding}`}
              />
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
};

const TableColumnGroups = ({
  shouldVirtualize,
  maxCols,
  columnKeys,
  computedColumnWidths,
  hasExplicitColumnWidths,
  getExplicitColumnWidthStyle,
}: {
  shouldVirtualize: boolean;
  maxCols: number;
  columnKeys: string[];
  computedColumnWidths: number[];
  hasExplicitColumnWidths: boolean;
  getExplicitColumnWidthStyle: (columnIndex: number) => React.CSSProperties | undefined;
}) => {
  if (shouldVirtualize) {
    return (
      <colgroup>
        {Array.from({ length: maxCols }).map((_, columnIndex) => (
          <col
            key={columnKeys[columnIndex] ?? columnIndex}
            style={
              computedColumnWidths[columnIndex] > 0
                ? { width: `${computedColumnWidths[columnIndex]}px` }
                : undefined
            }
          />
        ))}
      </colgroup>
    );
  }

  if (!hasExplicitColumnWidths) return null;
  return (
    <colgroup>
      {Array.from({ length: maxCols }).map((_, columnIndex) => (
        <col
          key={columnKeys[columnIndex] ?? columnIndex}
          style={getExplicitColumnWidthStyle(columnIndex)}
        />
      ))}
    </colgroup>
  );
};

const TableHeader = ({
  headers,
  maxCols,
  columnKeys,
  cellPadding,
  sortableColumns,
  sortConfig,
  handleHeaderClick,
  stackOnMobile,
}: {
  headers: React.ReactNode[];
  maxCols: number;
  columnKeys: string[];
  cellPadding: string;
  sortableColumns: number[];
  sortConfig: SortConfig | null;
  handleHeaderClick: (columnIndex: number) => void;
  stackOnMobile: boolean;
}) => {
  if (headers.length === 0) return null;

  return (
    <thead className={stackOnMobile ? 'hidden sm:table-header-group' : undefined}>
      <tr>
        {headers.map((header, index) => {
          const isSortable = sortableColumns.includes(index);
          const isSorted = sortConfig?.column === index;
          return (
            <th
              key={columnKeys[index] ?? index}
              onClick={() => handleHeaderClick(index)}
              className={`${cellPadding} text-left font-bold uppercase tracking-wide text-slate-200 ${
                React.isValidElement(header) ? '' : 'whitespace-nowrap '
              }${isSortable ? 'cursor-pointer hover:bg-slate-50/10' : ''}`}
            >
              {isSortable ? (
                <div className="flex items-center gap-2">
                  {header}
                  <span className="text-2xl">
                    {getSortIndicator(
                      isSorted,
                      sortConfig?.column === index ? sortConfig.direction : undefined
                    )}
                  </span>
                </div>
              ) : (
                header
              )}
            </th>
          );
        })}
        {Array.from({ length: Math.max(0, maxCols - headers.length) }).map((_, index) => (
          <th
            key={columnKeys[headers.length + index] ?? `empty-${index}`}
            className={cellPadding}
          />
        ))}
      </tr>
    </thead>
  );
};

const TableBody = ({
  sortedRows,
  maxCols,
  columnKeys,
  rowClassNames,
  rowBackgroundClassNames,
  cellPadding,
  stackOnMobile,
}: {
  sortedRows: IndexedRow[];
  maxCols: number;
  columnKeys: string[];
  rowClassNames: string[];
  rowBackgroundClassNames?: string[];
  cellPadding: string;
  stackOnMobile: boolean;
}) => (
  <tbody className="divide-y divide-slate-50/50">
    {sortedRows.length === 0 ? (
      <tr>
        <td colSpan={maxCols} className="px-4 py-8 text-center text-slate-400">
          No records found
        </td>
      </tr>
    ) : (
      sortedRows.map(({ row, originalIndex }) => (
        <tr
          key={originalIndex}
          className={`${stackOnMobile ? 'block sm:table-row' : ''} text-slate-50 hover:bg-slate-50/20 ${rowBackgroundClassNames?.[originalIndex] ?? ''}`}
        >
          {row.map((cell, cellIndex) => (
            <td
              key={columnKeys[cellIndex] ?? cellIndex}
              className={`${stackOnMobile ? 'block sm:table-cell' : ''} ${rowClassNames[cellIndex] ?? ''} ${cellPadding}`}
            >
              {cell}
            </td>
          ))}
          {Array.from({ length: maxCols - row.length }).map((_, index) => (
            <td
              key={columnKeys[row.length + index] ?? `pad-${index}`}
              className={`${stackOnMobile ? 'block sm:table-cell' : ''} ${cellPadding}`}
            />
          ))}
        </tr>
      ))
    )}
  </tbody>
);

const VirtualTableList = ({
  listRef,
  sortedRows,
  rowClassNames,
  rowBackgroundClassNames,
  maxCols,
  computedColumnWidths,
  columnKeys,
  listViewportWidth,
  dynamicRowHeight,
  compact,
  virtualOverscan,
  virtualizedHeight,
  stackOnMobile,
}: {
  listRef: ListRef;
  sortedRows: IndexedRow[];
  rowClassNames: string[];
  rowBackgroundClassNames?: string[];
  maxCols: number;
  computedColumnWidths: number[];
  columnKeys: string[];
  listViewportWidth: number;
  dynamicRowHeight: DynamicRowHeight;
  compact: boolean;
  virtualOverscan: number;
  virtualizedHeight: number;
  stackOnMobile: boolean;
}) => (
  <List
    listRef={listRef}
    rowCount={sortedRows.length}
    rowHeight={dynamicRowHeight}
    rowComponent={VirtualTableRow}
    rowProps={{
      rows: sortedRows,
      rowClassNames,
      rowBackgroundClassNames,
      maxCols,
      columnWidths: computedColumnWidths,
      columnKeys,
      tableWidth: listViewportWidth,
      dynamicRowHeight,
      compact,
      stackOnMobile,
    }}
    overscanCount={virtualOverscan}
    style={{ height: virtualizedHeight, width: '100%', overflowX: 'hidden' }}
    className="divide-y divide-slate-50/50"
  />
);

const useSortState = (
  rows: React.ReactNode[][],
  sortableColumns: number[],
  sortValues: TableProps['sortValues'],
  sortExtractors: NonNullable<TableProps['sortExtractors']>,
  onSort: TableProps['onSort']
) => {
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const sortedRows = useSortedRows(rows, sortConfig, sortValues, sortExtractors);
  const handleHeaderClick = (columnIndex: number) => {
    if (!sortableColumns.includes(columnIndex)) return;
    const direction = getNextSortDirection(
      sortConfig?.column ?? null,
      columnIndex,
      sortConfig?.direction ?? null
    );
    setSortConfig({ column: columnIndex, direction });
    onSort?.(columnIndex, direction);
  };
  return { sortConfig, sortedRows, handleHeaderClick };
};

const getColumnWidthStyle = (
  columnWidths: Array<number | string>,
  columnIndex: number
): React.CSSProperties | undefined => {
  if (!Object.hasOwn(columnWidths, columnIndex)) return undefined;
  const columnWidth = columnWidths[columnIndex];
  return typeof columnWidth === 'number' ? { width: `${columnWidth}px` } : { width: columnWidth };
};

const useComputedColumnWidths = (
  shouldVirtualize: boolean,
  maxCols: number,
  listViewportWidth: number,
  virtualColumnWeights?: number[]
) =>
  useMemo(
    () =>
      shouldVirtualize && maxCols > 0 && listViewportWidth > 0
        ? computeColumnWidths(maxCols, listViewportWidth, virtualColumnWeights)
        : [],
    [shouldVirtualize, maxCols, listViewportWidth, virtualColumnWeights]
  );

const useColumnIdentity = (
  headers: React.ReactNode[],
  rows: React.ReactNode[][],
  columnWidths: Array<number | string>,
  virtualRowHeight: number,
  sortConfig: SortConfig | null
) => {
  const maxCols = Math.max(headers.length, ...rows.map((row) => row.length), 0);
  const dynamicRowHeight = useDynamicRowHeight({
    defaultRowHeight: virtualRowHeight,
    key: `${maxCols}-${rows.length}-${sortConfig?.column ?? 'none'}-${sortConfig?.direction ?? 'none'}`,
  });
  const columnKeys = useMemo(
    () => Array.from({ length: maxCols }, () => crypto.randomUUID()),
    [maxCols]
  );
  return {
    maxCols,
    hasExplicitColumnWidths: columnWidths.length > 0,
    dynamicRowHeight,
    columnKeys,
  };
};

const getVirtualizedHeight = (viewportHeight: number, rowCount: number, averageRowHeight: number) =>
  Math.min(viewportHeight, Math.ceil(rowCount * averageRowHeight));

const useTableSizing = ({
  shouldVirtualize,
  fitViewport,
  virtualTableHeight,
  wrapperRef,
  headerTableRef,
  listRef,
  maxCols,
  virtualColumnWeights,
  rowCount,
  dynamicRowHeight,
}: {
  shouldVirtualize: boolean;
  fitViewport: boolean;
  virtualTableHeight: number;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  headerTableRef: React.RefObject<HTMLTableElement | null>;
  listRef: ListRef;
  maxCols: number;
  virtualColumnWeights?: number[];
  rowCount: number;
  dynamicRowHeight: DynamicRowHeight;
}) => {
  const viewportHeight = useViewportHeight({
    shouldVirtualize,
    fitViewport,
    virtualTableHeight,
    wrapperRef,
    headerTableRef,
  });
  const listViewportWidth = useListViewportWidth(shouldVirtualize, maxCols, wrapperRef, listRef);
  return {
    listViewportWidth,
    computedColumnWidths: useComputedColumnWidths(
      shouldVirtualize,
      maxCols,
      listViewportWidth,
      virtualColumnWeights
    ),
    virtualizedHeight: getVirtualizedHeight(
      viewportHeight,
      rowCount,
      dynamicRowHeight.getAverageRowHeight()
    ),
  };
};

/**
 * Sortable data table with optional react-window virtualisation for large datasets.
 *
 * **Sorting** is handled entirely within this component when `sortableColumns`
 * is provided. Clicking a sortable column header cycles through `asc → desc → asc`.
 * An `onSort` callback is notified after local sort state changes.
 *
 * **Virtualisation** is activated by `enableVirtualization`. When enabled,
 * `react-window` renders only the visible rows plus `virtualOverscan` rows
 * above and below the viewport. Column widths are distributed by
 * `virtualColumnWeights` ratios. Unless `fitViewport` is disabled, the table
 * height fills the remaining viewport within its configured maximum.
 *
 * **Column widths** can be set explicitly via `columnWidths` (non-virtual mode)
 * or via weight ratios via `virtualColumnWeights` (virtual mode).
 *
 * **Compact mode** (`compact`) reduces cell padding from `px-4 py-3` to `px-1 py-1`.
 *
 * **Row backgrounds** (`rowBackgroundClassNames`) apply a CSS class to each `<tr>`,
 * parallel to `rows`, so a whole row's background can be styled regardless of
 * individual cells' content width.
 * @param props - Table rendering and sorting configuration.
 * @param props.headers - Optional header cells.
 * @param props.rowClassNames - Per-column body cell classes.
 * @param props.rows - Row-major body cell content.
 * @param props.columnWidths - Explicit non-virtualized column widths.
 * @param props.sortValues - Optional row-major sort keys.
 * @param props.className - Classes added to the table wrapper.
 * @param props.sortableColumns - Column indices that respond to header clicks.
 * @param props.sortExtractors - Per-column functions or CSS class-name extractors.
 * @param props.onSort - Callback notified after a local sort change.
 * @param props.enableVirtualization - Whether to render rows through `react-window`.
 * @param props.virtualRowHeight - Initial row-height estimate in pixels.
 * @param props.virtualTableHeight - Maximum list height in pixels.
 * @param props.fitViewport - Whether to constrain list height to remaining viewport space.
 * @param props.virtualOverscan - Extra rows rendered around the visible window.
 * @param props.virtualColumnWeights - Relative virtualized column widths.
 * @param props.compact - Whether to use reduced cell padding.
 * @param props.stackOnMobile - Whether cells stack vertically on mobile.
 * @param props.rowBackgroundClassNames - Row classes aligned to original row indices.
 * @returns The sortable table, including an optional virtualized body.
 */
const useTableModel = ({
  headers = [],
  rowClassNames = [],
  rows,
  columnWidths = [],
  sortValues,
  className = '',
  sortableColumns = [],
  sortExtractors = {},
  onSort,
  enableVirtualization = false,
  virtualRowHeight = DEFAULT_VIRTUAL_ROW_HEIGHT,
  virtualTableHeight = DEFAULT_VIRTUAL_TABLE_HEIGHT,
  fitViewport = true,
  virtualOverscan = DEFAULT_VIRTUAL_OVERSCAN,
  virtualColumnWeights,
  compact = false,
  stackOnMobile = false,
  rowBackgroundClassNames,
}: TableProps) => {
  const isMobile = useIsMobile();
  const cellPadding = compact ? 'px-1 py-1' : 'px-4 py-1';
  const { sortConfig, sortedRows, handleHeaderClick } = useSortState(
    rows,
    sortableColumns,
    sortValues,
    sortExtractors,
    onSort
  );
  const wrapperRef = useRef<HTMLDivElement>(null);
  const headerTableRef = useRef<HTMLTableElement>(null);
  const listRef = useListRef(null);
  const { maxCols, hasExplicitColumnWidths, dynamicRowHeight, columnKeys } = useColumnIdentity(
    headers,
    rows,
    columnWidths,
    virtualRowHeight,
    sortConfig
  );

  const shouldVirtualize = enableVirtualization && !isMobile && sortedRows.length > 0;
  const { listViewportWidth, virtualizedHeight, computedColumnWidths } = useTableSizing({
    shouldVirtualize,
    fitViewport,
    virtualTableHeight,
    wrapperRef,
    headerTableRef,
    listRef,
    maxCols,
    virtualColumnWeights,
    rowCount: sortedRows.length,
    dynamicRowHeight,
  });

  return {
    headers,
    rowClassNames,
    className,
    sortableColumns,
    compact,
    stackOnMobile,
    rowBackgroundClassNames,
    virtualOverscan,
    cellPadding,
    wrapperRef,
    headerTableRef,
    listRef,
    maxCols,
    hasExplicitColumnWidths,
    dynamicRowHeight,
    columnKeys,
    getExplicitColumnWidthStyle: (columnIndex: number) =>
      getColumnWidthStyle(columnWidths, columnIndex),
    handleHeaderClick,
    sortedRows,
    sortConfig,
    shouldVirtualize,
    listViewportWidth,
    virtualizedHeight,
    computedColumnWidths,
  };
};

const TableView = (props: TableProps) => {
  const model = useTableModel(props);

  return (
    <div
      ref={model.wrapperRef}
      className={`${model.shouldVirtualize ? 'overflow-x-hidden' : 'overflow-x-auto'} overflow-y-hidden rounded-lg border border-slate-200/50 shadow-sm ${model.className} my-5`}
    >
      <table
        ref={model.headerTableRef}
        className={`${model.shouldVirtualize || model.hasExplicitColumnWidths ? 'table-fixed' : ''} ${model.shouldVirtualize ? 'border-collapse' : ''} divide-y divide-slate-200/50`}
        style={getHeaderTableStyle(model.shouldVirtualize, model.listViewportWidth)}
      >
        <TableColumnGroups
          shouldVirtualize={model.shouldVirtualize}
          maxCols={model.maxCols}
          columnKeys={model.columnKeys}
          computedColumnWidths={model.computedColumnWidths}
          hasExplicitColumnWidths={model.hasExplicitColumnWidths}
          getExplicitColumnWidthStyle={model.getExplicitColumnWidthStyle}
        />
        <TableHeader
          headers={model.headers}
          maxCols={model.maxCols}
          columnKeys={model.columnKeys}
          cellPadding={model.cellPadding}
          sortableColumns={model.sortableColumns}
          sortConfig={model.sortConfig}
          handleHeaderClick={model.handleHeaderClick}
          stackOnMobile={model.stackOnMobile}
        />
        {!model.shouldVirtualize && (
          <TableBody
            sortedRows={model.sortedRows}
            maxCols={model.maxCols}
            columnKeys={model.columnKeys}
            rowClassNames={model.rowClassNames}
            rowBackgroundClassNames={model.rowBackgroundClassNames}
            cellPadding={model.cellPadding}
            stackOnMobile={model.stackOnMobile}
          />
        )}
      </table>

      {model.shouldVirtualize && (
        <VirtualTableList
          listRef={model.listRef}
          sortedRows={model.sortedRows}
          rowClassNames={model.rowClassNames}
          rowBackgroundClassNames={model.rowBackgroundClassNames}
          maxCols={model.maxCols}
          computedColumnWidths={model.computedColumnWidths}
          columnKeys={model.columnKeys}
          listViewportWidth={model.listViewportWidth}
          dynamicRowHeight={model.dynamicRowHeight}
          compact={model.compact}
          virtualOverscan={model.virtualOverscan}
          virtualizedHeight={model.virtualizedHeight}
          stackOnMobile={model.stackOnMobile}
        />
      )}
    </div>
  );
};

const Table: React.FC<TableProps> = (props) => <TableView {...props} />;

export default React.memo(Table);
