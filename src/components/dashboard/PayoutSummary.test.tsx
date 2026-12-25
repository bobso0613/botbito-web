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
    render(<PayoutSummary data={data} />);

    expect(screen.getByRole('presentation')).toHaveAttribute('src', data.payout.claimableEmojiUrl);
    expect(screen.getByRole('presentation')).toHaveAttribute('alt', '');
    expect(screen.getByText('2 z')).toBeInTheDocument();
    expect(screen.getByText('1 z')).toBeInTheDocument();
    expect(screen.getByText('3 z')).toBeInTheDocument();
  });

  it('links the configured payout contact', () => {
    render(<PayoutSummary data={data} />);

    expect(screen.getByRole('link', { name: '@payout-contact' })).toHaveAttribute(
      'href',
      'https://discord.com/users/contact-1'
    );
  });
});
