import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App';
import type { BotbitoGuild } from './types/api';

const auth = vi.hoisted(() => ({
  status: 'loading' as 'loading' | 'anonymous' | 'authenticated' | 'error',
  error: null as string | null,
  guilds: [] as BotbitoGuild[],
  user: null,
}));

vi.mock('./hooks/useAuth', () => ({ useAuth: () => auth }));
vi.mock('./contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('./pages/LoginPage', () => ({ LoginPage: () => <div>Login</div> }));
vi.mock('./pages/BotbitoDiscordLegalPage', () => ({
  BotbitoDiscordLegalPage: ({ title }: { title: string }) => <div>{title} document</div>,
}));
vi.mock('./pages/CommandsPage', () => ({
  CommandsPage: () => <div>Commands page</div>,
}));
vi.mock('./layouts/DashboardLayout', async () => {
  const { Outlet } = await vi.importActual<{ Outlet: React.ComponentType }>('react-router-dom');
  return {
    DashboardLayout: () => (
      <>
        <div>Dashboard Layout</div>
        <Outlet />
      </>
    ),
  };
});

beforeEach(() => {
  auth.status = 'loading';
  auth.error = null;
  auth.guilds = [];
  window.sessionStorage.clear();
  window.history.pushState({}, '', '/');
});

describe('App', () => {
  it('renders loading state', () => {
    render(<App />);
    expect(screen.getByText(/Loading your Botbito guilds/)).toBeInTheDocument();
  });

  it('renders login for anonymous users', () => {
    auth.status = 'anonymous';
    render(<App />);
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('renders API failures explicitly', () => {
    auth.status = 'error';
    auth.error = 'network down';
    render(<App />);
    expect(screen.getByText('Botbito API unavailable')).toBeInTheDocument();
    expect(screen.getByText('network down')).toBeInTheDocument();
  });

  it('renders authenticated dashboard routes', () => {
    auth.status = 'authenticated';
    render(<App />);
    expect(screen.getByText('Dashboard Layout')).toBeInTheDocument();
  });

  it('returns Home to the last selected guild', async () => {
    auth.status = 'authenticated';
    auth.guilds = [
      {
        id: 'guild-1',
        name: 'Guild 1',
        iconUrl: null,
        isPayoutEnabled: true,
        isSignupEnabled: true,
        permissions: { administrator: true, manageGuild: true },
      },
    ];
    window.sessionStorage.setItem('botbito.selected-guild', 'guild-1');

    render(<App />);

    await vi.waitFor(() => expect(window.location.pathname).toBe('/guilds/guild-1'));
  });

  it('does not redirect Home to a guild no longer available to the user', async () => {
    auth.status = 'authenticated';
    auth.guilds = [];
    window.sessionStorage.setItem('botbito.selected-guild', 'removed-guild');

    render(<App />);

    await vi.waitFor(() => expect(window.location.pathname).toBe('/guilds'));
  });

  it.each(['loading', 'anonymous', 'error'] as const)(
    'keeps legal routes public while auth is %s',
    (status) => {
      auth.status = status;
      auth.error = status === 'error' ? 'network down' : null;
      window.history.pushState({}, '', '/botbito-discord/privacy-policy');

      render(<App />);

      expect(screen.getByText('Privacy Policy document')).toBeInTheDocument();
      expect(screen.queryByText('Login')).not.toBeInTheDocument();
      expect(screen.queryByText('Botbito API unavailable')).not.toBeInTheDocument();
    }
  );

  it('keeps the commands page public while anonymous', () => {
    auth.status = 'anonymous';
    window.history.pushState({}, '', '/commands');

    render(<App />);

    expect(screen.getByText('Commands page')).toBeInTheDocument();
    expect(screen.queryByText('Login')).not.toBeInTheDocument();
  });
});
