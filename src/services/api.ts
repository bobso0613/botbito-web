import type {
  BotbitoGuild,
  BotCommandCategory,
  DiscordUser,
  GuildDashboardAvailableRuns,
  GuildDashboardCooldowns,
  GuildDashboardExports,
  GuildDashboardPayouts,
  GuildDashboardPendingShares,
  GuildDashboardSettings,
  GuildDashboardSignups,
  GuildDashboardStats,
  GuildDashboardSummary,
  GuildDashboardTips,
  GuildDashboardUpcomingRuns,
  OperationResult,
} from '../types/api';
import { getMockAvailableRuns } from './mock-api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const SHOULD_MOCK_AVAILABLE_RUNS =
  import.meta.env.DEV && import.meta.env.VITE_MOCK_AVAILABLE_RUNS === 'true';
const operationKeys = new Map<string, string>();
const readableApiErrors = new Map<string, string>([
  ['ADMINISTRATOR_REQUIRED', 'Administrator permission is required for this action.'],
  ['BOT_OPERATION_SERVICE_UNAVAILABLE', 'Botbito is temporarily unable to process this action.'],
  ['GUILD_FORBIDDEN', 'This Discord server is not available for your account.'],
  ['GUILD_SETTINGS_NOT_FOUND', 'Guild settings are not available yet.'],
  ['INTERNAL_ERROR', 'Botbito could not complete this request. Try again.'],
  ['INVALID_INPUT', 'Please correct the input and try again.'],
  ['OAUTH_REVALIDATION_FAILED', 'Your Discord session could not be refreshed. Sign in again.'],
  ['OPERATION_ID_CONFLICT', 'This operation conflicts with an existing request.'],
  ['UNAUTHENTICATED', 'Your Discord session has expired. Sign in again.'],
]);

const getReadableApiError = (message: string) => readableApiErrors.get(message) ?? message;

/**
 * Error returned when the Botbito API responds with a non-success status.
 *
 * Mutation errors also retain the operation metadata returned by the API, when
 * present, so callers can distinguish failures that require manual review.
 */
class ApiError extends Error {
  /** HTTP status code from the failed response. */
  readonly status: number;
  /** Botbito operation status, when the endpoint returned one. */
  readonly operationStatus?: OperationResult['status'];
  /** Identifier assigned to the failed operation, when available. */
  readonly operationId?: string;
  /** Stable result code returned by the failed operation, when available. */
  readonly operationCode?: string;

  /**
   * Creates an API error carrying HTTP and Botbito operation details.
   * @param message - Most useful message returned by the API.
   * @param status - HTTP response status.
   * @param operationStatus - Botbito operation outcome, when supplied.
   * @param operationId - Botbito operation identifier, when supplied.
   * @param operationCode - Stable result code, when supplied.
   */
  constructor(
    message: string,
    status: number,
    operationStatus?: OperationResult['status'],
    operationId?: string,
    operationCode?: string
  ) {
    super(message);
    this.status = status;
    this.operationStatus = operationStatus;
    this.operationId = operationId;
    this.operationCode = operationCode;
  }
}

interface MutationErrorDetails {
  code?: string;
  id?: string;
  message: string;
  status?: OperationResult['status'];
}

/**
 * Extracts user-facing details and operation metadata from a failed mutation response.
 * @param result - Parsed response body from the failed request.
 * @param status - HTTP response status used for a generic fallback.
 * @returns Normalized message and optional operation metadata.
 */
const getMutationError = (result: unknown, status: number): MutationErrorDetails => {
  const operation =
    result !== null && typeof result === 'object'
      ? (result as unknown as Partial<OperationResult>)
      : null;
  let message: string | undefined;
  if (
    typeof result === 'object' &&
    result !== null &&
    'message' in result &&
    typeof result.message === 'string'
  ) {
    message = result.message;
  } else if (Boolean(operation?.result) && typeof operation?.result === 'object') {
    message = operation.result.message;
  }
  const apiError =
    typeof result === 'object' &&
    result !== null &&
    'error' in result &&
    typeof result.error === 'string'
      ? result.error
      : `Request failed with status ${status}`;
  const operationCode = operation?.result?.code;
  const readableError = getReadableApiError(apiError);
  const readableOperationCode =
    typeof operationCode === 'string' ? readableApiErrors.get(operationCode) : undefined;
  return {
    code: operationCode,
    id: operation?.operationId,
    message:
      apiError === 'BOT_OPERATION_SERVICE_UNAVAILABLE'
        ? readableError
        : (message ?? readableOperationCode ?? readableError),
    status: operation?.status,
  };
};

