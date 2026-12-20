import { useContext } from 'react';

import { AuthContext } from '../contexts/auth';

/**
 * Returns the current Botbito session context.
 * @returns The latest authentication state, user, guilds, and reload action.
 * @throws {Error} When called outside `AuthProvider`.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
