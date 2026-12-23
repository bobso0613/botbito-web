import { useState } from 'react';

import type { BotCommandCategory } from '../../types/api';
import { type CommandAudience, filterCommandCategories } from '../../utils/command-guide';
import { CommandUsageTable } from './CommandUsageTable';

export interface CommandAudiencePanelProps {
  audience: CommandAudience;
  categories: BotCommandCategory[];
}

/**
 * Provides category and text filters for one command audience.
 * @param props - Audience-specific filter state and categories.
 * @param props.audience - Audience shown in this tab.
 * @param props.categories - Categories containing that audience's commands.
 * @returns Filter controls and the matching command table.
 */
export const CommandAudiencePanel = ({ audience, categories }: CommandAudiencePanelProps) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const filteredCategories = filterCommandCategories(categories, selectedCategory, query);

  return (
    <>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-300">Category</span>
          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-100 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.name} value={category.name}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span
            aria-hidden="true"
            className="mb-2 hidden text-sm font-semibold text-transparent select-none sm:block"
          >
            Search
          </span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={`Search ${audience} commands`}
            placeholder="Search command, description, or parameter"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-100 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
          />
        </label>
      </div>
      {filteredCategories.length > 0 ? (
        <CommandUsageTable categories={filteredCategories} />
      ) : (
        <p className="py-12 text-center text-slate-400">No commands match this search.</p>
      )}
    </>
  );
};
