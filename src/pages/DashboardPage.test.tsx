import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { GuildDashboard } from '@/types/api';

import type * as ApiModule from '../services/api';
import {
  getGuildDashboardAvailableRuns,
  getGuildDashboardCooldowns,
  getGuildDashboardPayouts,
  getGuildDashboardPendingShares,
  getGuildDashboardStats,
  getGuildDashboardTips,
  getGuildDashboardUpcomingRuns,
} from '../services/api';
import { DashboardPage } from './DashboardPage';

const auth = vi.hoisted(() => ({
  guilds: [] as GuildDashboard['guild'][],
  reload: vi.fn(),
  user: {
    id: 'user-1',
    username: 'alice',
    displayName: 'Alice',
    avatarUrl: null,
  },
}));

vi.mock('../hooks/useAuth', () => ({ useAuth: () => auth }));
vi.mock('../services/api', async (importOriginal) => {
  const original = await importOriginal<typeof ApiModule>();
  return {
    ...original,
    getGuildDashboardPayouts: vi.fn(),
    getGuildDashboardUpcomingRuns: vi.fn(),
    getGuildDashboardPendingShares: vi.fn(),
    getGuildDashboardAvailableRuns: vi.fn(),
    getGuildDashboardStats: vi.fn(),
    getGuildDashboardCooldowns: vi.fn(),
    getGuildDashboardTips: vi.fn(),
  };
});

const guild: GuildDashboard = {
  guild: {
    id: 'guild-1',
    name: 'Test Guild',
    iconUrl: null,
    isPayoutEnabled: true,
    isSignupEnabled: true,
    permissions: { administrator: true, manageGuild: true },
  },
  payout: {
    currency: 'z',
    personal: null,
    members: [],
    totalPending: 0,
    totalShareReady: 0,
    totalDistributed: 0,
  },
  signups: [],
  exports: [],
  stats: { personal: [], guild: [] },
  settings: {
    payoutChannelId: null,
    cooldownInstanceTypes: [],
    multiplierInstanceTypes: [],
    scheduleChannelIds: [],
  },
};

const detailedPendingShares = {
  pendingShares: [
    {
      id: 'run',
      runTitle: 'Friday ET',
      amount: 10,
      channelId: 'channel-1',
      threadId: 'thread-1',
      timestamp: 1_800_000_000_000,
      vendor: 'Bob',
      instanceEmojis: ['🪜', '🔥'],
    },
  ],
};

const detailedUpcomingRuns = {
  upcomingRuns: [
    {
      id: 'run',
      channelId: 'channel-1',
      title: 'Friday ET',
      organizerName: 'Alice',
      timestamp: 1_800_000_000_000,
      role: 'High Priest',
      characterName: 'Cleric Name',
      isTbc: true,
    },
  ],
};

