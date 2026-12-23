import type { ChangeEvent, ReactNode, RefObject } from 'react';
import type { RouteObject } from 'react-router-dom';

/** A value/label pair rendered by DropdownSelect. */
export interface DropdownOption {
  /** Stable option identifier used as the React key. */
  id: number;
  value: string;
  label: string;
}

/** Controlled select props. */
export interface DropdownSelectProps {
  id?: string;
  /** Currently selected `<option>` value. */
  select: string;
  options: DropdownOption[];
  placeholder?: string;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
}

/** Props shared by loading placeholders. */
export interface SkeletonLoaderProps {
  /** Number of placeholder body rows. */
  rows?: number;
  /** Number of placeholder columns per row. */
  columns?: number;
}

/** Header navigation props. */
export interface HeaderProps {
  logoText?: string;
  routes: RouteObject[];
  /** Optional content rendered on the right, such as authenticated account controls. */
  rightContent?: ReactNode;
}

/** Full-page loading indicator props. */
export interface PageLoadingProps {
  message?: string;
}

/** Inline loading indicator props. */
export interface SectionLoadingProps {
  size?: number;
  className?: string;
  label?: string;
}

/** Sortable and optionally virtualized table props. */
export interface TableProps {
  headers?: ReactNode[];
  /** Per-column classes applied to every body cell. */
  rowClassNames?: string[];
  rows: ReactNode[][];
  /** Explicit CSS widths for non-virtualized columns, in pixels or CSS units. */
  columnWidths?: Array<number | string>;
  /** Optional row-major sort keys aligned with `rows`; `null` values fall back to empty text. */
  sortValues?: Array<Array<string | number | null>>;
  className?: string;
  sortableColumns?: number[];
  /** Per-column sort function, or a class name used to locate text inside a cell. */
  sortExtractors?: Record<number, ((cell: ReactNode) => string | number) | string>;
  onSort?: (columnIndex: number, direction: 'asc' | 'desc') => void;
  /** Renders only visible rows through `react-window` when data is present. */
  enableVirtualization?: boolean;
  /** Estimated initial row height in pixels used by dynamic measurement. */
  virtualRowHeight?: number;
  /** Maximum virtual list height in pixels. */
  virtualTableHeight?: number;
  /** Resize the list to the remaining viewport while respecting min/max bounds. */
  fitViewport?: boolean;
  virtualOverscan?: number;
  /** Relative per-column width ratios; invalid or missing weights use `1`. */
  virtualColumnWeights?: number[];
  /** Reduces table cell padding. */
  compact?: boolean;
  /** Stacks cells vertically on mobile while retaining columns on larger screens. */
  stackOnMobile?: boolean;
  /** Optional row-level classes aligned with the original `rows` indices. */
  rowBackgroundClassNames?: string[];
}

/** A tab and its renderable panel. */
export interface TabItem {
  id: string;
  label: ReactNode;
  /** Panel rendered while this tab is active; may suspend. */
  content: ReactNode;
}

/** Horizontal tab container props. */
export interface HorizontalTabsProps {
  tabs: TabItem[];
  /** Initially selected tab; falls back to the first tab. */
  defaultTabId?: string;
  /** Optional content rendered at the end of the tab bar. */
  extraContent?: ReactNode;
  className?: string;
}

/** Portal tooltip props. */
export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  className?: string;
  /** Placement key; unsupported values result in an unpositioned tooltip style. */
  placement?: string;
  /** Makes the trigger a button and invokes this callback on click. */
  onClick?: () => void;
}

/** Scroll-to-top button props. */
export interface StickyButtonProps {
  /** Ref to the component subtree from which a nested scroll container is resolved. */
  scrollContainerRef: RefObject<HTMLElement | null>;
  /** Tracks the root ref directly instead of selecting a nested scrollable descendant. */
  trackRootOnly?: boolean;
}
