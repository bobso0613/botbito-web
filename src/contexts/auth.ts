import { createContext } from 'react';

import type { BotbitoGuild, DiscordUser } from '../types/api';

/** Lifecycle state of the current Botbito API session. */
export type AuthStatus = 'loading' | 'anonymous' | 'authenticated' | 'error';

/** Session data and refresh action exposed to authenticated application views. */
export interface AuthContextValue {
  /** Current session-loading or authentication state. */
  status: AuthStatus;
  /** Authenticated Discord user, or `null` while loading, anonymous, or failed. */
  user: DiscordUser | null;
  /** Guilds available to the current session; empty outside authenticated state. */
  guilds: BotbitoGuild[];
  /** Last non-authentication API error, or `null` when no error is present. */
  error: string | null;
  /** Reloads the user and guild list; resolves after state has been updated. */
  reload: () => Promise<void>;
}

/** Internal React context; consumers must be rendered beneath `AuthProvider`. */
export const AuthContext = createContext<AuthContextValue | null>(null);
