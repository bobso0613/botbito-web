import type { BotCommandCategory } from '../../types/api';
import { getCommandDescription, getSortedCommands } from '../../utils/command-guide';
import Table from '../Table';

export interface CommandUsageTableProps {
  categories: BotCommandCategory[];
}

/**
 * Renders searchable command results in a virtualized three-column table.
 * @param props - Filtered command categories.
 * @param props.categories - Categories to flatten into table rows.
 * @returns Command, usage, and parameter table.
 */
export const CommandUsageTable = ({ categories }: CommandUsageTableProps) => {
  const commands = getSortedCommands(categories);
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
