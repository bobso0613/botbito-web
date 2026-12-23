export interface DropdownChevronProps {
  open?: boolean;
}

/**
 * Shared, visually centered chevron for dropdown triggers.
 * @param props - Chevron display state.
 * @param props.open - Whether the associated dropdown is open.
 * @returns Decorative dropdown chevron.
 */
export const DropdownChevron = ({ open = false }: DropdownChevronProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className={`h-6 w-6 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
    fill="none"
  >
    <path
      d="m6 9 6 6 6-6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
