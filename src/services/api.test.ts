import { afterEach, expect, it, vi } from 'vitest';

import {
  getCommands,
  getCurrentUser,
  getGuildDashboardAvailableRuns,
  getGuildDashboardCooldowns,
  getGuildDashboardExports,
  getGuildDashboardPayouts,
  getGuildDashboardPendingShares,
  getGuildDashboardSettings,
  getGuildDashboardSignups,
  getGuildDashboardStats,
  getGuildDashboardSummary,
  getGuildDashboardTips,
  getGuildDashboardUpcomingRuns,
  getGuilds,
  submitExportAction,
  submitPayoutRelease,
  submitSignupAction,
  submitSignupExport,
  updateGuildSettings,
} from './api';

const apiOrigin = import.meta.env.VITE_API_BASE_URL ?? '';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('loads command categories with session credentials', async () => {
  const categories = [{ name: 'General', commands: [] }];
  const fetchMock = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify({ categories }), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);

  await expect(getCommands()).resolves.toEqual(categories);
  expect(fetchMock).toHaveBeenCalledWith(`${apiOrigin}/api/commands`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
});

it('loads the current user with session credentials', async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        user: {
          id: 'user-1',
          username: 'botbito',
          displayName: 'Botbito',
          avatarUrl: null,
        },
      }),
      { status: 200 }
    )
  );
  vi.stubGlobal('fetch', fetchMock);

  await expect(getCurrentUser()).resolves.toMatchObject({ id: 'user-1' });
  expect(fetchMock).toHaveBeenCalledWith(
    `${apiOrigin}/api/me`,
    expect.objectContaining({ credentials: 'include' })
  );
});

it('loads encoded dashboard sections independently', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);

  await getGuildDashboardSummary('guild/one');
  await getGuildDashboardPayouts('guild/one');
  await getGuildDashboardSignups('guild/one');
  await getGuildDashboardExports('guild/one');
  await getGuildDashboardStats('guild/one');
  await getGuildDashboardSettings('guild/one');
  await getGuildDashboardUpcomingRuns('guild/one');
  await getGuildDashboardPendingShares('guild/one');
  await getGuildDashboardAvailableRuns('guild/one');
  await getGuildDashboardCooldowns('guild/one');
  await getGuildDashboardTips('guild/one');

  const paths = fetchMock.mock.calls.map(([url]) => String(url));
  expect(paths).toEqual([
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/summary`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/payouts`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/signups`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/exports`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/stats`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/settings`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/upcoming-runs`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/pending-shares`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/available-runs`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/cooldowns`,
    `${apiOrigin}/api/guilds/guild%2Fone/dashboard/tips`,
  ]);
});

it('surfaces API error messages with the status code', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Guild access denied.' }), {
        status: 403,
      })
    )
  );

  await expect(getCurrentUser()).rejects.toMatchObject({
    message: 'Guild access denied.',
    status: 403,
  });
});

it('maps known API error codes to readable messages', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ error: 'GUILD_SETTINGS_NOT_FOUND' }), { status: 404 })
      )
  );

  await expect(getGuildDashboardSettings('guild-1')).rejects.toMatchObject({
    message: 'Guild settings are not available yet.',
    status: 404,
  });
});

it('does not interpret inherited object keys as API error codes', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'toString' }), { status: 500 }))
  );

  await expect(getCurrentUser()).rejects.toMatchObject({ message: 'toString', status: 500 });
});

it('submits revision-aware signup actions with idempotency and cookies', async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        operationId: 'operation-1',
        status: 'succeeded',
        result: {},
        audit: {},
      }),
      { status: 200 }
    )
  );
  vi.stubGlobal('fetch', fetchMock);

  await submitSignupAction('guild-1', 'channel-1', 'add', { input: '1' }, 'revision-1');

  expect(fetchMock).toHaveBeenCalledWith(
    `${apiOrigin}/api/guilds/guild-1/signup-sheets/channel-1/actions`,
    expect.objectContaining({
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({
        action: 'add',
        payload: { input: '1' },
        expectedUpdatedAt: 'revision-1',
      }),
    })
  );
  const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
  expect((init.headers as Record<string, string>)['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
});

