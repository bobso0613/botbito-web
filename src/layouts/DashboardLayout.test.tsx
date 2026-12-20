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
    expect(screen.getByRole('option', { name: 'Guild One' })).toBeInTheDocument();
    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Outlet content')).toBeInTheDocument();
    expect(screen.getByText(/Botbito data is sourced/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Select Discord guild'), '');
    expect(screen.getByLabelText('Select Discord guild')).toHaveValue('');
  });
});