const renderPage = (path = '/guilds/guild-1') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/guilds/:guildId" element={<DashboardPage />} />
        <Route path="/guilds" element={<DashboardPage requiresGuildSelection />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
  auth.user.id = 'user-1';
  auth.user.displayName = 'Alice';
  auth.guilds = [guild.guild];
  vi.mocked(getGuildDashboardPayouts).mockResolvedValue({ payout: guild.payout });
  vi.mocked(getGuildDashboardUpcomingRuns).mockResolvedValue({ upcomingRuns: [] });
  vi.mocked(getGuildDashboardPendingShares).mockResolvedValue({ pendingShares: [] });
  vi.mocked(getGuildDashboardAvailableRuns).mockResolvedValue({ availableRuns: [] });
  vi.mocked(getGuildDashboardStats).mockResolvedValue({ stats: guild.stats });
  vi.mocked(getGuildDashboardCooldowns).mockResolvedValue({
    cooldowns: { rangeStart: null, rangeEnd: null, instances: [] },
  });
  vi.mocked(getGuildDashboardTips).mockResolvedValue({ tips: [] });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DashboardPage', () => {
  it('renders the personal dashboard and starts each section independently', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function getDashboardRowHeight(this: HTMLElement) {
        const isPayoutColumn = this.textContent?.includes('💸Payout') === true;
        const isStatsColumn = this.textContent?.includes('Your stats') === true;
        let height = 640;
        if (isPayoutColumn) height = 720;
        if (isStatsColumn) height = 720;
        if (this.textContent?.includes('Tips Given/Received') === true) height = 320;
        return new DOMRect(0, 0, 600, height);
      }
    );
    renderPage();

    expect(screen.getByText('Hi, Alice! 🙂')).toBeInTheDocument();
    expect(screen.getByText('📅 Your upcoming runs')).toBeInTheDocument();
    expect(await screen.findByText('No pending shares right now.')).toBeInTheDocument();
    expect(getGuildDashboardPayouts).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardUpcomingRuns).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardPendingShares).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardAvailableRuns).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardStats).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardCooldowns).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardTips).toHaveBeenCalledWith('guild-1');

    const statsSection = screen.getByText('📊 Your stats').closest('section');
    const openRunsSection = screen
      .getByText(`📋 ${guild.guild.name}'s open runs`)
      .closest('section');
    const upcomingRunsSection = screen.getByText('📅 Your upcoming runs').closest('section');
    const cooldownsSection = screen.getByText('⏲️ Your cooldowns').closest('section');
    const tipsSection = screen.getByText('🫙 Tips Given/Received').closest('section');
    expect(statsSection?.parentElement).not.toHaveStyle({ height: '640px' });
    await waitFor(() => {
      expect(screen.getByText('💸Payout').closest('section')?.parentElement).not.toHaveStyle({
        height: '720px',
      });
      expect(statsSection?.parentElement?.parentElement).not.toHaveStyle({ height: '720px' });
      expect(tipsSection?.parentElement).toHaveStyle({ height: '640px' });
      expect(upcomingRunsSection?.parentElement).toHaveStyle({ height: '720px' });
      expect(openRunsSection?.parentElement).toHaveStyle({ height: '720px' });
      expect(cooldownsSection?.parentElement).not.toHaveStyle({ height: '640px' });
    });

    const upcomingRunsColumn = upcomingRunsSection?.parentElement;
    fireEvent.click(screen.getByRole('button', { name: 'Collapse payout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Collapse upcoming runs' }));
    expect(upcomingRunsColumn).toHaveStyle({ height: '720px' });
  });

  it('smoothly scrolls to selected personal sections and hides the selector on Guild', async () => {
    const replaceState = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    renderPage();

    const selector = screen.getByRole('combobox', { name: 'Go to section' });
    expect(selector).toHaveDisplayValue('Go to section');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Go to section',
      'Payout',
      'Upcoming Runs',
      'Your Stats',
      'Currently Vending',
      'Open Runs',
      'Tips Given/Received',
      'Your Cooldowns',
    ]);

    const statsSection = screen.getByText('📊 Your stats').closest('section');
    const scrollIntoView = vi.fn();
    Object.defineProperty(statsSection, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });

    fireEvent.change(selector, { target: { value: 'dashboard-stats' } });
    fireEvent.change(selector, { target: { value: 'dashboard-stats' } });

    expect(replaceState).toHaveBeenCalledWith(null, '', '#dashboard-stats');
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

    fireEvent.click(screen.getByRole('tab', { name: 'Guild' }));
    expect(screen.queryByRole('combobox', { name: 'Go to section' })).not.toBeInTheDocument();
  });
});