/**
 * Sends a cookie-authenticated JSON mutation with a stable idempotency key.
 *
 * Failed requests retain the key so an identical retry reuses it; successful
 * requests remove the cached key. Concurrent identical mutations share the
 * same in-memory key until one succeeds.
 * @param path - API path appended to the configured base URL.
 * @param method - Supported mutation method.
 * @param body - JSON-serializable request body used in the idempotency fingerprint.
 * @returns The successful JSON response.
 * @throws {ApiError} When the API returns a non-success response.
 */
const mutate = async <T>(path: string, method: 'POST' | 'PATCH', body: unknown): Promise<T> => {
  const requestFingerprint = `${method}:${path}:${JSON.stringify(body)}`;
  const idempotencyKey = operationKeys.get(requestFingerprint) ?? crypto.randomUUID();
  operationKeys.set(requestFingerprint, idempotencyKey);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(body),
  });
  const result = (await response.json().catch(() => null)) as T | null;
  if (!response.ok) {
    const error = getMutationError(result, response.status);
    throw new ApiError(error.message, response.status, error.status, error.id, error.code);
  }
  operationKeys.delete(requestFingerprint);
  return result as T;
};

/**
 * Performs a read request using the session cookie and the configured API base URL.
 * @param path - API path appended to the configured base URL.
 * @returns The successful JSON response.
 * @throws {ApiError} When the API returns a non-success response.
 */
