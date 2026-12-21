import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App, { deriveAppBasename } from './App';

const auth = vi.hoisted(() => ({
  status: 'loading' as 'loading' | 'anonymous' | 'authenticated' | 'error',
  error: null as string | null,
  guilds: [],
  user: null,
}));

vi.mock('./hooks/useAuth', () => ({ useAuth: () => auth }));
vi.mock('./contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('./pages/LoginPage', () => ({ LoginPage: () => <div>Login</div> }));
vi.mock('./layouts/DashboardLayout', () => ({
  DashboardLayout: () => <div>Dashboard Layout</div>,
}));

beforeEach(() => {
  auth.status = 'loading';
  auth.error = null;
  window.history.pushState({}, '', '/');
});

describe('App', () => {
  it.each([
    ['/', '/'],
    ['', '/'],
    ['/botbito-web/', '/botbito-web'],
  ])('derives the router basename from %j', (baseUrl, expected) => {
    expect(deriveAppBasename(baseUrl)).toBe(expected);
  });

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
});
