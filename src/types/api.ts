/** Discord identity returned by the Botbito session endpoint. */
export interface DiscordUser {
  /** Discord snowflake identifier. */
  id: string;
  username: string;
  /** Display name selected for the authenticated user. */
  displayName: string;
  /** Absolute avatar URL, or `null` when the API supplies no avatar. */
  avatarUrl: string | null;
}

/** One command exposed by the Botbito Discord command guide. */
export interface BotCommand {
  name: string;
  description: string;
  audience: 'Member' | 'Run Organizer' | 'Admin';
  summary?: string;
  emoji: string;
  parameters?: Array<{
    name: string;
    description: string;
    required?: boolean;
  }>;
}

/** Commands grouped in the order used by the bot's `/help` response. */
export interface BotCommandCategory {
  name: string;
  commands: BotCommand[];
}

/** Guild visible to the authenticated user in the Botbito dashboard. */
export interface BotbitoGuild {
  /** Discord guild snowflake identifier. */
  id: string;
  name: string;
  /** Guild icon URL, or `null` when none is available. */
  iconUrl: string | null;
  /** Whether payout features are enabled for this guild. */
  isPayoutEnabled: boolean;
  /** Whether signup-sheet features are enabled for this guild. */
  isSignupEnabled: boolean;
  /** Discord permissions granted to the authenticated user in this guild. */
  permissions: {
    administrator: boolean;
    manageGuild: boolean;
  };
}

/** Payout totals for one guild member. */
export interface PayoutMember {
  displayName: string;
  /** Discord user or member tag shown by the payout source. */
  discordTag: string;
  /** Zeny awaiting claim. */
  pending: number;
  /** Zeny currently available to distribute. */
  shareReady: number;
  /** Zeny already distributed. */
  distributed: number;
}

/** One slot on a Discord signup sheet. */
export interface SignupSlot {
  /** One-based slot number. */
  number: number;
  role: string;
  /** Signup owner's display name, or `null` for an empty slot. */
  signupDisplayName: string | null;
  /** Signup owner's Discord user ID, when supplied by the web API. */
  signupUserId?: string | null;
  /** Character-specific note, or `null` when none is set. */
  charNote: string | null;
  /** Whether the signup is marked tentative ("TBC"). */
  isTbc: boolean;
}

/** Current data for an active signup channel. */
export interface SignupSheetSummary {
  /** Discord signup channel identifier. */
  channelId: string;
  title: string;
  organizerName: string;
  /** Scheduled run timestamp supplied by the API, or `null` when unset. */
  timestamp: number | null;
  partySizes: number[];
  slots: SignupSlot[];
  reserves: Array<{
    displayName: string;
    charNote: string | null;
    isTbc: boolean;
  }>;
  /** Sheet notes, or `null` when no notes are configured. */
  notes: string | null;
  /** Opaque version token used as the expected value for concurrent updates. */
  updatedAt: string;
}

/** Payout export metadata shown in dashboard history. */
export interface ExportSummary {
  id: string;
  /** Discord thread identifier, or `null` if no thread is associated. */
  threadId: string | null;
  organizerName: string | null;
  signupChannelId: string | null;
  participantCount: number;
  status: string;
  finalizationStatus: string | null;
}

/** Aggregate run and payout statistic for a member or guild. */
export interface StatEntry {
  name: string;
  emoji?: string;
  /** Zeny amount associated with the statistic. */
  amount: number;
  joinedRuns: number;
  totalRuns: number;
}

/** Date representation accepted by dashboard section responses. */
export type DashboardDate = number | string | null;

/** Schedule shown in either the personal or guild dashboard run lists. */
export interface DashboardRun {
  id: string;
  channelId: string;
  channelName?: string | null;
  title: string;
  organizerName: string | null;
  /** Unix milliseconds or an ISO-8601 timestamp supplied by the web API. */
  timestamp: DashboardDate;
  instanceType?: string | null;
  emoji?: string;
  signupCount?: number;
  slotCount?: number;
  reserveCount?: number;
  notes?: string | null;
  role?: string | null;
  characterName?: string | null;
  isTbc?: boolean;
}

/** One run that is pending payout for the authenticated guild member. */
export interface PendingShare {
  id: string;
  runTitle: string;
  amount: number;
  channelId?: string | null;
  threadId?: string | null;
  timestamp?: DashboardDate;
  vendor?: string;
  instanceEmojis?: string[];
}

/** One instance's cooldown state for the authenticated guild member. */
export interface DashboardCooldown {
  name: string;
  emoji?: string;
  attempts: number;
  maximumAttempts: number;
  availableAt: DashboardDate;
}

/** Confirmed tip involving the authenticated guild member. */
export interface DashboardTip {
  id: string;
  from: {
    id: string;
    displayName: string;
    discordTag: string;
  };
  to: {
    id: string;
    displayName: string;
    discordTag: string;
  };
  amount: number;
  timestamp: DashboardDate;
}

export type GuildDashboardSummary = Pick<GuildDashboard, 'guild'>;
export type GuildDashboardPayouts = Pick<GuildDashboard, 'payout'>;
export type GuildDashboardSignups = Pick<GuildDashboard, 'signups'>;
export type GuildDashboardExports = Pick<GuildDashboard, 'exports'>;
export type GuildDashboardStats = Pick<GuildDashboard, 'stats'>;
export type GuildDashboardSettings = Pick<GuildDashboard, 'settings'>;
export type GuildDashboardUpcomingRuns = {
  upcomingRuns: DashboardRun[];
};
export type GuildDashboardPendingShares = {
  pendingShares: PendingShare[];
  /** Missing from older bot responses means the personal data is available. */
  personalAvailable?: boolean;
};
export type GuildDashboardAvailableRuns = {
  availableRuns: DashboardRun[];
};
export type GuildDashboardCooldowns = {
  cooldowns: {
    rangeStart: DashboardDate;
    rangeEnd: DashboardDate;
    instances: DashboardCooldown[];
    disclaimer?: string | null;
  };
};
export type GuildDashboardTips = {
  tips: DashboardTip[];
};

/** Complete data snapshot consumed by the guild dashboard. */
export interface GuildDashboard {
  guild: BotbitoGuild;
  payout: {
    currency: 'z';
    claimableEmojiUrl?: string | null;
    claimContact?: {
      id: string;
      tag: string;
    } | null;
    /** Current user's payout row, or `null` when identity/data is unavailable. */
    personal: PayoutMember | null;
    members: PayoutMember[];
    totalPending: number;
    totalShareReady: number;
    totalDistributed: number;
  };
  signups: SignupSheetSummary[];
  exports: ExportSummary[];
  stats: {
    personal: StatEntry[] | null;
    guild: StatEntry[];
  };
  settings: {
    /** Configured payout forum channel, or `null` when unconfigured. */
    payoutChannelId: string | null;
    cooldownInstanceTypes: Array<{ name: string }>;
    multiplierInstanceTypes: string[];
    scheduleChannelIds: string[];
  };
}

/** Audited result returned by Botbito mutation endpoints. */
export interface OperationResult {
  /** Idempotency/trace identifier for the operation. */
  operationId: string;
  status: 'succeeded' | 'failed' | 'manual-review';
  /** Operation-specific data or error details. */
  result: {
    error?: string;
    message?: string;
    code?: string;
    [key: string]: unknown;
  };
  /** Durable audit metadata recorded for the operation. */
  audit: {
    actor: {
      userId: string;
      username: string;
      displayName: string;
      avatarUrl: string | null;
      owner: boolean;
      permissions: string;
    };
    guildId: string;
    type: string;
    action?: string;
    completedAt: string;
  };
}
