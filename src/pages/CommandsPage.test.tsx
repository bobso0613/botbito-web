import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCommands } from '../services/api';
import { CommandsPage } from './CommandsPage';

vi.mock('../services/api', () => ({ getCommands: vi.fn() }));

describe('CommandsPage', () => {
  beforeEach(() => {
    vi.mocked(getCommands).mockResolvedValue([
      {
        name: 'Payout',
        commands: [
          {
            name: '/payout',
            description: 'View payout balances (Administrator only).',
            summary: 'View payout balances (organizer only).',
            emoji: '💰',
            audience: 'Member',
            parameters: [{ name: 'user', description: 'Select a member.' }],
          },
        ],
      },
    ]);
  });

  it('renders command categories from the web API', async () => {
    const user = userEvent.setup();
    render(<CommandsPage />);

    expect(screen.getByText('Loading commands...')).toBeInTheDocument();
    expect(await screen.findByText('💰 /payout')).toBeInTheDocument();
    expect(screen.getByText('Category:', { exact: false })).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Member' })).toHaveClass('text-white');
    expect(screen.getByRole('button', { name: 'Run Organizer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Admin' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveValue('');
    expect(screen.getByText('View payout balances.')).toBeInTheDocument();
    expect(screen.queryByText(/organizer only|Administrator only/i)).not.toBeInTheDocument();
    const parameterSummary = screen.getByLabelText('Show parameters for /payout');
    const parameterDetails = parameterSummary.closest('details');
    expect(parameterDetails).not.toHaveAttribute('open');
    await user.click(parameterSummary);
    expect(parameterDetails).toHaveAttribute('open');
    expect(screen.getByText('Category:', { exact: false })).toBeVisible();
    expect(screen.getByText('user')).toBeInTheDocument();
    expect(screen.getByText('(optional)')).toBeInTheDocument();
  });

  it('searches command names, descriptions, and parameters per tab', async () => {
    const user = userEvent.setup();
    render(<CommandsPage />);

    const search = await screen.findByRole('searchbox', { name: 'Search Member commands' });
    await user.type(search, 'Select a member');

    expect(screen.getByText('💰 /payout')).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'not present');

    expect(screen.getByText('No commands match this search.')).toBeInTheDocument();
    expect(screen.queryByText('💰 /payout')).not.toBeInTheDocument();
  });

  it('filters commands by category', async () => {
    const user = userEvent.setup();
    vi.mocked(getCommands).mockResolvedValueOnce([
      {
        name: 'Payout',
        commands: [
          {
            name: '/payout',
            description: 'View payout balances.',
            emoji: '💰',
            audience: 'Member',
          },
        ],
      },
      {
        name: 'Schedule',
        commands: [
          {
            name: '/mysched',
            description: 'View schedules.',
            emoji: '🗓️',
            audience: 'Member',
          },
        ],
      },
    ]);
    render(<CommandsPage />);

    const category = await screen.findByRole('combobox', { name: 'Category' });
    await user.selectOptions(category, 'Schedule');

    expect(screen.queryByText('/payout', { exact: false })).not.toBeInTheDocument();
    expect(screen.getByText('/mysched', { exact: false })).toBeInTheDocument();
  });

  it('sorts commands alphabetically and supports the Command header sort', async () => {
    const user = userEvent.setup();
    vi.mocked(getCommands).mockResolvedValueOnce([
      {
        name: 'Mixed',
        commands: [
          { name: '/zeta', description: 'Z command.', emoji: 'Z', audience: 'Member' },
          { name: '/alpha', description: 'A command.', emoji: 'A', audience: 'Member' },
        ],
      },
    ]);
    render(<CommandsPage />);

    await screen.findByText('A /alpha');
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('/alpha');

    await user.click(screen.getByRole('columnheader', { name: /Command/ }));
    await user.click(screen.getByRole('columnheader', { name: /Command/ }));
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('/zeta');
  });

  it('shows API failures explicitly', async () => {
    vi.mocked(getCommands).mockRejectedValueOnce(new Error('Command service unavailable.'));

    render(<CommandsPage />);

    expect(await screen.findByText('Command service unavailable.')).toBeInTheDocument();
  });
});
