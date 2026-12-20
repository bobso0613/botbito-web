import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuth } from '../hooks/useAuth';
import type * as ApiModule from '../services/api';
import { ApiError, getCurrentUser, getGuilds } from '../services/api';
import { AuthProvider } from './AuthContext';

vi.mock('../services/api', async (importOriginal) => {
  const original = await importOriginal<typeof ApiModule>();
  return { ...original, getCurrentUser: vi.fn(), getGuilds: vi.fn() };
});

const Consumer = () => {
  const { status, user, guilds, error } = useAuth();
  return (
    <div>
      <span>{status}</span>
      <span>{user?.displayName}</span>
      <span>{guilds.length}</span>
      <span>{error}</span>
    </div>
  );
};

beforeEach(() => vi.clearAllMocks());

describe('AuthProvider', () => {
  it('loads the authenticated Discord user and guilds', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 'user-1',
      username: 'alice',
      displayName: 'Alice',
      avatarUrl: null,
    });
    vi.mocked(getGuilds).mockResolvedValue([
      {
        id: 'guild-1',
        name: 'Guild',
        iconUrl: null,
        isPayoutEnabled: true,
        isSignupEnabled: true,
        permissions: { administrator: false, manageGuild: false },
      },
    ]);

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByText('authenticated')).toBeInTheDocument());
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('distinguishes an unauthenticated response from an API failure', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));
    vi.mocked(getGuilds).mockRejectedValue(new ApiError('UNAUTHENTICATED', 401));
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByText('anonymous')).toBeInTheDocument());
  });

  it('exposes non-authentication API failures', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue(new Error('network down'));
    vi.mocked(getGuilds).mockRejectedValue(new Error('network down'));
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByText('error')).toBeInTheDocument());
    expect(screen.getByText('network down')).toBeInTheDocument();
  });

  it('uses a safe message for non-Error failures', async () => {
    vi.mocked(getCurrentUser).mockRejectedValue('network down');
    vi.mocked(getGuilds).mockRejectedValue('network down');
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    expect(await screen.findByText('Could not contact the Botbito API.')).toBeInTheDocument();
  });
});
