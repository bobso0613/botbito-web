export const SELECTED_GUILD_STORAGE_KEY = 'botbito.selected-guild';

/**
 * Returns the guild retained while the user visits non-dashboard pages.
 * @returns Stored guild identifier or an empty string.
 */
export const getSelectedGuildId = (): string =>
  window.sessionStorage.getItem(SELECTED_GUILD_STORAGE_KEY) ?? '';

/**
 * Stores or clears the guild retained for navigation back to the dashboard.
 * @param guildId - Guild identifier to retain, or an empty string to clear it.
 */
export const setSelectedGuildId = (guildId: string): void => {
  if (guildId === '') {
    window.sessionStorage.removeItem(SELECTED_GUILD_STORAGE_KEY);
    return;
  }

  window.sessionStorage.setItem(SELECTED_GUILD_STORAGE_KEY, guildId);
};
