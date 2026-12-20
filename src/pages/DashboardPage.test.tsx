import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { GuildDashboard } from '@/types/api';

import type * as ApiModule from '../services/api';
import { getGuildDashboard } from '../services/api';
import { DashboardPage } from './DashboardPage';

const auth = vi.hoisted(() => ({
  guilds: [] as GuildDashboard['guild'][],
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
  return { ...original, getGuildDashboard: vi.fn() };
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

beforeEach(() => {
  vi.clearAllMocks();
  auth.guilds = [guild.guild];
  vi.mocked(getGuildDashboard).mockResolvedValue(guild);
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
  });

  it('renders the guild-selection prompt', () => {
    renderPage('/guilds');
    expect(screen.getByText('Choose a Discord server')).toBeInTheDocument();
    expect(screen.getByText(/1 applicable server/)).toBeInTheDocument();
  });

  it('rejects an unavailable route guild', () => {
    auth.guilds = [];
    renderPage();
    expect(screen.getByText(/not available for your Discord account/)).toBeInTheDocument();
    expect(getGuildDashboard).toHaveBeenCalled();
  });

  it('renders a retryable API error', async () => {
    vi.mocked(getGuildDashboard).mockRejectedValue(new Error('Discord unavailable'));
    renderPage();
    expect(await screen.findByText('Discord unavailable')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: /retry/i })).toBeEnabled());
  });
});
