import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getDiscordChannelDeepLink,
  getDiscordChannelUrl,
  getDiscordUserDeepLink,
  getDiscordUserUrl,
  openDiscordLink,
} from './discord-links';

const createClickEvent = (webUrl: string, overrides = {}) =>
  ({
    altKey: false,
    button: 0,
    ctrlKey: false,
    currentTarget: { href: webUrl },
    defaultPrevented: false,
    metaKey: false,
    preventDefault: vi.fn(),
    shiftKey: false,
    ...overrides,
  }) as unknown as Parameters<typeof openDiscordLink>[0];

afterEach(() => {
  vi.useRealTimers();
});

describe('Discord link targets', () => {
  it('builds encoded web fallbacks and desktop deep links', () => {
    expect(getDiscordChannelUrl('guild/1', 'channel 1')).toBe(
      'https://discord.com/channels/guild%2F1/channel%201'
    );
    expect(getDiscordChannelDeepLink('guild/1', 'channel 1')).toBe(
      'discord://-/channels/guild%2F1/channel%201'
    );
    expect(getDiscordUserUrl('user/1')).toBe('https://discord.com/users/user%2F1');
    expect(getDiscordUserDeepLink('user/1')).toBe('discord://-/users/user%2F1');
  });
});

describe('openDiscordLink', () => {
  it('opens the desktop app first and then uses the web fallback', () => {
    vi.useFakeTimers();
    const navigate = vi.fn();
    const event = createClickEvent('https://discord.com/channels/guild/channel');

    openDiscordLink(event, 'discord://-/channels/guild/channel', navigate);

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('discord://-/channels/guild/channel');
    vi.runAllTimers();
    expect(navigate).toHaveBeenLastCalledWith('https://discord.com/channels/guild/channel');
  });

  it('cancels the web fallback when Discord opens', () => {
    vi.useFakeTimers();
    const navigate = vi.fn();
    const event = createClickEvent('https://discord.com/users/user');

    openDiscordLink(event, 'discord://-/users/user', navigate);
    window.dispatchEvent(new Event('blur'));
    vi.runAllTimers();

    expect(navigate).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('discord://-/users/user');
  });

  it('preserves native modified-click behavior', () => {
    const navigate = vi.fn();
    const event = createClickEvent('https://discord.com/users/user', { ctrlKey: true });

    openDiscordLink(event, 'discord://-/users/user', navigate);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
