import type { BotbitoGuild, DiscordUser, GuildDashboard, OperationResult } from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const operationKeys = new Map<string, string>();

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

  /**
   * Creates an API error carrying HTTP and Botbito operation details.
   * @param message - Most useful message returned by the API.
   * @param status - HTTP response status.
   * @param operationStatus - Botbito operation outcome, when supplied.
   * @param operationId - Botbito operation identifier, when supplied.
   */
  constructor(
    message: string,
    status: number,
    operationStatus?: OperationResult['status'],
    operationId?: string
  ) {
    super(message);
    this.status = status;
    this.operationStatus = operationStatus;
    this.operationId = operationId;
  }
}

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
    const operation =
      result !== null && typeof result === 'object'
        ? (result as unknown as Partial<OperationResult>)
        : null;
    const message =
      Boolean(operation?.result) && typeof operation?.result === 'object'
        ? operation.result.message
        : undefined;
    throw new ApiError(
      message ??
        (typeof result === 'object' &&
        result !== null &&
        'error' in result &&
        typeof result.error === 'string'
          ? result.error
          : `Request failed with status ${response.status}`),
      response.status,
      operation?.status,
      operation?.operationId
    );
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
    throw new ApiError(message, response.status);
  }
  return body as T;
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

/**
 * Loads the complete dashboard snapshot for a guild.
 * @param guildId - Discord guild identifier; it is URL-encoded before use.
 * @returns The guild's payout, signup, export, statistics, and settings data.
 * @throws {ApiError} When access is denied or the request otherwise fails.
 */
export const getGuildDashboard = (guildId: string) =>
  request<GuildDashboard>(`/api/guilds/${encodeURIComponent(guildId)}/dashboard`);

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
