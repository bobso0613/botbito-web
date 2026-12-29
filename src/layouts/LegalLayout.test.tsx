import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import type { AuthContextValue } from '../contexts/auth';
import { LegalLayout } from './LegalLayout';

const auth = vi.hoisted(
  () =>
    ({
      status: 'anonymous',
      user: null,
      guilds: [],
      error: null,
      reload: vi.fn(),
    }) as AuthContextValue
);

vi.mock('../hooks/useAuth', () => ({ useAuth: () => auth }));
vi.mock('../components/AuthenticatedHeaderControls', () => ({
  AuthenticatedHeaderControls: () => <div>Account controls</div>,
}));
vi.mock('../components/Footer', () => ({ default: () => <footer>Site footer</footer> }));
vi.mock('../components/StickyButton', () => ({ default: () => <button>Scroll to top</button> }));
vi.mock('../components/Header', () => ({
  default: ({
    logoText,
    routes,
    rightContent,
  }: {
    logoText: string;
    routes: Array<{ handle?: { label?: string } }>;
    rightContent?: React.ReactNode;
  }) => (
    <header>
      <span>{logoText}</span>
      {routes.map((route) => (
        <span key={route.handle?.label}>{route.handle?.label}</span>
      ))}
      {rightContent}
    </header>
  ),
}));

const renderLayout = () =>
  render(
    <MemoryRouter initialEntries={['/botbito-discord/terms-of-service']}>
      <Routes>
        <Route element={<LegalLayout />}>
          <Route path="/botbito-discord/terms-of-service" element={<div>Legal content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

describe('LegalLayout', () => {
  it('keeps public legal navigation and page content available anonymously', () => {
    auth.status = 'anonymous';
    auth.user = null;
    auth.guilds = [];

    renderLayout();

    expect(screen.getByText('Terms of Service')).toBeInTheDocument();
    expect(screen.getByText('Privacy Policy')).toBeInTheDocument();
    expect(screen.getByText('Legal content')).toBeInTheDocument();
    expect(screen.getByText('Site footer')).toBeInTheDocument();
    expect(screen.queryByText('Account controls')).not.toBeInTheDocument();
  });

  it('adds authenticated account controls without public legal links', () => {
    auth.status = 'authenticated';
    auth.user = {
      id: 'user-1',
      username: 'alice',
      displayName: 'Alice',
      avatarUrl: null,
    };
    auth.guilds = [];

    renderLayout();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Commands')).toBeInTheDocument();
    expect(screen.queryByText('Terms of Service')).not.toBeInTheDocument();
    expect(screen.queryByText('Privacy Policy')).not.toBeInTheDocument();
    expect(screen.getByText('Account controls')).toBeInTheDocument();
  });
});