const request = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  const body = (await response.json().catch(() => null)) as T | { error?: string } | null;
  if (!response.ok) {
    const message =
      body !== null && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Request failed with status ${response.status}`;
    throw new ApiError(getReadableApiError(message), response.status);
  }
  return body as T;
};

/**
 * Loads the public Botbito command catalog from the web API.
 * @returns Command categories matching the deployed bot's `/help` guide.
 */
export const getCommands = async (): Promise<BotCommandCategory[]> => {
  const response = await request<{ categories: BotCommandCategory[] }>('/api/commands');
  return response.categories;
};

/**
 * Loads the Discord user associated with the current session.
 * @returns The authenticated Discord user.
 * @throws {ApiError} When the API request fails, including a 401 for an
 * unauthenticated session.
 */
export const getCurrentUser = () =>
  request<{ user: DiscordUser }>('/api/me').then(({ user }) => user);

/**
 * Loads the guilds that are available to the current user.
 * @returns The guild list returned for the authenticated session.
 * @throws {ApiError} When the API request fails.
 */
export const getGuilds = () =>
  request<{ guilds: BotbitoGuild[] }>('/api/guilds').then(({ guilds }) => guilds);

const dashboardPath = (guildId: string, section: string) =>
  `/api/guilds/${encodeURIComponent(guildId)}/dashboard/${section}`;

/**
 * Loads the guild identity and permission summary card.
 * @param guildId - Discord guild identifier.
 * @returns Guild summary section data.
 */
export const getGuildDashboardSummary = (guildId: string) =>
  request<GuildDashboardSummary>(dashboardPath(guildId, 'summary'));

/**
 * Loads payout totals and member balances.
 * @param guildId - Discord guild identifier.
 * @returns Payout section data.
 */
export const getGuildDashboardPayouts = (guildId: string) =>
  request<GuildDashboardPayouts>(dashboardPath(guildId, 'payouts'));

/**
 * Loads accessible active signup sheets.
 * @param guildId - Discord guild identifier.
 * @returns Signup section data.
 */
export const getGuildDashboardSignups = (guildId: string) =>
  request<GuildDashboardSignups>(dashboardPath(guildId, 'signups'));

/**
 * Loads accessible payout export history.
 * @param guildId - Discord guild identifier.
 * @returns Export section data.
 */
export const getGuildDashboardExports = (guildId: string) =>
  request<GuildDashboardExports>(dashboardPath(guildId, 'exports'));

/**
 * Loads personal and guild payout statistics.
 * @param guildId - Discord guild identifier.
 * @returns Statistics section data.
 */
export const getGuildDashboardStats = (guildId: string) =>
  request<GuildDashboardStats>(dashboardPath(guildId, 'stats'));

/**
 * Loads the public guild settings shown by the dashboard.
 * @param guildId - Discord guild identifier.
 * @returns Settings section data.
 */
export const getGuildDashboardSettings = (guildId: string) =>
  request<GuildDashboardSettings>(dashboardPath(guildId, 'settings'));

/**
 * Loads future runs the authenticated member has signed up for.
 * @param guildId - Discord guild identifier.
 * @returns Personal upcoming run section data.
 */
export const getGuildDashboardUpcomingRuns = (guildId: string) =>
  request<GuildDashboardUpcomingRuns>(dashboardPath(guildId, 'upcoming-runs'));

/**
 * Loads the run-by-run pending payout breakdown for the authenticated member.
 * @param guildId - Discord guild identifier.
 * @returns Pending-share section data.
 */
export const getGuildDashboardPendingShares = (guildId: string) =>
  request<GuildDashboardPendingShares>(dashboardPath(guildId, 'pending-shares'));

/**
 * Loads active future guild runs for which the authenticated member has no signup.
 * @param guildId - Discord guild identifier.
 * @returns Available-run section data.
 */
export const getGuildDashboardAvailableRuns = (
  guildId: string
): Promise<GuildDashboardAvailableRuns> =>
  SHOULD_MOCK_AVAILABLE_RUNS
    ? Promise.resolve(getMockAvailableRuns())
    : request<GuildDashboardAvailableRuns>(dashboardPath(guildId, 'available-runs'));

/**
 * Loads the authenticated member's cooldown counters and reset window.
 * @param guildId - Discord guild identifier.
 * @returns Personal cooldown section data.
 */
export const getGuildDashboardCooldowns = (guildId: string) =>
  request<GuildDashboardCooldowns>(dashboardPath(guildId, 'cooldowns'));

/**
 * Loads confirmed tips sent or received by the authenticated member.
 * @param guildId - Discord guild identifier.
 * @returns Personal tip-history section data.
 */
export const getGuildDashboardTips = (guildId: string) =>
  request<GuildDashboardTips>(dashboardPath(guildId, 'tips'));

/**
 * Submits an action for a signup sheet.
 * @param guildId - Discord guild identifier.
 * @param channelId - Discord signup channel identifier.
 * @param action - Botbito signup action name.
 * @param payload - Action-specific request fields.
 * @param expectedUpdatedAt - Optimistic-concurrency timestamp from the displayed sheet.
 * @returns The completed operation and audit data.
 * @throws {ApiError} When the API rejects the operation, including stale
 * sheet conflicts and `manual-review` outcomes.
 */
export const submitSignupAction = (
  guildId: string,
  channelId: string,
  action: string,
  payload: Record<string, unknown>,
  expectedUpdatedAt: string
) =>
  mutate<OperationResult>(
    `/api/guilds/${encodeURIComponent(guildId)}/signup-sheets/${encodeURIComponent(channelId)}/actions`,
    'POST',
    { action, payload, expectedUpdatedAt }
  );

/**
 * Creates a payout export from a signup sheet.
 * @param guildId - Discord guild identifier.
 * @param signupChannelId - Signup channel to export.
 * @param payload - Export-specific fields, such as the vendor.
 * @returns The completed export operation and audit data.
 * @throws {ApiError} When the API rejects the export.
 */
export const submitSignupExport = (
  guildId: string,
  signupChannelId: string,
  payload: Record<string, unknown>
) =>
  mutate<OperationResult>(`/api/guilds/${encodeURIComponent(guildId)}/exports`, 'POST', {
    action: 'export',
    signupChannelId,
    payload,
  });

/**
 * Submits an action for an existing payout export thread.
 * @param guildId - Discord guild identifier.
 * @param threadId - Discord export thread identifier.
 * @param action - Botbito export action name.
 * @param payload - Action-specific request fields.
 * @returns The completed operation and audit data.
 * @throws {ApiError} When the API rejects the action; operation metadata
 * is retained for outcomes such as manual review.
 */
export const submitExportAction = (
  guildId: string,
  threadId: string,
  action: string,
  payload: Record<string, unknown>
) =>
  mutate<OperationResult>(
    `/api/guilds/${encodeURIComponent(guildId)}/exports/${encodeURIComponent(threadId)}/actions`,
    'POST',
    { action, payload }
  );

/**
 * Applies a settings patch to a guild.
 * @param guildId - Discord guild identifier.
 * @param patch - Raw guild-settings patch accepted and validated by the API.
 * @returns The completed settings operation and audit data.
 * @throws {ApiError} When authorization, validation, or execution fails.
 */
export const updateGuildSettings = (guildId: string, patch: Record<string, unknown>) =>
  mutate<OperationResult>(`/api/guilds/${encodeURIComponent(guildId)}/settings`, 'PATCH', {
    patch,
  });

/**
 * Releases a member's payout and posts the result to a Discord channel.
 * @param guildId - Discord guild identifier.
 * @param userId - Recipient's Discord user identifier.
 * @param channelId - Discord channel in which to post the release.
 * @param amount - Numeric zeny amount or `"all"` for the full available amount.
 * @returns The completed payout operation and audit data.
 * @throws {ApiError} When the configured payout operation fails.
 */
export const submitPayoutRelease = (
  guildId: string,
  userId: string,
  channelId: string,
  amount: number | 'all'
) =>
  mutate<OperationResult>(`/api/guilds/${encodeURIComponent(guildId)}/payouts/releases`, 'POST', {
    userId,
    channelId,
    amount,
  });

/** Botbito endpoint that initiates the Discord OAuth login flow. */
export const loginUrl = `${API_BASE_URL}/auth/discord`;

/** Botbito endpoint that terminates the current authenticated session. */
export const logoutUrl = `${API_BASE_URL}/auth/logout`;

export { ApiError };
