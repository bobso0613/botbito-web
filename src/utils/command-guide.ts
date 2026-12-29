import type { BotCommand, BotCommandCategory } from '../types/api';

/** Supported audience tabs in display order. */
export const COMMAND_AUDIENCES = ['Member', 'Run Organizer', 'Admin'] as const;

export type CommandAudience = (typeof COMMAND_AUDIENCES)[number];

export interface CategorizedCommand {
  category: string;
  command: BotCommand;
}

const DESCRIPTION_PUNCTUATION = new Set(['.', ';', ',', ':']);

/**
 * Removes whitespace immediately before supported description punctuation.
 * @param value - Description text to normalize.
 * @returns Text with punctuation spacing normalized linearly.
 */
const normalizePunctuationSpacing = (value: string): string => {
  const normalized: string[] = [];
  let pendingWhitespace = '';

  for (const character of value) {
    if (character.trim() === '') {
      pendingWhitespace += character;
      continue;
    }
    if (!DESCRIPTION_PUNCTUATION.has(character)) normalized.push(pendingWhitespace);
    pendingWhitespace = '';
    normalized.push(character);
  }

  normalized.push(pendingWhitespace);
  return normalized.join('');
};

/**
 * Removes permission annotations that are redundant in the web audience tabs.
 * @param command - Command returned by the bot web API.
 * @returns Web-facing summary or description.
 */
export const getCommandDescription = (command: BotCommand): string =>
  normalizePunctuationSpacing(
    (command.summary ?? command.description)
      .replaceAll('(Administrator only)', '')
      .replaceAll('(organizer only)', '')
  ).trim();

/**
 * Checks command names, descriptions, and parameters against a search query.
 * @param command - Command returned by the bot web API.
 * @param query - User-entered case-insensitive search text.
 * @returns Whether the command matches the query.
 */
export const commandMatchesSearch = (command: BotCommand, query: string): boolean => {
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

/**
 * Selects and searches categories for one command audience.
 * @param categories - Categories available to the audience.
 * @param selectedCategory - Category name, or an empty string for all.
 * @param query - User-entered command search.
 * @returns Filtered categories with only matching commands.
 */
export const filterCommandCategories = (
  categories: BotCommandCategory[],
  selectedCategory: string,
  query: string
): BotCommandCategory[] =>
  categories
    .filter((category) => selectedCategory === '' || category.name === selectedCategory)
    .map((category) => ({
      ...category,
      commands: category.commands.filter((command) => commandMatchesSearch(command, query)),
    }))
    .filter((category) => category.commands.length > 0);

/**
 * Flattens categories into a command-name-sorted table model.
 * @param categories - Filtered command categories.
 * @returns Category-tagged commands sorted alphabetically.
 */
export const getSortedCommands = (categories: BotCommandCategory[]): CategorizedCommand[] =>
  categories
    .flatMap((category) =>
      category.commands.map((command) => ({
        category: category.name,
        command,
      }))
    )
    .toSorted((left, right) => left.command.name.localeCompare(right.command.name));

/**
 * Selects the categories and commands belonging to one audience.
 * @param categories - Full command API response.
 * @param audience - Audience tab to select.
 * @returns Non-empty categories containing commands for the audience.
 */
export const getAudienceCategories = (
  categories: BotCommandCategory[],
  audience: CommandAudience
): BotCommandCategory[] =>
  categories
    .map((category) => ({
      ...category,
      commands: category.commands.filter((command) => command.audience === audience),
    }))
    .filter((category) => category.commands.length > 0);
