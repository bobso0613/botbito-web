import { describe, expect, it } from 'vitest';

import type { BotCommand, BotCommandCategory } from '../types/api';
import {
  commandMatchesSearch,
  filterCommandCategories,
  getAudienceCategories,
  getCommandDescription,
  getSortedCommands,
} from './command-guide';

const command = (overrides: Partial<BotCommand> = {}): BotCommand => ({
  name: 'run show',
  description: 'Shows active runs',
  audience: 'Member',
  summary: 'Shows active runs',
  emoji: '📋',
  ...overrides,
});

describe('command-guide', () => {
  it('prefers the summary and removes redundant permission and spacing text', () => {
    expect(
      getCommandDescription(
        command({
          summary: 'Manage a run (Administrator only) ; then continue (organizer only) .',
        })
      )
    ).toBe('Manage a run; then continue.');
  });

  it('matches trimmed queries across names, descriptions, summaries, and parameters', () => {
    const searchable = command({
      summary: 'Opens a payout report',
      parameters: [{ name: 'run-id', description: 'Specific schedule identifier' }],
    });

    expect(commandMatchesSearch(searchable, '  PAYOUT ')).toBe(true);
    expect(commandMatchesSearch(searchable, 'run-id')).toBe(true);
    expect(commandMatchesSearch(searchable, 'schedule identifier')).toBe(true);
    expect(commandMatchesSearch(searchable, 'unrelated')).toBe(false);
    expect(commandMatchesSearch(searchable, '   ')).toBe(true);
  });

  it('filters categories and removes categories without search matches', () => {
    const categories: BotCommandCategory[] = [
      { name: 'Runs', commands: [command()] },
      { name: 'Payouts', commands: [command({ name: 'payout show' })] },
    ];

    expect(filterCommandCategories(categories, 'Payouts', 'payout')).toEqual([
      categories[1],
    ]);
    expect(filterCommandCategories(categories, '', 'missing')).toEqual([]);
  });

  it('sorts flattened commands alphabetically while retaining category names', () => {
    const categories: BotCommandCategory[] = [
      { name: 'Runs', commands: [command({ name: 'zebra' })] },
      { name: 'Payouts', commands: [command({ name: 'alpha' })] },
    ];

    expect(getSortedCommands(categories)).toEqual([
      { category: 'Payouts', command: categories[1].commands[0] },
      { category: 'Runs', command: categories[0].commands[0] },
    ]);
  });

  it('returns only commands for the selected audience', () => {
    const categories: BotCommandCategory[] = [
      {
        name: 'Mixed',
        commands: [
          command({ name: 'member' }),
          command({ name: 'admin', audience: 'Admin' }),
        ],
      },
      { name: 'Member only', commands: [command({ name: 'organizer', audience: 'Run Organizer' })] },
    ];

    expect(getAudienceCategories(categories, 'Member')).toEqual([
      { ...categories[0], commands: [categories[0].commands[0]] },
    ]);
  });
});
