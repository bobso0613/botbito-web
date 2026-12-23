import { useEffect, useMemo, useState } from 'react';

import HorizontalTabs from '../components/HorizontalTabs';
import PageLoading from '../components/PageLoading';
import Table from '../components/Table';
import { getCommands } from '../services/api';
import type { BotCommand, BotCommandCategory } from '../types/api';

type Audience = BotCommand['audience'];

const AUDIENCES: Audience[] = ['Member', 'Run Organizer', 'Admin'];

const getCommandDescription = (command: BotCommand): string =>
  (command.summary ?? command.description)
    .replaceAll('(Administrator only)', '')
    .replaceAll('(organizer only)', '')
    .replaceAll(' .', '.')
    .replaceAll(' ;', ';')
    .replaceAll(' ,', ',')
    .replaceAll(' :', ':')
    .trim();

const commandMatchesSearch = (command: BotCommand, query: string): boolean => {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery === '') return true;

  const searchableValues: string[] = [
    command.name,
    command.description,
    command.summary ?? '',
    ...(command.parameters?.flatMap((parameter) => [parameter.name, parameter.description]) ?? []),
  ];

  return searchableValues.some((value) => value.toLowerCase().includes(normalizedQuery));
};

const buildAudienceTabs = (categories: BotCommandCategory[]) =>
  AUDIENCES.map((audience) => {
    const audienceCategories = categories
      .map((category) => ({
        ...category,
        commands: category.commands.filter((command) => command.audience === audience),
      }))
      .filter((category) => category.commands.length > 0);

    return {
      id: audience,
      label: audience,
      content: <CommandAudiencePanel audience={audience} categories={audienceCategories} />,
    };
  });

const CommandAudiencePanel = ({
  audience,
  categories,
}: {
  audience: Audience;
  categories: BotCommandCategory[];
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const filteredCategories = categories
    .filter((category) => selectedCategory === '' || category.name === selectedCategory)
    .map((category) => ({
      ...category,
      commands: category.commands.filter((command) => commandMatchesSearch(command, query)),
    }))
    .filter((category) => category.commands.length > 0);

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

const CommandUsageTable = ({ categories }: { categories: BotCommandCategory[] }) => {
  const commands = categories
    .flatMap((category) =>
      category.commands.map((command) => ({
        category: category.name,
        command,
      }))
    )
    .toSorted((left, right) => left.command.name.localeCompare(right.command.name));
  const rows = commands.map(({ category, command }) => [
    <div key={`${category}-${command.name}-command`}>
      <code className="wrap-break-word text-lg text-slate-100">
        {command.emoji} {command.name}
      </code>
    </div>,
    <div key={`${category}-${command.name}-usage`} className="text-base text-slate-300">
      {getCommandDescription(command)}
    </div>,
    command.parameters !== undefined && command.parameters.length > 0 ? (
      <details key={`${category}-${command.name}-parameters`} className="text-xs">
        <summary
          aria-label={`Show parameters for ${command.name}`}
          className="mx-auto w-fit cursor-pointer text-slate-400"
        />
        <div className="mt-2">
          <ul className="mt-3 space-y-2 text-xs">
            {command.parameters.map((parameter) => (
              <li key={parameter.name}>
                <span className="font-semibold text-slate-200">{parameter.name}</span>{' '}
                <span className="text-slate-500">
                  ({parameter.required === true ? 'required' : 'optional'})
                </span>
                <span className="block text-slate-400">{parameter.description}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Category: <span className="font-bold">{category}</span>
          </p>
        </div>
      </details>
    ) : (
      <span
        key={`${category}-${command.name}-parameters`}
        className="block text-center text-xs text-slate-500"
      >
        None
      </span>
    ),
  ]);

  return (
    <Table
      headers={[
        'Command',
        'Usage',
        <span key="parameters" className="block text-center">
          Parameters
        </span>,
      ]}
      rows={rows}
      sortValues={commands.map(({ command }) => [command.name, null, null])}
      sortableColumns={[0]}
      enableVirtualization
      fitViewport
      stackOnMobile
      virtualRowHeight={150}
      virtualTableHeight={640}
      virtualColumnWeights={[37, 45, 18]}
      className="border-slate-700"
    />
  );
};

/**
 * Displays the live Botbito Discord command catalog by member role.
 * @returns Public command tabs, loading state, or API error.
 */
export const CommandsPage = () => {
  const [categories, setCategories] = useState<BotCommandCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadCommands = async () => {
      try {
        const result = await getCommands();
        if (active) setCategories(result);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load commands.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadCommands();
    return () => {
      active = false;
    };
  }, []);

  const tabs = useMemo(() => buildAudienceTabs(categories), [categories]);

  return (
    <section aria-label="Botbito Discord commands" className="space-y-8">
      <header className="text-center">
        <p className="text-sm font-semibold text-indigo-300">Botbito Discord</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-100">Commands</h1>
      </header>
      {loading && <PageLoading message="Loading commands..." />}
      {error !== null && <p className="py-12 text-center text-red-300">{error}</p>}
      {!loading && error === null && (
        <HorizontalTabs tabs={tabs} defaultTabId="Member" className="bg-slate-950/30" />
      )}
    </section>
  );
};

export default CommandsPage;
