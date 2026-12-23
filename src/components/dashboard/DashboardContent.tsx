import type { DashboardSectionState } from '../../hooks/useDashboardSection';
import type {
  BotbitoGuild,
  GuildDashboardExports,
  GuildDashboardPayouts,
  GuildDashboardSettings,
  GuildDashboardSignups,
  GuildDashboardStats,
  GuildDashboardSummary,
} from '../../types/api';

export interface DashboardContentProps {
  guild: BotbitoGuild;
  userDisplayName?: string;
  userId?: string;
  summary: DashboardSectionState<GuildDashboardSummary>;
  payouts: DashboardSectionState<GuildDashboardPayouts>;
  signups: DashboardSectionState<GuildDashboardSignups>;
  exports: DashboardSectionState<GuildDashboardExports>;
  stats: DashboardSectionState<GuildDashboardStats>;
  settings: DashboardSectionState<GuildDashboardSettings>;
  onUnauthorized: () => void;
}

/**
 * Placeholder for the upcoming dashboard redesign.
 *
 * The prop contract is intentionally retained so the existing API-backed
 * section loaders continue to compile and remain available during the overhaul.
 * @param props - Existing dashboard data and guild context.
 * @param props.guild - Selected guild.
 * @returns Coming-soon dashboard placeholder.
 */
export const DashboardContent = ({ guild }: DashboardContentProps) => (
  <section className="mx-auto flex min-h-72 max-w-2xl flex-col items-center justify-center p-8 text-center">
    <p className="text-sm font-semibold text-indigo-300">Guild dashboard</p>
    <h1 className="mt-1 text-3xl font-bold text-slate-100">{guild.name}</h1>
    <div className="mt-6 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1.5 text-sm font-medium text-indigo-200">
      Coming soon
    </div>
    <p className="mt-4 max-w-md text-slate-400">
      A redesigned Botbito dashboard is being prepared.
    </p>
  </section>
);
