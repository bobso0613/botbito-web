import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';

import { DashboardContent } from '../components/dashboard/DashboardContent';
import { GuildSelectionList } from '../components/GuildSelector';
import { useAuth } from '../hooks/useAuth';
import { useDashboardSection } from '../hooks/useDashboardSection';
import {
  getGuildDashboardAvailableRuns,
  getGuildDashboardCooldowns,
  getGuildDashboardPayouts,
  getGuildDashboardPendingShares,
  getGuildDashboardStats,
  getGuildDashboardTips,
  getGuildDashboardUpcomingRuns,
} from '../services/api';

export interface DashboardPageProps {
  /** Renders the guild-selection prompt regardless of the route parameter. */
  requiresGuildSelection?: boolean;
}

const getGuildAvailabilityMessage = (count: number): string => {
  if (count === 0) return 'No applicable Botbito servers were found.';
  const suffix = count === 1 ? '' : 's';
  return `${count} applicable server${suffix} available.`;
};

/**
 * Displays Botbito data for the guild selected by the route.
 *
 * Each visible dashboard section starts its own request after the authenticated
 * guild list confirms that the route is available. A slow section therefore
 * does not block the other cards or the account greeting.
 * @param props - Route-view options.
 * @param props.requiresGuildSelection - Forces the guild-selection state when `true`.
 * @returns Guild selection, loading, error, or populated dashboard content.
 */
export const DashboardPage = ({ requiresGuildSelection = false }: DashboardPageProps) => {
  const { guildId } = useParams();
  const { guilds, reload, user } = useAuth();
  const selectedGuild = useMemo(
    () => guilds.find((guild) => guild.id === guildId),
    [guilds, guildId]
  );
  const payoutGuildId = selectedGuild?.isPayoutEnabled === true ? guildId : undefined;
  const signupGuildId = selectedGuild?.isSignupEnabled === true ? guildId : undefined;
  const payouts = useDashboardSection(payoutGuildId, getGuildDashboardPayouts);
  const upcomingRuns = useDashboardSection(signupGuildId, getGuildDashboardUpcomingRuns);
  const pendingShares = useDashboardSection(payoutGuildId, getGuildDashboardPendingShares);
  const availableRuns = useDashboardSection(signupGuildId, getGuildDashboardAvailableRuns);
  const stats = useDashboardSection(payoutGuildId, getGuildDashboardStats);
  const cooldowns = useDashboardSection(signupGuildId, getGuildDashboardCooldowns);
  const tips = useDashboardSection(payoutGuildId, getGuildDashboardTips);
  const hasUnauthorizedSection = [
    payouts,
    upcomingRuns,
    pendingShares,
    availableRuns,
    stats,
    cooldowns,
    tips,
  ].some((section) => section.errorStatus === 401);

  useEffect(() => {
    if (hasUnauthorizedSection) void reload();
  }, [hasUnauthorizedSection, reload]);

  if (requiresGuildSelection || guildId === undefined || guildId === '') {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
        <h1 className="text-2xl font-bold text-white">Choose a Discord server</h1>
        <p className="mt-3 text-slate-400">
          Only servers where Botbito is installed and you are a member appear in the selector.
        </p>
        <p className="mt-6 text-sm text-slate-500">{getGuildAvailabilityMessage(guilds.length)}</p>
        <GuildSelectionList guilds={guilds} />
      </section>
    );
  }

  if (!selectedGuild) {
    return (
      <section className="rounded-xl border border-amber-900 bg-amber-950/40 p-5 text-amber-200">
        This server is not available for your Discord account.
      </section>
    );
  }

  return (
    <DashboardContent
      guild={selectedGuild}
      userDisplayName={user?.displayName}
      userId={user?.id}
      payouts={payouts}
      upcomingRuns={upcomingRuns}
      pendingShares={pendingShares}
      availableRuns={availableRuns}
      stats={stats}
      cooldowns={cooldowns}
      tips={tips}
    />
  );
};
