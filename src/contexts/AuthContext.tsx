import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { type ApiError, getCurrentUser, getGuilds } from '../services/api';
import type { BotbitoGuild, DiscordUser } from '../types/api';
import { AuthContext, type AuthStatus } from './auth';

/**
 * Loads and maintains the Discord user and available guilds for the app.
 *
 * The provider performs its initial load once after mounting. A 401 response is
 * represented as an anonymous session; other failures clear session data and
 * expose an error through the context. Reloads are not serialized, so concurrent
 * calls may allow the most recently completed request to replace earlier state.
 * @param children - Provider properties.
 * @param children.children - Application subtree that receives the auth context.
 * @returns The context provider containing session state and a reload action.
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<DiscordUser | null>(null);
  const [guilds, setGuilds] = useState<BotbitoGuild[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [currentUser, applicableGuilds] = await Promise.all([getCurrentUser(), getGuilds()]);
      setUser(currentUser);
      setGuilds(applicableGuilds);
      setStatus('authenticated');
    } catch (error) {
      setUser(null);
      setGuilds([]);
      if ((error as ApiError).status === 401) {
        setStatus('anonymous');
      } else {
        setError(error instanceof Error ? error.message : 'Could not contact the Botbito API.');
        setStatus('error');
      }
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(reload);
  }, [reload]);

  const value = useMemo(
    () => ({ status, user, guilds, error, reload }),
    [status, user, guilds, error, reload]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
