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
  });

  it('links pending payout threads and shows vendor metadata', () => {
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
    expect(screen.getByText('Vendor: Bob')).toBeInTheDocument();
  });
});
