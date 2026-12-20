import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { GuildDashboard } from '@/types/api';

import type * as ApiModule from '../services/api';
import {
  ApiError,
  getGuildDashboardExports,
  getGuildDashboardPayouts,
  getGuildDashboardSettings,
  getGuildDashboardSignups,
  getGuildDashboardStats,
  getGuildDashboardSummary,
  submitExportAction,
  submitPayoutRelease,
  submitSignupExport,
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

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => auth,
}));

vi.mock('../services/api', async (importOriginal) => {
  const original = await importOriginal<typeof ApiModule>();
  return {
    ...original,
    getGuildDashboardSummary: vi.fn(),
    getGuildDashboardPayouts: vi.fn(),
    getGuildDashboardSignups: vi.fn(),
    getGuildDashboardExports: vi.fn(),
    getGuildDashboardStats: vi.fn(),
    getGuildDashboardSettings: vi.fn(),
    submitExportAction: vi.fn(),
    submitPayoutRelease: vi.fn(),
    submitSignupExport: vi.fn(),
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
    members: [
      {
        displayName: 'Alice',
        discordTag: 'alice',
        pending: 10,
        shareReady: 20,
        distributed: 30,
      },
    ],
    totalPending: 10,
    totalShareReady: 20,
    totalDistributed: 30,
  },
  signups: [
    {
      channelId: 'channel-1',
      title: 'Weekly run',
      organizerName: 'Alice',
      timestamp: 1,
      partySizes: [1],
      slots: [
        {
          number: 1,
          role: 'DPS',
          signupDisplayName: 'Alice',
          charNote: null,
          isTbc: false,
        },
      ],
      reserves: [],
      notes: null,
      updatedAt: 'revision-1',
    },
  ],
  exports: [
    {
      id: 'run-1',
      threadId: 'thread-1',
      organizerName: 'Alice',
      signupChannelId: 'channel-1',
      participantCount: 1,
      status: 'synced',
      finalizationStatus: null,
    },
  ],
  stats: {
    personal: [{ name: 'ET', amount: 10, joinedRuns: 1, totalRuns: 2 }],
    guild: [{ name: 'ET', amount: 30, joinedRuns: 1, totalRuns: 2 }],
  },
  settings: {
    payoutChannelId: 'forum-1',
    cooldownInstanceTypes: [{ name: 'ET' }],
    multiplierInstanceTypes: [],
    scheduleChannelIds: ['schedule-1'],
  },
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

const operationResult = {
  operationId: 'operation-1',
  status: 'succeeded' as const,
  result: {},
  audit: {
    actor: {
      userId: 'user-1',
      username: 'alice',
      displayName: 'Alice',
      avatarUrl: null,
      owner: false,
      permissions: '0',
    },
    guildId: 'guild-1',
    type: 'dashboard-mutation',
    completedAt: '2026-01-01T00:00:00.000Z',
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  auth.guilds = [guild.guild];
  vi.mocked(getGuildDashboardSummary).mockResolvedValue({ guild: guild.guild });
  vi.mocked(getGuildDashboardPayouts).mockResolvedValue({ payout: guild.payout });
  vi.mocked(getGuildDashboardSignups).mockResolvedValue({ signups: guild.signups });
  vi.mocked(getGuildDashboardExports).mockResolvedValue({ exports: guild.exports });
  vi.mocked(getGuildDashboardStats).mockResolvedValue({ stats: guild.stats });
  vi.mocked(getGuildDashboardSettings).mockResolvedValue({ settings: guild.settings });
  vi.mocked(submitExportAction).mockResolvedValue(operationResult);
  vi.mocked(submitPayoutRelease).mockResolvedValue(operationResult);
  vi.mocked(submitSignupExport).mockResolvedValue(operationResult);
});

describe('DashboardPage', () => {
  it('renders all dashboard data surfaces', async () => {
    renderPage();
    expect(await screen.findByText('Test Guild')).toBeInTheDocument();
    expect(screen.getByText('Payout summary')).toBeInTheDocument();
    expect(screen.getByText('Active signups')).toBeInTheDocument();
    expect(screen.getByText('Export history')).toBeInTheDocument();
    expect(screen.getByText('Personal stats')).toBeInTheDocument();
    expect(screen.getByText('Guild settings')).toBeInTheDocument();
    expect(getGuildDashboardSummary).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardPayouts).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardSignups).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardExports).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardStats).toHaveBeenCalledWith('guild-1');
    expect(getGuildDashboardSettings).toHaveBeenCalledWith('guild-1');
  });

  it('renders the guild-selection prompt', () => {
    renderPage('/guilds');
    expect(screen.getByText('Choose a Discord server')).toBeInTheDocument();
    expect(screen.getByText(/1 applicable server/)).toBeInTheDocument();
  });

  it('rejects an unavailable route guild without requesting sections', () => {
    auth.guilds = [];
    renderPage();
    expect(screen.getByText(/not available for your Discord account/)).toBeInTheDocument();
    expect(getGuildDashboardSummary).not.toHaveBeenCalled();
  });

  it('retries only the failed section while rendering the others', async () => {
    vi.mocked(getGuildDashboardPayouts)
      .mockRejectedValueOnce(new Error('Payout unavailable'))
      .mockResolvedValueOnce({ payout: guild.payout });
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText('Payout unavailable')).toBeInTheDocument();
    expect(screen.getByText('Active signups')).toBeInTheDocument();
    expect(screen.getByText('Export history')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /retry/i }));

    await waitFor(() => expect(getGuildDashboardPayouts).toHaveBeenCalledTimes(2));
    expect(getGuildDashboardSummary).toHaveBeenCalledTimes(1);
    expect(getGuildDashboardSignups).toHaveBeenCalledTimes(1);
    expect(getGuildDashboardExports).toHaveBeenCalledTimes(1);
    expect(getGuildDashboardStats).toHaveBeenCalledTimes(1);
    expect(getGuildDashboardSettings).toHaveBeenCalledTimes(1);
  });

  it('reloads auth when a dashboard section returns 401', async () => {
    vi.mocked(getGuildDashboardPayouts).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));
    renderPage();

    await waitFor(() => expect(auth.reload).toHaveBeenCalled());
  });
});

