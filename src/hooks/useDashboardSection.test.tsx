import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useDashboardSection } from './useDashboardSection';

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, reject, resolve };
};

describe('useDashboardSection', () => {
  it('ignores an older guild response that completes last', async () => {
    const firstRequest = deferred<{ guild: string }>();
    const secondRequest = deferred<{ guild: string }>();
    const load = vi
      .fn<(guildId: string) => Promise<{ guild: string }>>()
      .mockImplementationOnce(() => firstRequest.promise)
      .mockImplementationOnce(() => secondRequest.promise);
    const { result, rerender } = renderHook(
      ({ guildId }: { guildId: string }) => useDashboardSection(guildId, load),
      { initialProps: { guildId: 'guild-1' } }
    );

    rerender({ guildId: 'guild-2' });
    await act(async () => secondRequest.resolve({ guild: 'guild-2' }));
    await waitFor(() => expect(result.current.data).toEqual({ guild: 'guild-2' }));

    await act(async () => firstRequest.resolve({ guild: 'guild-1' }));
    expect(result.current.data).toEqual({ guild: 'guild-2' });
  });

  it('retains current data and reports the fallback for a non-Error refresh failure', async () => {
    const load = vi
      .fn<(guildId: string) => Promise<{ guild: string }>>()
      .mockResolvedValueOnce({ guild: 'guild-1' })
      .mockRejectedValueOnce('network failure');
    const { result } = renderHook(() => useDashboardSection('guild-1', load));
    await waitFor(() => expect(result.current.data).toEqual({ guild: 'guild-1' }));

    act(() => result.current.reload());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ guild: 'guild-1' });
    expect(result.current.error).toBe('Could not load this dashboard section.');
  });

  it('reloads only this section when retry is requested', async () => {
    const load = vi
      .fn<(guildId: string) => Promise<{ guild: string }>>()
      .mockRejectedValueOnce(new Error('Section unavailable'))
      .mockResolvedValueOnce({ guild: 'guild-1' });
    const { result } = renderHook(() => useDashboardSection('guild-1', load));
    await waitFor(() => expect(result.current.error).toBe('Section unavailable'));

    act(() => result.current.reload());

    await waitFor(() => expect(result.current.data).toEqual({ guild: 'guild-1' }));
    expect(load).toHaveBeenCalledTimes(2);
  });
});
