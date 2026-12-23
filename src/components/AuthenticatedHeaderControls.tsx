import type { BotbitoGuild, DiscordUser } from '../types/api';
import { GuildSelector } from './GuildSelector';
import { UserMenu } from './UserMenu';

export interface AuthenticatedHeaderControlsProps {
  guilds: BotbitoGuild[];
  user: DiscordUser | null;
}

/**
 * Composes authenticated guild and account controls for the shared header.
 * @param props - Authenticated user and available guilds.
 * @param props.guilds - Guilds available to the authenticated user.
 * @param props.user - Current Discord user, or `null` when unavailable.
 * @returns Guild selector and account menu.
 */
export const AuthenticatedHeaderControls = ({ guilds, user }: AuthenticatedHeaderControlsProps) => (
  <>
    <GuildSelector guilds={guilds} />
    <UserMenu user={user} />
  </>
);
