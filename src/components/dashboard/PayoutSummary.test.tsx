import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { GuildDashboardPayouts } from '../../types/api';
import { PayoutSummary } from './PayoutSummary';

const data: GuildDashboardPayouts = {
  payout: {
    currency: 'z',
    claimableEmojiUrl: 'https://cdn.discordapp.com/emojis/123.gif',
    claimContact: { id: 'contact-1', tag: 'payout-contact' },
    personal: {
      displayName: 'Alice',
      discordTag: 'alice',
      pending: 1.9,
      shareReady: 2.9,
      distributed: 3.9,
    },
    members: [],
    totalPending: 1.9,
    totalShareReady: 2.9,
    totalDistributed: 3.9,
  },
};

describe('PayoutSummary', () => {
  it('renders Excel-color cards, whole amounts, and the custom claimable emoji', () => {
    render(
      <PayoutSummary
        data={data}
        currentUserId="user-1"
        tips={{
          tips: [
            {
              id: 'received',
              from: { id: 'user-2', displayName: 'Bob', discordTag: 'bob' },
              to: { id: 'user-1', displayName: 'Alice', discordTag: 'alice' },
              amount: 25,
              timestamp: null,
            },
            {
              id: 'given',
              from: { id: 'user-1', displayName: 'Alice', discordTag: 'alice' },
              to: { id: 'user-2', displayName: 'Bob', discordTag: 'bob' },
              amount: 10,
              timestamp: null,
            },
          ],
        }}
      />
    );

    expect(screen.getByRole('presentation')).toHaveAttribute('src', data.payout.claimableEmojiUrl);
    expect(screen.getByRole('presentation')).toHaveAttribute('alt', '');
    expect(screen.getByText('2 z')).toBeInTheDocument();
    expect(screen.getByText('1 z')).toBeInTheDocument();
    expect(screen.getByText('3 z')).toBeInTheDocument();
    expect(screen.getByText('15 z')).toBeInTheDocument();
    expect(screen.getByText('🫙')).toBeInTheDocument();
    expect(screen.getByText('Tips (30d)')).toBeInTheDocument();
    expect(screen.getByText('Claimable').closest('div')?.parentElement).toHaveClass(
      'grid-cols-1',
      'sm:grid-cols-2'
    );
  });

  it('links the configured payout contact', () => {
    render(<PayoutSummary data={data} tips={null} currentUserId="user-1" />);

    expect(screen.getByRole('link', { name: '@payout-contact' })).toHaveAttribute(
      'href',
      'https://discord.com/users/contact-1'
    );
    expect(screen.getByRole('link', { name: '@payout-contact' })).toHaveAttribute(
      'data-discord-app-url',
      'discord://-/users/contact-1'
    );
  });

  it('shows unavailable personal balances without hiding tip data', () => {
    render(
      <PayoutSummary
        data={{ ...data, payout: { ...data.payout, personal: null } }}
        currentUserId="user-1"
        tips={{
          tips: [
            {
              id: 'received',
              from: { id: 'user-2', displayName: 'Bob', discordTag: 'bob' },
              to: { id: 'user-1', displayName: 'Alice', discordTag: 'alice' },
              amount: 25,
              timestamp: null,
            },
          ],
        }}
      />
    );

    expect(screen.getAllByText('Unavailable')).toHaveLength(3);
    expect(screen.getByText('25 z')).toBeInTheDocument();
    expect(screen.queryByText('0 z')).not.toBeInTheDocument();
  });

  it('shows zero balances for an available personal payout row', () => {
    render(
      <PayoutSummary
        data={{
          ...data,
          payout: {
            ...data.payout,
            personal: {
              displayName: 'Alice',
              discordTag: 'alice',
              pending: 0,
              shareReady: 0,
              distributed: 0,
            },
          },
        }}
        currentUserId="user-1"
        tips={null}
      />
    );

    expect(screen.getAllByText('0 z')).toHaveLength(3);
    expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();
  });
});
