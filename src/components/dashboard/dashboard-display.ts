import type { DashboardDate, DashboardRun, PendingShare } from '../../types/api';

const zenyFormatter = new Intl.NumberFormat('en-US');

export const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
});

export const fullDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const dayFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export const monthBadgeFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });
export const dayBadgeFormatter = new Intl.DateTimeFormat('en-US', { day: '2-digit' });
export const weekdayBadgeFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });

/**
 * Formats a dashboard amount as whole zeny.
 * @param amount - Numeric source amount.
 * @returns Whole formatted zeny.
 */
export const formatZeny = (amount: number) => `${zenyFormatter.format(Math.trunc(amount))} z`;

/**
 * Returns the singular or plural label for an integer count.
 * @param count - Item count.
 * @param singular - Singular label.
 * @param plural - Optional plural override.
 * @returns Matching count label.
 */
export const pluralize = (count: number, singular: string, plural = `${singular}s`) =>
  count === 1 ? singular : plural;

/**
 * Converts supported API timestamps into a valid Date, or `null`.
 * @param value - Unix seconds, Unix milliseconds, ISO date, or `null`.
 * @returns Parsed date, or `null` for missing or invalid values.
 */
export const parseDashboardDate = (value: DashboardDate | undefined): Date | null => {
  if (value === null || value === undefined) return null;
  const numeric = typeof value === 'number' ? value : Number(value);
  let date = new Date(value);
  if (Number.isFinite(numeric) && numeric > 0) {
    date = new Date(numeric < 10_000_000_000 ? numeric * 1000 : numeric);
  }
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Formats a dashboard date relative to the browser's current time.
 * @param date - Target date.
 * @param now - Reference Unix time used for deterministic display and tests.
 * @returns Human-readable relative time.
 */
export const getRelativeTime = (date: Date, now = Date.now()): string => {
  const difference = date.getTime() - now;
  const absoluteMinutes = Math.ceil(Math.abs(difference) / 60_000);
  if (absoluteMinutes < 24 * 60) {
    const hours = Math.floor(absoluteMinutes / 60);
    const minutes = absoluteMinutes % 60;
    const parts: string[] = [];
    if (hours > 0) parts.push(`${hours} ${pluralize(hours, 'hour')}`);
    if (minutes > 0 || hours === 0) parts.push(`${minutes} ${pluralize(minutes, 'min')}`);
    return difference >= 0 ? `in ${parts.join(' ')}` : `${parts.join(' ')} ago`;
  }
  const days = Math.ceil(Math.abs(difference) / 86_400_000);
  const label = pluralize(days, 'day');
  return difference >= 0 ? `in ${days} ${label}` : `${days} ${label} ago`;
};

/**
 * Builds a Discord guild-channel or thread URL.
 * @param guildId - Discord guild identifier.
 * @param channelId - Discord channel or thread identifier.
 * @returns Absolute Discord URL.
 */
export const getDiscordChannelUrl = (guildId: string, channelId: string) =>
  `https://discord.com/channels/${guildId}/${channelId}`;

/**
 * Formats the authenticated member's role, character, and TBC state.
 * @param run - Personal upcoming run.
 * @returns Populated playing-as label, or an empty string.
 */
export const getRunRoleLabel = (run: DashboardRun): string => {
  const role = run.role ?? '';
  const character =
    run.characterName !== null && run.characterName !== undefined && run.characterName !== ''
      ? ` (${run.characterName})`
      : '';
  const tbc = run.isTbc === true ? ' ❓' : '';
  return role === '' ? '' : `Playing as: ${role}${character}${tbc}`;
};

/**
 * Adds configured instance emoji names to a pending share title.
 * @param share - Pending payout share.
 * @returns Run title with optional emoji list.
 */
export const getPendingShareTitle = (share: PendingShare): string => {
  const emojis = share.instanceEmojis ?? [];
  return emojis.length > 0 ? `${share.runTitle} [${emojis.join(', ')}]` : share.runTitle;
};
