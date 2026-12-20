import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ExportSummary, GuildDashboard, SignupSheetSummary } from '@/types/api';

import type * as ApiModule from '../../services/api';
import {
  ApiError,
  submitExportAction,
  submitPayoutRelease,
  submitSignupAction,
  submitSignupExport,
  updateGuildSettings,
} from '../../services/api';
import { ExportManager } from './ExportManager';
import { PayoutReleaseManager } from './PayoutReleaseManager';
import { SettingsManager } from './SettingsManager';
import { SignupManager } from './SignupManager';

vi.mock('../../services/api', async (importOriginal) => {
  const original = await importOriginal<typeof ApiModule>();
  return {
    ...original,
    submitExportAction: vi.fn(),
    submitPayoutRelease: vi.fn(),
    submitSignupAction: vi.fn(),
    submitSignupExport: vi.fn(),
    updateGuildSettings: vi.fn(),
  };
});

const signup: SignupSheetSummary = {
  channelId: 'channel-1',
  title: 'Weekly run',
  organizerName: 'Alice',
  timestamp: 1,
  partySizes: [1],
  slots: [],
  reserves: [],
  notes: null,
  updatedAt: 'revision-1',
};

const run: ExportSummary = {
  id: 'run-1',
  threadId: 'thread-1',
  organizerName: 'Alice',
  signupChannelId: 'channel-1',
  participantCount: 1,
  status: 'synced',
  finalizationStatus: null,
};

const dashboard = {
  guild: {
    id: 'guild-1',
    name: 'Guild',
    iconUrl: null,
    isPayoutEnabled: true,
    isSignupEnabled: true,
    permissions: { administrator: true, manageGuild: true },
  },
  settings: {
    payoutChannelId: 'forum-1',
    cooldownInstanceTypes: [],
    multiplierInstanceTypes: [],
    scheduleChannelIds: [],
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
} satisfies GuildDashboard;

const operation = {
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
    type: 'signup-action',
    completedAt: '2026-01-01T00:00:00.000Z',
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(submitSignupAction).mockResolvedValue(operation);
  vi.mocked(submitSignupExport).mockResolvedValue(operation);
  vi.mocked(submitExportAction).mockResolvedValue(operation);
  vi.mocked(updateGuildSettings).mockResolvedValue(operation);
  vi.mocked(submitPayoutRelease).mockResolvedValue(operation);
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('SignupManager', () => {
  it('submits roster and export actions, then refreshes data', async () => {
    const onChanged = vi.fn();
    const user = userEvent.setup();
    render(<SignupManager guildId="guild-1" signup={signup} onChanged={onChanged} />);

    await user.click(screen.getByText('Manage signup'));
    await user.type(screen.getByLabelText('Slot or reserve'), '1');
    await user.type(screen.getByLabelText('Character note'), 'HP 3x');
    await user.click(screen.getByRole('button', { name: 'Add me' }));

    await waitFor(() =>
      expect(submitSignupAction).toHaveBeenCalledWith(
        'guild-1',
        'channel-1',
        'add',
        { input: '1', char: 'HP 3x', replaceOccupied: false },
        'revision-1'
      )
    );

    await user.type(screen.getByLabelText('Vendor name'), 'Vendor');
    await user.click(screen.getByRole('button', { name: 'Export roster' }));
    await waitFor(() => expect(submitSignupExport).toHaveBeenCalled());
    expect(onChanged).toHaveBeenCalledTimes(2);
  });
});

describe('SignupManager occupied-slot replacement', () => {
  it('does not confirm when selected occupied slots all belong to the current user', async () => {
    const ownSlots = {
      ...signup,
      slots: [
        {
          number: 1,
          role: 'DPS',
          signupDisplayName: 'Alice',
          charNote: null,
          isTbc: false,
        },
        {
          number: 2,
          role: 'Support',
          signupDisplayName: 'Alice',
          charNote: null,
          isTbc: false,
        },
      ],
    };
    const user = userEvent.setup();
    render(
      <SignupManager
        guildId="guild-1"
        signup={ownSlots}
        onChanged={vi.fn()}
        currentUserDisplayName="Alice"
      />
    );
    await user.click(screen.getByText('Manage signup'));
    await user.type(screen.getByLabelText('Slot or reserve'), '1, 2');
    await user.click(screen.getByLabelText(/Replace occupied/));
    await user.click(screen.getByRole('button', { name: 'Add me' }));

    expect(window.confirm).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(submitSignupAction).toHaveBeenCalledWith(
        'guild-1',
        'channel-1',
        'add',
        { input: '1, 2', char: '', replaceOccupied: true },
        'revision-1'
      )
    );
  });

  it('requires confirmation before replacing another users occupied slot', async () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    const occupiedSlot = {
      ...signup,
      slots: [
        {
          number: 1,
          role: 'DPS',
          signupDisplayName: 'Bob',
          charNote: null,
          isTbc: false,
        },
      ],
    };
    render(
      <SignupManager
        guildId="guild-1"
        signup={occupiedSlot}
        onChanged={vi.fn()}
        currentUserDisplayName="Alice"
      />
    );
    fireEvent.click(screen.getByText('Manage signup'));
    fireEvent.change(screen.getByLabelText('Slot or reserve'), {
      target: { value: '1' },
    });
    fireEvent.click(screen.getByLabelText(/Replace occupied/));
    fireEvent.submit(screen.getByLabelText('Slot or reserve').closest('form')!);

    expect(window.confirm).toHaveBeenCalled();
    expect(submitSignupAction).not.toHaveBeenCalled();
  });
});

