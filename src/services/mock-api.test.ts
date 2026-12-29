import { afterEach, describe, expect, it, vi } from 'vitest';

import { getMockAvailableRuns } from './mock-api';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('getMockAvailableRuns', () => {
  it('creates 25 future runs for dashboard list testing', () => {
    const before = Date.now();
    const { availableRuns } = getMockAvailableRuns();

    expect(availableRuns).toHaveLength(25);
    expect(new Set(availableRuns.map((run) => run.id)).size).toBe(25);
    expect(availableRuns.every((run) => Number(run.timestamp) > before)).toBe(true);
    expect(availableRuns.some((run) => (run.signupCount ?? 0) < (run.slotCount ?? 0))).toBe(true);
    expect(availableRuns.every((run) => (run.signupCount ?? 0) <= (run.slotCount ?? 0))).toBe(true);
  });

  it('bypasses the available-runs request when local mocking is enabled', async () => {
    vi.stubEnv('VITE_MOCK_AVAILABLE_RUNS', 'true');
    vi.stubGlobal('fetch', vi.fn());

    const { getGuildDashboardAvailableRuns } = await import('./api');
    const { availableRuns } = await getGuildDashboardAvailableRuns('guild-1');

    expect(availableRuns).toHaveLength(25);
    expect(fetch).not.toHaveBeenCalled();
  });
});