describe('DashboardPage mutation refreshes', () => {
  it('refreshes signups and exports after publishing a signup export', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Test Guild');
    vi.mocked(getGuildDashboardSignups).mockClear();
    vi.mocked(getGuildDashboardExports).mockClear();
    vi.mocked(getGuildDashboardPayouts).mockClear();
    vi.mocked(getGuildDashboardStats).mockClear();

    await user.click(screen.getByText('Manage signup'));
    await user.type(screen.getByLabelText('Vendor name'), 'Vendor');
    await user.click(screen.getByRole('button', { name: 'Export roster' }));

    await waitFor(() => {
      expect(getGuildDashboardSignups).toHaveBeenCalledTimes(1);
      expect(getGuildDashboardExports).toHaveBeenCalledTimes(1);
    });
    expect(getGuildDashboardPayouts).not.toHaveBeenCalled();
    expect(getGuildDashboardStats).not.toHaveBeenCalled();
  });

  it('refreshes exports, payouts, and stats after an export action in one grid cell', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Test Guild');
    vi.mocked(getGuildDashboardExports).mockClear();
    vi.mocked(getGuildDashboardPayouts).mockClear();
    vi.mocked(getGuildDashboardStats).mockClear();
    let resolveExports!: (value: { exports: GuildDashboard['exports'] }) => void;
    vi.mocked(getGuildDashboardExports).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveExports = resolve;
        })
    );

    await user.click(screen.getByText('Manage payout thread'));
    await user.click(screen.getByRole('button', { name: 'Resync' }));

    const refreshing = await screen.findByText('Refreshing export history…');
    const resourceCell = screen.getByText('Export history').closest('section')?.parentElement;
    expect(resourceCell?.contains(refreshing)).toBe(true);
    expect(resourceCell?.parentElement?.children).toHaveLength(2);
    await waitFor(() => {
      expect(getGuildDashboardExports).toHaveBeenCalledTimes(1);
      expect(getGuildDashboardPayouts).toHaveBeenCalledTimes(1);
      expect(getGuildDashboardStats).toHaveBeenCalledTimes(1);
    });
    resolveExports({ exports: guild.exports });
  });
});

describe('DashboardPage payout mutations', () => {
  it('refreshes payouts and stats after releasing shares', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Test Guild');
    vi.mocked(getGuildDashboardPayouts).mockClear();
    vi.mocked(getGuildDashboardStats).mockClear();

    await user.click(screen.getByText(/Release shares/));
    await user.type(screen.getByLabelText('Recipient Discord user ID'), 'user-2');
    await user.type(screen.getByLabelText('Discord output channel ID'), 'channel-2');
    await user.click(screen.getByRole('button', { name: /Release and post/ }));

    await waitFor(() => {
      expect(getGuildDashboardPayouts).toHaveBeenCalledTimes(1);
      expect(getGuildDashboardStats).toHaveBeenCalledTimes(1);
    });
  });

  it('reloads auth when a mutation returns 401', async () => {
    vi.mocked(submitSignupExport).mockRejectedValue(
      new ApiError('Your Discord session has expired. Sign in again.', 401)
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Test Guild');

    await user.click(screen.getByText('Manage signup'));
    await user.type(screen.getByLabelText('Vendor name'), 'Vendor');
    await user.click(screen.getByRole('button', { name: 'Export roster' }));

    await waitFor(() => expect(auth.reload).toHaveBeenCalled());
    expect(
      screen.getByText('Your Discord session has expired. Sign in again.')
    ).toBeInTheDocument();
  });
});
