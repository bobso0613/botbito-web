import { afterEach, describe, expect, it } from 'vitest';

import {
  getSelectedGuildId,
  SELECTED_GUILD_STORAGE_KEY,
  setSelectedGuildId,
} from './selected-guild';

afterEach(() => {
  window.sessionStorage.clear();
});

describe('selected-guild', () => {
  it('returns an empty string when no guild is retained', () => {
    expect(getSelectedGuildId()).toBe('');
  });

  it('stores a selected guild in session storage', () => {
    setSelectedGuildId('guild-1');

    expect(window.sessionStorage.getItem(SELECTED_GUILD_STORAGE_KEY)).toBe('guild-1');
    expect(getSelectedGuildId()).toBe('guild-1');
  });

  it('clears an existing selection for an empty guild identifier', () => {
    window.sessionStorage.setItem(SELECTED_GUILD_STORAGE_KEY, 'guild-1');

    setSelectedGuildId('');

    expect(getSelectedGuildId()).toBe('');
    expect(window.sessionStorage.getItem(SELECTED_GUILD_STORAGE_KEY)).toBeNull();
  });
});
