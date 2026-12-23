import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { DashboardLayout } from './DashboardLayout';

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      username: 'alice',
      displayName: 'Alice',
      avatarUrl: 'https://example.test/avatar.png',
    },
    guilds: [
      {
        id: 'guild-1',
        name: 'Guild One',
        iconUrl: null,
        isPayoutEnabled: true,
        isSignupEnabled: true,
        permissions: { administrator: true, manageGuild: true },
      },
    ],
  }),
}));

describe('DashboardLayout', () => {
  it('renders account data, guild options, navigation, and footer', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/guilds/guild-1']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/guilds/:guildId" element={<div>Outlet content</div>} />
            <Route path="/guilds" element={<div>Guild selector</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Alice')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Select Discord server' }));
    expect(screen.getByRole('option', { name: 'Guild One' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Select Discord server' }));
    expect(screen.queryByText('Overview')).not.toBeInTheDocument();
    expect(screen.queryByText('Payouts')).not.toBeInTheDocument();
    expect(screen.queryByText('Signups')).not.toBeInTheDocument();
    expect(screen.getByText('Outlet content')).toBeInTheDocument();
    expect(screen.getByText(/Botbito data is sourced/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Select Discord server' }));
    await user.click(screen.getByRole('option', { name: 'Choose a Discord server' }));
    expect(screen.getByRole('button', { name: 'Select Discord server' })).toHaveTextContent(
      'Choose a Discord server'
    );
  });

  it('preserves the selected guild while visiting a legal page', async () => {
    const user = userEvent.setup();
    window.sessionStorage.clear();
    render(
      <MemoryRouter initialEntries={['/guilds/guild-1']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/guilds/:guildId" element={<div>Guild dashboard</div>} />
            <Route path="/botbito-discord/terms-of-service" element={<div>Terms document</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Select Discord server' })).toHaveTextContent(
      'Guild One'
    );

    await user.click(screen.getByRole('button', { name: 'Open account menu' }));
    await user.click(screen.getByRole('menuitem', { name: 'Terms of Service' }));

    expect(screen.getByText('Terms document')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select Discord server' })).toHaveTextContent(
      'Guild One'
    );
  });

  it('shows legal and logout links from the user menu', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/guilds/guild-1']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/guilds/:guildId" element={<div>Guild dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Open account menu' }));

    expect(screen.getByRole('menuitem', { name: 'Terms of Service' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();
  });
});
