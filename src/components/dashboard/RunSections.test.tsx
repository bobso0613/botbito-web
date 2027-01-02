import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { DashboardRun } from '../../types/api';
import { AvailableRuns, PendingShares, UpcomingRuns } from './RunSections';

const run: DashboardRun = {
  id: 'run-1',
  channelId: 'channel-1',
  channelName: 'signup',
  title: 'Friday Run',
  organizerName: 'Organizer',
  timestamp: Date.now() + 90 * 60_000,
  role: 'High Priest',
  characterName: 'Cleric',
  isTbc: true,
};

describe('RunSections', () => {
  it('renders upcoming role metadata with a view action', () => {
    render(<UpcomingRuns guildId="guild-1" data={{ upcomingRuns: [run] }} />);

    expect(screen.getByText('Playing as: High Priest (Cleric) ❓')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Friday Run in Discord' })).toHaveTextContent(
      'View'
    );
    expect(screen.getByRole('link', { name: 'Open Friday Run in Discord' })).toHaveAttribute(
      'href',
      'https://discord.com/channels/guild-1/channel-1'
    );
    expect(screen.getByRole('link', { name: 'Open Friday Run in Discord' })).toHaveAttribute(
      'data-discord-app-url',
      'discord://-/channels/guild-1/channel-1'
    );
    expect(screen.getByRole('list')).toHaveClass('min-h-0', 'flex-1', 'overflow-y-auto');
    const item = screen.getByText('Friday Run').closest('li');
    expect(item).toHaveClass('bg-yellow-400/15', 'border-yellow-400/40');
    expect(screen.getByText(/\(in 1 hour 30 mins\)/)).toHaveClass('text-yellow-300');
    expect(screen.getByText('(starting soon)')).toHaveClass('text-xs', 'font-normal');
  });

  it('omits Discord actions when a run has no channel', () => {
    render(
      <UpcomingRuns
        guildId="guild-1"
        data={{ upcomingRuns: [{ ...run, channelId: '', channelName: null }] }}
      />
    );

    expect(
      screen.queryByRole('link', { name: 'Open Friday Run in Discord' })
    ).not.toBeInTheDocument();
  });

  it('filters outdated open runs and labels available actions as join', () => {
    render(
      <AvailableRuns
        guildId="guild-1"
        data={{
          availableRuns: [
            run,
            { ...run, id: 'past', title: 'Past Run', timestamp: Date.now() - 1_000 },
          ],
        }}
      />
    );

    expect(screen.queryByText('Past Run')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Friday Run in Discord' })).toHaveTextContent(
      'Join'
    );
    expect(screen.getByRole('list')).toHaveClass('min-h-0', 'flex-1', 'overflow-y-auto');
    expect(screen.getByText('Friday Run').closest('li')).toHaveClass('bg-yellow-400/15');
    expect(screen.getByText('(starting soon)')).toBeInTheDocument();
  });
});

describe('RunSections timing', () => {
  it('keeps runs at least two hours away on the normal background', () => {
    render(
      <UpcomingRuns
        guildId="guild-1"
        data={{ upcomingRuns: [{ ...run, timestamp: Date.now() + 3 * 60 * 60_000 }] }}
      />
    );

    expect(screen.getByText('Friday Run').closest('li')).toHaveClass(
      'bg-white/10',
      'border-white/10'
    );
    expect(screen.queryByText('(starting soon)')).not.toBeInTheDocument();
  });
});

describe('PendingShares', () => {
  it('links payout threads with desktop-first fallback and shows vendor metadata', () => {
    render(
      <PendingShares
        guildId="guild-1"
        data={{
          pendingShares: [
            {
              id: 'share-1',
              runTitle: 'Friday Run',
              amount: 10,
              threadId: 'thread-1',
              channelId: 'channel-1',
              vendor: 'Bob',
              instanceEmojis: ['🪜'],
              timestamp: 1_800_000_000_000,
            },
          ],
        }}
      />
    );

    expect(screen.getByRole('link', { name: 'Friday Run [🪜]' })).toHaveAttribute(
      'href',
      'https://discord.com/channels/guild-1/thread-1'
    );
    expect(screen.getByRole('link', { name: 'Friday Run [🪜]' })).toHaveAttribute(
      'data-discord-app-url',
      'discord://-/channels/guild-1/thread-1'
    );
    expect(screen.getByRole('list')).toHaveClass('min-h-0', 'flex-1', 'overflow-y-auto');
    expect(screen.getByText('Vendor: Bob')).toBeInTheDocument();
  });

  it('shows unavailable personal identity instead of an empty balance', () => {
    render(
      <PendingShares
        guildId="guild-1"
        data={{ personalAvailable: false, pendingShares: [] }}
      />
    );

    expect(screen.getByText('Pending shares unavailable.')).toBeInTheDocument();
    expect(screen.queryByText('No pending shares right now.')).not.toBeInTheDocument();
  });
});
