import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AuthContext, type AuthContextValue } from '../contexts/auth';
import { useAuth } from './useAuth';

describe('useAuth', () => {
  it('returns the current authentication context', () => {
    const value: AuthContextValue = {
      status: 'authenticated',
      user: {
        id: 'user-1',
        username: 'alice',
        displayName: 'Alice',
        avatarUrl: null,
      },
      guilds: [],
      error: null,
      reload: vi.fn(),
    };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current).toBe(value);
  });

  it('requires an AuthProvider ancestor', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used inside AuthProvider'
    );
  });
});
