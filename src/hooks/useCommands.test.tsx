import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as ApiModule from '../services/api';
import { getCommands } from '../services/api';
import { useCommands } from './useCommands';

vi.mock('../services/api', async () => {
  const actual = await vi.importActual<typeof ApiModule>('../services/api');
  return { ...actual, getCommands: vi.fn() };
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useCommands', () => {
  it('loads command categories and clears loading state', async () => {
    const categories = [{ name: 'General', commands: [] }];
    vi.mocked(getCommands).mockResolvedValue(categories);

    const { result } = renderHook(() => useCommands());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.categories).toEqual(categories);
    expect(result.current.error).toBeNull();
  });

  it.each([
    [new Error('Command guide unavailable'), 'Command guide unavailable'],
    ['network failure', 'Unable to load commands.'],
  ])('preserves a readable request failure', async (failure, expectedMessage) => {
    vi.mocked(getCommands).mockRejectedValue(failure);

    const { result } = renderHook(() => useCommands());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.categories).toEqual([]);
    expect(result.current.error).toBe(expectedMessage);
  });
});
