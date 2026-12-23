import { useMemo } from 'react';

import { CommandAudiencePanel } from '../components/commands/CommandAudiencePanel';
import HorizontalTabs from '../components/HorizontalTabs';
import PageLoading from '../components/PageLoading';
import { useCommands } from '../hooks/useCommands';
import { COMMAND_AUDIENCES, getAudienceCategories } from '../utils/command-guide';

/**
 * Displays the live Botbito Discord command catalog by member role.
 * @returns Public command tabs, loading state, or API error.
 */
export const CommandsPage = () => {
  const { categories, error, loading } = useCommands();
  const commandTabs = useMemo(
    () =>
      COMMAND_AUDIENCES.map((audience) => ({
        id: audience,
        label: audience,
        content: (
          <CommandAudiencePanel
            audience={audience}
            categories={getAudienceCategories(categories, audience)}
          />
        ),
      })),
    [categories]
  );

  return (
    <section aria-label="Botbito Discord commands" className="space-y-8">
      <header className="text-center">
        <p className="text-sm font-semibold text-indigo-300">Botbito Discord</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-100">Commands</h1>
      </header>
      {loading && <PageLoading message="Loading commands..." />}
      {error !== null && <p className="py-12 text-center text-red-300">{error}</p>}
      {!loading && error === null && (
        <HorizontalTabs tabs={commandTabs} defaultTabId="Member" className="bg-slate-950/30" />
      )}
    </section>
  );
};

export default CommandsPage;
