import { useState } from 'react';

import type { DashboardSectionState } from '../../hooks/useDashboardSection';
import type {
  BotbitoGuild,
  GuildDashboardAvailableRuns,
  GuildDashboardCooldowns,
  GuildDashboardPayouts,
  GuildDashboardPendingShares,
  GuildDashboardStats,
  GuildDashboardTips,
  GuildDashboardUpcomingRuns,
} from '../../types/api';
import { DashboardResource } from './DashboardResource';
import { Cooldowns, getCooldownTitle, PersonalStats, TipHistory } from './MemberSections';
import { PayoutSummary } from './PayoutSummary';
import { AvailableRuns, PendingShares, UpcomingRuns } from './RunSections';

export interface DashboardContentProps {
  guild: BotbitoGuild;
  userDisplayName?: string;
  userId?: string;
  payouts: DashboardSectionState<GuildDashboardPayouts>;
  upcomingRuns: DashboardSectionState<GuildDashboardUpcomingRuns>;
  pendingShares: DashboardSectionState<GuildDashboardPendingShares>;
  availableRuns: DashboardSectionState<GuildDashboardAvailableRuns>;
  stats: DashboardSectionState<GuildDashboardStats>;
  cooldowns: DashboardSectionState<GuildDashboardCooldowns>;
  tips: DashboardSectionState<GuildDashboardTips>;
}

type PersonalDashboardProps = Omit<DashboardContentProps, 'userDisplayName'>;

const PayoutDashboardResource = ({
  state,
  tips,
  currentUserId,
}: {
  state: DashboardSectionState<GuildDashboardPayouts>;
  tips: DashboardSectionState<GuildDashboardTips>;
  currentUserId: string;
}) => (
  <DashboardResource
    title="💸Payout"
    refreshLabel="payout"
    skeletonVariant="payout"
    state={{
      ...state,
      reload: () => {
        state.reload();
        tips.reload();
      },
    }}
  >
    {(data) => <PayoutSummary data={data} tips={tips.data} currentUserId={currentUserId} />}
  </DashboardResource>
);

const PersonalDashboard = ({
  guild,
  userId,
  payouts,
  upcomingRuns,
  pendingShares,
  availableRuns,
  stats,
  cooldowns,
  tips,
}: PersonalDashboardProps) => (
  <div className="grid w-full items-start gap-x-8 gap-y-4 lg:grid-cols-2">
    {guild.isPayoutEnabled ? (
      <PayoutDashboardResource state={payouts} tips={tips} currentUserId={userId ?? ''} />
    ) : null}
    {guild.isSignupEnabled ? (
      <DashboardResource
        title="📅 Your upcoming runs"
        refreshLabel="upcoming runs"
        skeletonVariant="list"
        state={upcomingRuns}
      >
        {(data) => <UpcomingRuns guildId={guild.id} data={data} />}
      </DashboardResource>
    ) : null}
    {guild.isPayoutEnabled ? (
      <div className="min-w-0 space-y-4">
        <DashboardResource
          title="📊 Your stats"
          refreshLabel="personal stats"
          skeletonVariant="stats"
          state={stats}
        >
          {(data) => <PersonalStats data={data} />}
        </DashboardResource>
        <DashboardResource
          title="🛒 Currently Vending"
          refreshLabel="currently vending"
          skeletonVariant="list"
          state={pendingShares}
        >
          {(data) => <PendingShares guildId={guild.id} data={data} />}
        </DashboardResource>
      </div>
    ) : null}
    {guild.isSignupEnabled ? (
      <DashboardResource
        title={`📋 ${guild.name}'s open runs`}
        refreshLabel="open runs"
        skeletonVariant="list"
        state={availableRuns}
      >
        {(data) => <AvailableRuns guildId={guild.id} data={data} />}
      </DashboardResource>
    ) : null}
    {guild.isPayoutEnabled ? (
      <DashboardResource
        title="🫙 Tips Given/Received"
        refreshLabel="tips given and received"
        skeletonVariant="stats"
        state={tips}
      >
        {(data) => <TipHistory data={data} currentUserId={userId ?? ''} />}
      </DashboardResource>
    ) : null}
    {guild.isSignupEnabled ? (
      <DashboardResource
        title={getCooldownTitle(cooldowns.data)}
        refreshLabel="cooldowns"
        skeletonVariant="cooldowns"
        state={cooldowns}
      >
        {(data) => <Cooldowns data={data} />}
      </DashboardResource>
    ) : null}
  </div>
);

/**
 * Renders the member dashboard with independently loaded command-equivalent sections.
 * @param props - Guild context and per-section request states.
 * @returns Responsive member and placeholder guild dashboards.
 */
export const DashboardContent = (props: DashboardContentProps) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'guild'>('personal');
  const { guild, userDisplayName, userId, ...personalProps } = props;

  return (
    <div className="w-full">
      <section className="px-5 py-4 sm:px-7 sm:py-5">
        <p className="text-sm font-semibold text-indigo-300">{guild.name}</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Hi, {userDisplayName ?? 'adventurer'}! {userId === '122921412129325060' ? '😘😍' : '🙂'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
          Your runs, shares, stats, and cooldowns at a glance.
        </p>
      </section>

      <div
        className="mb-3 border-b border-slate-700 px-3"
        role="tablist"
        aria-label="Dashboard view"
      >
        {(['personal', 'guild'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`${tab}-dashboard-tab`}
            aria-controls={`${tab}-dashboard-panel`}
            aria-selected={activeTab === tab}
            className={`mr-6 border-b-2 px-1 py-2 text-sm font-semibold capitalize transition-colors ${
              activeTab === tab
                ? 'border-blue-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'personal' ? 'Personal' : 'Guild'}
          </button>
        ))}
      </div>

      {activeTab === 'personal' ? (
        <div id="personal-dashboard-panel" role="tabpanel" aria-labelledby="personal-dashboard-tab">
          <PersonalDashboard guild={guild} userId={userId} {...personalProps} />
        </div>
      ) : (
        <section
          id="guild-dashboard-panel"
          role="tabpanel"
          aria-labelledby="guild-dashboard-tab"
          className="py-20 text-center"
        >
          <p className="text-lg font-semibold text-slate-300">Guild dashboard</p>
          <p className="mt-2 text-sm text-slate-500">Coming soon.</p>
        </section>
      )}
    </div>
  );
};