describe('DashboardPage feature availability', () => {
  it('hides the section selector when no dashboard features are enabled', () => {
    auth.guilds = [
      {
        ...guild.guild,
        isPayoutEnabled: false,
        isSignupEnabled: false,
      },
    ];

    renderPage();

    expect(screen.queryByRole('combobox', { name: 'Go to section' })).not.toBeInTheDocument();
  });

  it('does not request or render payout features for signup-only guilds', async () => {
    auth.guilds = [{ ...guild.guild, isPayoutEnabled: false }];
    renderPage();

    expect(await screen.findByText('You have no upcoming runs.')).toBeInTheDocument();
    expect(getGuildDashboardUpcomingRuns).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardAvailableRuns).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardCooldowns).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardPayouts).not.toHaveBeenCalled();
    expect(getGuildDashboardPendingShares).not.toHaveBeenCalled();
    expect(getGuildDashboardStats).not.toHaveBeenCalled();
    expect(getGuildDashboardTips).not.toHaveBeenCalled();
    expect(screen.queryByText('💸Payout')).not.toBeInTheDocument();
  });

  it('does not request or render signup features for payout-only guilds', async () => {
    auth.guilds = [{ ...guild.guild, isSignupEnabled: false }];
    renderPage();

    expect(await screen.findByText('No pending shares right now.')).toBeInTheDocument();
    expect(getGuildDashboardPayouts).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardPendingShares).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardStats).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardTips).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardUpcomingRuns).not.toHaveBeenCalled();
    expect(getGuildDashboardAvailableRuns).not.toHaveBeenCalled();
    expect(getGuildDashboardCooldowns).not.toHaveBeenCalled();
    expect(screen.queryByText('📅 Your upcoming runs')).not.toBeInTheDocument();
  });
});

describe('DashboardPage', () => {
  it('renders the guild-selection prompt', () => {
    renderPage('/guilds');
    expect(screen.getByRole('heading', { name: 'Choose a Discord server' })).toBeInTheDocument();
    expect(screen.getByText(/1 applicable server/)).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Available Discord servers' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Test Guild' })).toBeInTheDocument();
  });

  it('switches from the personal dashboard to the guild placeholder', () => {
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Guild' }));

    expect(screen.getByText('Coming soon.')).toBeInTheDocument();
    expect(screen.queryByText('📅 Your upcoming runs')).not.toBeInTheDocument();
  });

  it('reloads only the refreshed section and displays its skeleton', async () => {
    renderPage();
    await screen.findByText('No pending shares right now.');
    const deferredPayout = new Promise<never>(() => undefined);
    vi.mocked(getGuildDashboardPayouts).mockReturnValueOnce(deferredPayout);
    const refresh = screen.getByRole('button', { name: 'Refresh payout' });

    fireEvent.click(refresh);

    expect(getGuildDashboardPayouts).toHaveBeenCalledTimes(2);
    expect(getGuildDashboardTips).toHaveBeenCalledTimes(2);
    expect(refresh.closest('section')?.querySelector('output')).not.toBeNull();
    expect(getGuildDashboardStats).toHaveBeenCalledTimes(1);
  });

  it('renders the tips card as a compact history table', async () => {
    vi.mocked(getGuildDashboardTips).mockResolvedValue({
      tips: [
        {
          id: 'tip-1',
          from: { id: 'user-1', displayName: 'Alice', discordTag: 'alice' },
          to: { id: 'user-2', displayName: 'Bob', discordTag: 'bob' },
          amount: 10,
          timestamp: Date.now(),
        },
      ],
    });

    renderPage();

    expect(await screen.findByText('@Alice')).toBeInTheDocument();
    expect(await screen.findByText('@Bob')).toBeInTheDocument();
    expect(screen.getAllByText('-10 z').find((element) => element.tagName === 'TD')).toHaveClass(
      'text-red-300'
    );
  });

  it('paginates tip history using fifteen records per page', async () => {
    vi.mocked(getGuildDashboardTips).mockResolvedValue({
      tips: Array.from({ length: 16 }, (_, index) => ({
        id: `tip-${index}`,
        from: {
          id: 'user-1',
          displayName: `Alice ${index + 1}`,
          discordTag: `alice-${index + 1}`,
        },
        to: { id: 'user-2', displayName: 'Bob', discordTag: 'bob' },
        amount: index + 1,
        timestamp: Date.now() - index * 1_000,
      })),
    });

    renderPage();

    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getByText('@Alice 16')).toBeInTheDocument();
  });
});

