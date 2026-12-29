import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { LoginPage } from './LoginPage';

const apiOrigin = import.meta.env.VITE_API_BASE_URL ?? '';

describe('LoginPage', () => {
  it('links to the Discord OAuth endpoint', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Continue with Discord' })).toHaveAttribute(
      'href',
      `${apiOrigin}/auth/discord`
    );
    expect(screen.getByText(/Sign in with Discord to view payouts/i)).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Commands' })).toBeInTheDocument();
    expect(screen.getAllByRole('presentation')).toHaveLength(2);
    expect(screen.getAllByRole('presentation')[1]).toHaveAttribute('loading', 'lazy');
    expect(screen.getAllByRole('link', { name: 'Terms of Service' })[0]).toHaveAttribute(
      'href',
      '/botbito-discord/terms-of-service'
    );
    expect(screen.getAllByRole('link', { name: 'Privacy Policy' })[0]).toHaveAttribute(
      'href',
      '/botbito-discord/privacy-policy'
    );
    expect(screen.getByRole('link', { name: 'bobito' })).toHaveAttribute(
      'href',
      'https://discord.com/users/92073343238279168'
    );
    expect(screen.getByRole('link', { name: 'bobito' })).toHaveAttribute(
      'data-discord-app-url',
      'discord://-/users/92073343238279168'
    );
  });
});