it('loads guilds and constructs each mutation endpoint', async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        guilds: [],
        operationId: 'operation-1',
        status: 'succeeded',
        result: {},
        audit: {},
      }),
      { status: 200 }
    )
  );
  vi.stubGlobal('fetch', fetchMock);

  await expect(getGuilds()).resolves.toEqual([]);
  await submitSignupExport('guild/1', 'channel-1', { vendor: 'Vendor' });
  await submitExportAction('guild-1', 'thread/1', 'resyncexport', {});
  await submitPayoutRelease('guild-1', 'user-1', 'channel-1', 10);
  await updateGuildSettings('guild-1', { payoutChannelId: 'forum-1' });

  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(
    expect.arrayContaining([
      `${apiOrigin}/api/guilds`,
      `${apiOrigin}/api/guilds/guild%2F1/exports`,
      `${apiOrigin}/api/guilds/guild-1/exports/thread%2F1/actions`,
      `${apiOrigin}/api/guilds/guild-1/payouts/releases`,
      `${apiOrigin}/api/guilds/guild-1/settings`,
    ])
  );
});

it('uses the safe mapping for bot operation service failures', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: 'BOT_OPERATION_SERVICE_UNAVAILABLE',
          message: 'Start the bot gateway process and retry.',
        }),
        { status: 503 }
      )
    )
  );

  await expect(submitExportAction('guild-1', 'thread-1', 'resyncexport', {})).rejects.toMatchObject(
    {
      message: 'Botbito is temporarily unable to process this action.',
      status: 503,
    }
  );
});

it('preserves INVALID_INPUT details and its user message', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          operationId: 'operation-invalid',
          status: 'failed',
          result: { code: 'INVALID_INPUT', message: 'Slot 9 does not exist.' },
        }),
        { status: 409 }
      )
    )
  );

  await expect(
    submitSignupAction(
      'guild-1',
      'channel-1',
      'add',
      { input: '9', char: '', replaceOccupied: false },
      'revision-1'
    )
  ).rejects.toMatchObject({
    message: 'Slot 9 does not exist.',
    status: 409,
    operationCode: 'INVALID_INPUT',
    operationId: 'operation-invalid',
  });
});

it('maps INVALID_INPUT when the operation has no message', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          operationId: 'operation-invalid',
          status: 'failed',
          result: { code: 'INVALID_INPUT' },
        }),
        { status: 409 }
      )
    )
  );

  await expect(
    submitSignupAction(
      'guild-1',
      'channel-1',
      'add',
      { input: '9', char: '', replaceOccupied: false },
      'revision-1'
    )
  ).rejects.toMatchObject({
    message: 'Please correct the input and try again.',
    status: 409,
    operationCode: 'INVALID_INPUT',
  });
});

it('falls back safely when an operation code has no mapped message', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          operationId: 'operation-stale',
          status: 'failed',
          result: { code: 'STALE_OPERATION' },
        }),
        { status: 409 }
      )
    )
  );

  await expect(
    submitSignupAction(
      'guild-1',
      'channel-1',
      'add',
      { input: '1', char: '', replaceOccupied: false },
      'revision-1'
    )
  ).rejects.toMatchObject({
    message: 'Request failed with status 409',
    status: 409,
    operationCode: 'STALE_OPERATION',
    operationId: 'operation-stale',
  });
});

it('prefers a top-level mutation error message when no special code is present', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'UNKNOWN_ERROR', message: 'Helpful detail.' }), {
        status: 500,
      })
    )
  );

  await expect(submitExportAction('guild-1', 'thread-1', 'resyncexport', {})).rejects.toMatchObject(
    {
      message: 'Helpful detail.',
      status: 500,
    }
  );
});

it('preserves operation details for manual-review responses', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          operationId: 'operation-review',
          status: 'manual-review',
          result: { message: 'Inspect the sheet.' },
        }),
        { status: 409 }
      )
    )
  );

  await expect(
    submitExportAction('guild-1', 'thread-1', 'finalize', { status: 'ready' })
  ).rejects.toMatchObject({
    message: 'Inspect the sheet.',
    status: 409,
    operationStatus: 'manual-review',
    operationId: 'operation-review',
  });
});
