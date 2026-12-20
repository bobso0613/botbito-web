import React from 'react';

import type { DropdownOption, DropdownSelectProps } from '@/types';

/**
 * Controlled `<select>` element backed by an array of {@link DropdownOption} items.
 *
 * Renders a styled native select with a disabled placeholder option.
 * The component is memoised with `React.memo` to avoid re-renders when the
 * parent re-renders without changing props.
 * @param props - Controlled select configuration.
 * @param props.id - Optional DOM identifier.
 * @param props.select - Current selected value.
 * @param props.options - Ordered value and label options.
 * @param props.placeholder - Disabled initial option label.
 * @param props.onChange - Optional native change handler.
 * @returns The memoized native select element.
 */
const DropdownSelect: React.FC<DropdownSelectProps> = ({
  id,
  select,
  options,
  placeholder = 'Select an option',
  onChange,
}) => {
  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (onChange) {
      onChange(event);
    }
  };

  return (
    <select
      id={id}
      value={select}
      onChange={handleChange}
      className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
    >
      <option value="" disabled className="bg-white text-slate-500">
        {placeholder}
      </option>
      {options.map((option: DropdownOption) => (
        <option
          key={option.id}
          value={option.value}
          className="bg-white py-1 text-sm text-slate-700"
        >
          {option.label}
        </option>
      ))}
    </select>
  );
};

export default React.memo(DropdownSelect);
