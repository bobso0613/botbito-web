import type { MouseEvent as ReactMouseEvent } from 'react';

const APP_FALLBACK_DELAY_MS = 1500;

/**
 * Builds the Discord web URL for a guild channel or thread.
 * @param guildId - Discord guild identifier.
 * @param channelId - Discord channel or thread identifier.
 * @returns Discord web URL.
 */
export const getDiscordChannelUrl = (guildId: string, channelId: string) =>
  `https://discord.com/channels/${encodeURIComponent(guildId)}/${encodeURIComponent(channelId)}`;

/**
 * Builds the Discord desktop deep link for a guild channel or thread.
 * @param guildId - Discord guild identifier.
 * @param channelId - Discord channel or thread identifier.
 * @returns Discord application deep link.
 */
export const getDiscordChannelDeepLink = (guildId: string, channelId: string) =>
  `discord://-/channels/${encodeURIComponent(guildId)}/${encodeURIComponent(channelId)}`;

/**
 * Builds the Discord web URL for a user profile.
 * @param userId - Discord user identifier.
 * @returns Discord web URL.
 */
export const getDiscordUserUrl = (userId: string) =>
  `https://discord.com/users/${encodeURIComponent(userId)}`;

/**
 * Builds the Discord desktop deep link for a user profile.
 * @param userId - Discord user identifier.
 * @returns Discord application deep link.
 */
export const getDiscordUserDeepLink = (userId: string) =>
  `discord://-/users/${encodeURIComponent(userId)}`;

/**
 * Opens Discord's desktop app first and falls back to the anchor's web URL.
 * @param event - Anchor click that requested Discord navigation.
 * @param appUrl - Discord custom-protocol URL.
 * @param navigate - Navigation adapter used for the app and web URLs.
 */
export const openDiscordLink = (
  event: ReactMouseEvent<HTMLAnchorElement>,
  appUrl: string,
  navigate: (url: string) => void = (url) => window.location.assign(url)
): void => {
  if (
    event.button !== 0 ||
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  event.preventDefault();
  const webUrl = event.currentTarget.href;
  let fallbackTimer = 0;

  const cancelFallback = () => {
    window.clearTimeout(fallbackTimer);
    window.removeEventListener('blur', cancelFallback);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') cancelFallback();
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('blur', cancelFallback, { once: true });
  fallbackTimer = window.setTimeout(() => {
    cancelFallback();
    if (document.visibilityState === 'visible') navigate(webUrl);
  }, APP_FALLBACK_DELAY_MS);

  navigate(appUrl);
};
