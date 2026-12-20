import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LoginPage } from './LoginPage';

const apiOrigin = import.meta.env.VITE_API_BASE_URL ?? '';

describe('LoginPage', () => {
  it('links to the Discord OAuth endpoint', () => {
    render(<LoginPage />);

    expect(screen.getByRole('link', { name: 'Continue with Discord' })).toHaveAttribute(
      'href',
      `${apiOrigin}/auth/discord`
    );
    expect(screen.getByText(/Sign in with Discord to view payouts/i)).toBeInTheDocument();
  });
});