describe('DashboardPage content', () => {
  it('shows runs without an attempt limit and truncates displayed zeny', async () => {
    vi.mocked(getGuildDashboardCooldowns).mockResolvedValue({
      cooldowns: {
        rangeStart: null,
        rangeEnd: null,
        instances: [
          {
            name: 'Endless Tower',
            emoji: '🏰',
            attempts: 3,
            maximumAttempts: 0,
            availableAt: null,
          },
        ],
      },
    });
    vi.mocked(getGuildDashboardStats).mockResolvedValue({
      stats: {
        personal: [{ name: 'Test run', amount: 123.9, joinedRuns: 1, totalRuns: 1 }],
        guild: [],
      },
    });

    renderPage();

    expect(await screen.findByText('3 runs')).toBeInTheDocument();
    expect(await screen.findByText('123 z')).toBeInTheDocument();
  });

  it('pluralizes unlimited run and limited attempt labels', async () => {
    vi.mocked(getGuildDashboardCooldowns).mockResolvedValue({
      cooldowns: {
        rangeStart: null,
        rangeEnd: null,
        instances: [
          {
            name: 'Single run type',
            attempts: 1,
            maximumAttempts: 0,
            availableAt: null,
          },
          {
            name: 'Single attempt type',
            attempts: 0,
            maximumAttempts: 1,
            availableAt: null,
          },
          {
            name: 'Multiple attempt type',
            attempts: 0,
            maximumAttempts: 2,
            availableAt: null,
          },
        ],
      },
    });

    renderPage();

    expect(await screen.findByText('1 run')).toBeInTheDocument();
    expect(await screen.findByText('0 of 1 attempt')).toBeInTheDocument();
    expect(await screen.findByText('0 of 2 attempts')).toBeInTheDocument();
  });
});

describe('DashboardPage route and metadata content', () => {
  it('renders pending share vendor and instance details plus upcoming role status', async () => {
    vi.mocked(getGuildDashboardPendingShares).mockResolvedValue(detailedPendingShares);
    vi.mocked(getGuildDashboardUpcomingRuns).mockResolvedValue(detailedUpcomingRuns);

    renderPage();

    expect(await screen.findByRole('link', { name: 'Friday ET [🪜, 🔥]' })).toHaveAttribute(
      'href',
      'https://discord.com/channels/guild-1/thread-1'
    );
    expect(await screen.findByText('Vendor: Bob')).toBeInTheDocument();
    expect(await screen.findByText('Playing as: High Priest (Cleric Name) ❓')).toBeInTheDocument();
  });

  it('uses the personalized greeting and groups stats with vending in the second row', async () => {
    auth.user.id = '122921412129325060';

    renderPage();

    expect(screen.getByText('Hi, Alice! 😘😍')).toBeInTheDocument();
    const stats = screen.getByText('📊 Your stats').closest('section');
    const groupedSection = stats?.parentElement;
    expect(groupedSection).toHaveClass(
      'grid',
      'h-full',
      'min-h-0',
      'overflow-y-auto',
      'lg:grid-rows-[auto_minmax(0,1fr)]'
    );
    expect(groupedSection).not.toHaveClass('self-stretch');
    expect(stats).not.toHaveClass('lg:col-span-2');
    const dashboardRow = groupedSection?.parentElement?.parentElement;
    expect(dashboardRow).toHaveClass('items-start', 'lg:grid-cols-2');
    expect(dashboardRow?.children).toHaveLength(2);
    const openRuns = screen.getByText("📋 Test Guild's open runs").closest('section');
    expect(openRuns).toHaveClass('flex', 'min-h-0', 'flex-col', 'self-stretch');
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    ).toEqual([
      '💸Payout',
      '📅 Your upcoming runs',
      '📊 Your stats',
      '🛒 Currently Vending',
      "📋 Test Guild's open runs",
      '🫙 Tips Given/Received',
      '⏲️ Your cooldowns',
    ]);
  });

  it('rejects an unavailable route guild without requesting sections', () => {
    auth.guilds = [];
    renderPage();
    expect(screen.getByText(/not available for your Discord account/)).toBeInTheDocument();
    expect(getGuildDashboardPayouts).not.toHaveBeenCalled();
  });
});
