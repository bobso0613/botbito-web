import { describe, expect, it } from 'vitest';

import {
  formatZeny,
  getDiscordChannelUrl,
  getPendingShareTitle,
  getRelativeTime,
  getRunRoleLabel,
  parseDashboardDate,
} from './dashboard-display';

describe('dashboard display helpers', () => {
  it('formats whole zeny and parses seconds or milliseconds', () => {
    expect(formatZeny(123.9)).toBe('123 z');
    expect(parseDashboardDate(1_800_000_000)?.toISOString()).toBe('2027-01-15T08:00:00.000Z');
    expect(parseDashboardDate(1_800_000_000_000)?.toISOString()).toBe('2027-01-15T08:00:00.000Z');
  });

  it('rejects missing and numeric-zero timestamps instead of showing the epoch', () => {
    expect(parseDashboardDate(0)).toBeNull();
    expect(parseDashboardDate('0')).toBeNull();
    expect(parseDashboardDate('')).toBeNull();
    expect(parseDashboardDate('  ')).toBeNull();
    expect(parseDashboardDate(-1)).toBeNull();
  });

  it('encodes Discord URL path segments', () => {
    expect(getDiscordChannelUrl('guild/1', 'channel 1')).toBe(
      'https://discord.com/channels/guild%2F1/channel%201'
    );
  });

  it('formats future relative times as minutes, hours, and days', () => {
    const now = Date.UTC(2026, 0, 1);
    expect(getRelativeTime(new Date(now + 45 * 60_000), now)).toBe('in 45 mins');
    expect(getRelativeTime(new Date(now + 90 * 60_000), now)).toBe('in 1 hour 30 mins');
    expect(getRelativeTime(new Date(now + 2 * 86_400_000), now)).toBe('in 2 days');
  });

  it('formats signup role metadata and pending-share instance emojis', () => {
    expect(
      getRunRoleLabel({
        id: 'run',
        channelId: 'channel',
        title: 'Run',
        organizerName: null,
        timestamp: null,
        role: 'High Priest',
        characterName: 'Cleric Name',
        isTbc: true,
      })
    ).toBe('Playing as: High Priest (Cleric Name) ❓');
    expect(
      getPendingShareTitle({
        id: 'share',
        runTitle: 'Friday Run',
        amount: 10,
        instanceEmojis: ['🪜', '🔥'],
      })
    ).toBe('Friday Run [🪜, 🔥]');
  });
});
