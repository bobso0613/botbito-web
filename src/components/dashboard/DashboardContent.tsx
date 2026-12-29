import { type ReactElement, useState } from 'react';

import type { DashboardSectionState } from '../../hooks/useDashboardSection';
import {
  type DashboardRowAnchor,
  useInitialDashboardRowHeight,
} from '../../hooks/useInitialDashboardRowHeight';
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

const personalSectionOptions = [
  { id: 1, value: 'dashboard-payout', label: 'Payout', feature: 'payout' },
  { id: 2, value: 'dashboard-upcoming-runs', label: 'Upcoming Runs', feature: 'signup' },
  { id: 3, value: 'dashboard-stats', label: 'Your Stats', feature: 'payout' },
  { id: 4, value: 'dashboard-vending', label: 'Currently Vending', feature: 'payout' },
  { id: 5, value: 'dashboard-open-runs', label: 'Open Runs', feature: 'signup' },
  { id: 6, value: 'dashboard-tips', label: 'Tips Given/Received', feature: 'payout' },
  { id: 7, value: 'dashboard-cooldowns', label: 'Your Cooldowns', feature: 'signup' },
] as const;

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
    id="dashboard-payout"
    title="💸Payout"
    refreshLabel="payout"
    skeletonVariant="payout"
    fillHeight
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

const DashboardRow = ({
  left,
  right,
  requestsSettled,
  anchorSide,
  measurementKey,
}: {
  left: ReactElement | null;
  right: ReactElement | null;
  requestsSettled: boolean;
  anchorSide?: DashboardRowAnchor;
  measurementKey: string;
}) => {
  const { leftRef, rightRef } = useInitialDashboardRowHeight(
    requestsSettled && left !== null && right !== null,
    anchorSide,
    measurementKey
  );
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-x-8">
      {left === null ? null : (
        <div ref={leftRef} className="grid min-h-0 min-w-0 overflow-hidden">
          {left}
        </div>
      )}
      {right === null ? null : (
        <div ref={rightRef} className="grid min-h-0 min-w-0 overflow-hidden">
          {right}
        </div>
      )}
    </div>
  );
};

const PayoutDashboardRow = ({
  guild,
  userId,
  payouts,
  upcomingRuns,
  tips,
}: PersonalDashboardProps) => {
  const left = guild.isPayoutEnabled ? (
    <PayoutDashboardResource state={payouts} tips={tips} currentUserId={userId ?? ''} />
  ) : null;
  const right = guild.isSignupEnabled ? (
    <DashboardResource
      id="dashboard-upcoming-runs"
      title="📅 Your upcoming runs"
      refreshLabel="upcoming runs"
      skeletonVariant="list"
      state={upcomingRuns}
      fillHeight
      className="h-full"
    >
      {(data) => <UpcomingRuns guildId={guild.id} data={data} />}
    </DashboardResource>
  ) : null;

  return (
    <DashboardRow
      requestsSettled={!payouts.loading && !tips.loading && !upcomingRuns.loading}
      anchorSide="left"
      measurementKey={guild.id}
      left={left}
      right={right}
    />
  );
};

const RunsDashboardRow = ({
  guild,
  pendingShares,
  availableRuns,
  stats,
}: PersonalDashboardProps) => (
  <DashboardRow
    requestsSettled={!stats.loading && !pendingShares.loading && !availableRuns.loading}
    anchorSide="left"
    measurementKey={guild.id}
    left={
      guild.isPayoutEnabled ? (
        <div className="grid h-full min-h-0 gap-4 overflow-y-auto lg:grid-rows-[auto_minmax(0,1fr)]">
          <DashboardResource
            id="dashboard-stats"
            title="📊 Your stats"
            refreshLabel="personal stats"
            skeletonVariant="stats"
            fillHeight
            state={stats}
          >
            {(data) => <PersonalStats data={data} />}
          </DashboardResource>
          <DashboardResource
            id="dashboard-vending"
            title="🛒 Currently Vending"
            refreshLabel="currently vending"
            skeletonVariant="list"
            state={pendingShares}
            fillHeight
          >
            {(data) => <PendingShares guildId={guild.id} data={data} />}
          </DashboardResource>
        </div>
      ) : null
    }
    right={
      guild.isSignupEnabled ? (
        <DashboardResource
          id="dashboard-open-runs"
          title={`📋 ${guild.name}'s open runs`}
          refreshLabel="open runs"
          skeletonVariant="list"
          state={availableRuns}
          fillHeight
          className="h-full"
        >
          {(data) => <AvailableRuns guildId={guild.id} data={data} />}
        </DashboardResource>
      ) : null
    }
  />
);

const CooldownDashboardRow = ({ guild, userId, cooldowns, tips }: PersonalDashboardProps) => (
  <DashboardRow
    requestsSettled={!tips.loading && !cooldowns.loading}
    anchorSide="right"
    measurementKey={guild.id}
    left={
      guild.isPayoutEnabled ? (
        <DashboardResource
          id="dashboard-tips"
          title="🫙 Tips Given/Received"
          refreshLabel="tips given and received"
          skeletonVariant="stats"
          fillHeight
          state={tips}
        >
          {(data) => <TipHistory data={data} currentUserId={userId ?? ''} />}
        </DashboardResource>
      ) : null
    }
    right={
      guild.isSignupEnabled ? (
        <DashboardResource
          id="dashboard-cooldowns"
          title={getCooldownTitle(cooldowns.data)}
          refreshLabel="cooldowns"
          skeletonVariant="cooldowns"
          state={cooldowns}
          fillHeight
          className="h-full"
        >
          {(data) => <Cooldowns data={data} />}
        </DashboardResource>
      ) : null
    }
  />
);

const PersonalDashboard = (props: PersonalDashboardProps) => (
  <div className="grid w-full gap-4">
    <PayoutDashboardRow {...props} />
    <RunsDashboardRow {...props} />
    <CooldownDashboardRow {...props} />
  </div>
);

const DashboardSectionSelector = ({
  guild,
  onSelect,
}: {
  guild: BotbitoGuild;
  onSelect: (sectionId: string) => void;
}) => {
  const options = personalSectionOptions.filter(
    (option) =>
      (option.feature === 'payout' && guild.isPayoutEnabled) ||
      (option.feature === 'signup' && guild.isSignupEnabled)
  );
  if (options.length === 0) return null;

  return (
    <select
      aria-label="Go to section"
      value=""
      className="mb-1 max-w-48 rounded-md border border-slate-600 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 sm:text-sm"
      onChange={(event) => onSelect(event.target.value)}
    >
      <option value="" disabled>
        Go to section
      </option>
      {options.map((option) => (
        <option key={option.id} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

/**
 * Renders the member dashboard with independently loaded command-equivalent sections.
 * @param props - Guild context and per-section request states.
 * @returns Responsive member and placeholder guild dashboards.
 */
export const DashboardContent = (props: DashboardContentProps) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'guild'>('personal');
  const { guild, userDisplayName, userId, ...personalProps } = props;
  const scrollToSection = (sectionId: string) => {
    const section = document.getElementById(sectionId);
    if (section === null) return;
    window.history.replaceState(null, '', `#${sectionId}`);
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

      <div className="mb-3 flex items-end justify-between gap-3 border-b border-slate-700 px-3">
        <div role="tablist" aria-label="Dashboard view">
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
          <DashboardSectionSelector
            guild={guild}
            onSelect={scrollToSection}
          />
        ) : null}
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