describe('ExportManager', () => {
  it('publishes vendor and finalize operations through the API', async () => {
    const user = userEvent.setup();
    render(<ExportManager guildId="guild-1" run={run} onChanged={vi.fn()} />);
    await user.click(screen.getByText('Manage payout thread'));
    await user.type(screen.getByPlaceholderText('Vendor'), 'New vendor');
    await user.click(screen.getByRole('button', { name: 'Change vendor' }));
    await user.selectOptions(screen.getByLabelText('Final share status'), 'cancelled');
    await user.click(screen.getByRole('button', { name: 'Set status' }));

    await waitFor(() =>
      expect(submitExportAction).toHaveBeenCalledWith('guild-1', 'thread-1', 'changesharevendor', {
        vendor: 'New vendor',
      })
    );
    expect(window.confirm).toHaveBeenCalled();
  });

  it('reloads auth after an expired-session action error', async () => {
    const onUnauthorized = vi.fn();
    vi.mocked(submitExportAction).mockRejectedValue(new ApiError('Session expired', 401));
    const user = userEvent.setup();
    render(
      <ExportManager
        guildId="guild-1"
        run={run}
        onChanged={vi.fn()}
        onUnauthorized={onUnauthorized}
      />
    );
    await user.click(screen.getByText('Manage payout thread'));
    await user.click(screen.getByRole('button', { name: 'Resync' }));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalled());
  });

  it('does not render without a Discord thread', () => {
    const { container } = render(
      <ExportManager guildId="guild-1" run={{ ...run, threadId: null }} onChanged={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe('PayoutReleaseManager', () => {
  it('reloads auth after an expired-session release error', async () => {
    const onUnauthorized = vi.fn();
    vi.mocked(submitPayoutRelease).mockRejectedValue(new ApiError('Session expired', 401));
    const user = userEvent.setup();
    render(
      <PayoutReleaseManager guildId="guild-1" onChanged={vi.fn()} onUnauthorized={onUnauthorized} />
    );
    await user.click(screen.getByText(/Release shares/));
    await user.type(screen.getByLabelText('Recipient Discord user ID'), 'user-2');
    await user.type(screen.getByLabelText('Discord output channel ID'), 'channel-2');
    await user.click(screen.getByRole('button', { name: /Release and post/ }));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalled());
  });

  it('submits the release with a Discord output channel', async () => {
    const onChanged = vi.fn();
    const user = userEvent.setup();
    render(<PayoutReleaseManager guildId="guild-1" onChanged={onChanged} />);
    await user.click(screen.getByText(/Release shares/));
    await user.type(screen.getByLabelText('Recipient Discord user ID'), 'user-2');
    await user.type(screen.getByLabelText('Discord output channel ID'), 'channel-2');
    await user.click(screen.getByRole('button', { name: /Release and post/ }));

    await waitFor(() =>
      expect(submitPayoutRelease).toHaveBeenCalledWith('guild-1', 'user-2', 'channel-2', 'all')
    );
    expect(onChanged).toHaveBeenCalled();
  });
});

describe('SettingsManager', () => {
  it('reloads auth after an expired-session settings error', async () => {
    const onUnauthorized = vi.fn();
    vi.mocked(updateGuildSettings).mockRejectedValue(new ApiError('Session expired', 401));
    const user = userEvent.setup();
    render(
      <SettingsManager
        guild={dashboard.guild}
        data={{ settings: dashboard.settings }}
        onChanged={vi.fn()}
        onUnauthorized={onUnauthorized}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Save setting' }));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalled());
  });

  it('submits payout-channel and advanced patches', async () => {
    const onChanged = vi.fn();
    const user = userEvent.setup();
    render(
      <SettingsManager
        guild={dashboard.guild}
        data={{ settings: dashboard.settings }}
        onChanged={onChanged}
      />
    );
    await user.clear(screen.getByLabelText(/Payout forum channel ID/));
    await user.type(screen.getByLabelText(/Payout forum channel ID/), 'forum-2');
    await user.click(screen.getByRole('button', { name: 'Save setting' }));

    await waitFor(() =>
      expect(updateGuildSettings).toHaveBeenCalledWith('guild-1', {
        payoutChannelId: 'forum-2',
      })
    );
    expect(onChanged).toHaveBeenCalled();
  });

  it('is hidden from non-administrators', () => {
    const memberDashboard = {
      ...dashboard,
      guild: {
        ...dashboard.guild,
        permissions: { administrator: false, manageGuild: false },
      },
    };
    const { container } = render(
      <SettingsManager
        guild={memberDashboard.guild}
        data={{ settings: memberDashboard.settings }}
        onChanged={vi.fn()}
      />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
