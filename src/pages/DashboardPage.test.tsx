import { render, screen, waitFor } from '@testing-library/react';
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
    getGuildDashboardSummary: vi.fn(),
    getGuildDashboardPayouts: vi.fn(),
    getGuildDashboardSignups: vi.fn(),
    getGuildDashboardExports: vi.fn(),
    getGuildDashboardStats: vi.fn(),
    getGuildDashboardSettings: vi.fn(),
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
  vi.mocked(getGuildDashboardSummary).mockResolvedValue({ guild: guild.guild });
  vi.mocked(getGuildDashboardPayouts).mockResolvedValue({ payout: guild.payout });
  vi.mocked(getGuildDashboardSignups).mockResolvedValue({ signups: guild.signups });
  vi.mocked(getGuildDashboardExports).mockResolvedValue({ exports: guild.exports });
  vi.mocked(getGuildDashboardStats).mockResolvedValue({ stats: guild.stats });
  vi.mocked(getGuildDashboardSettings).mockResolvedValue({ settings: guild.settings });
});

describe('DashboardPage', () => {
  it('renders the coming-soon placeholder while retaining API requests', async () => {
    renderPage();

    expect(await screen.findByText('Test Guild')).toBeInTheDocument();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    expect(screen.queryByText('Payout summary')).not.toBeInTheDocument();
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

  it('reloads auth when a retained API section returns 401', async () => {
    vi.mocked(getGuildDashboardPayouts).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));
    renderPage();

    await waitFor(() => expect(auth.reload).toHaveBeenCalled());
  });
});
