import type { ReactElement, ReactNode } from 'react';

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
import ErrorDetails from '../ErrorDetails';
import PlaceholderDetails from '../PlaceholderDetails';
import SkeletonLoader from '../SkeletonLoader';
import Table from '../Table';
import { ExportManager } from './ExportManager';
import { PayoutReleaseManager } from './PayoutReleaseManager';
import { SettingsManager } from './SettingsManager';
import { SignupManager } from './SignupManager';

const formatZeny = (amount: number) => `${new Intl.NumberFormat('en-US').format(amount)}z`;

interface DashboardCardProps {
  id?: string;
  title: string;
  children: ReactNode;
}

const DashboardCard = ({ id, title, children }: DashboardCardProps) => (
  <section id={id} className="scroll-mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
    <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
    {children}
  </section>
);

interface DashboardResourceProps<T> {
  id?: string;
  title: string;
  state: DashboardSectionState<T>;
  children: (data: T) => ReactElement;
}

const DashboardResource = <T,>({
  id,
  title,
  state,
  children,
}: DashboardResourceProps<T>): ReactElement => {
  if (state.data === null) {
    return state.error !== null ? (
      <DashboardCard id={id} title={title}>
        <ErrorDetails message={state.error} retryOnClick={state.reload} />
      </DashboardCard>
    ) : (
      <DashboardCard id={id} title={title}>
        <SkeletonLoader rows={4} columns={4} />
      </DashboardCard>
    );
  }
  return (
    <div className="space-y-2">
      {children(state.data)}
      {state.error !== null && (
        <div
          className="flex items-center justify-between gap-4 rounded-lg border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-200"
          role="alert"
        >
          <span>Refresh failed: {state.error}</span>
          <button className="font-medium underline" type="button" onClick={state.reload}>
            Retry
          </button>
        </div>
      )}
      {state.loading && (
        <output className="block text-sm text-slate-400">Refreshing {title.toLowerCase()}…</output>
      )}
    </div>
  );
};

const DashboardHeader = ({
  guild,
  userDisplayName,
}: {
  guild: BotbitoGuild;
  userDisplayName?: string;
}) => (
  <div>
    <p className="text-sm text-indigo-300">Guild dashboard</p>
    <h1 className="mt-1 text-3xl font-bold text-white">{guild.name}</h1>
    <p className="mt-2 text-slate-400">
      Welcome, {userDisplayName}. Dashboard data follows Discord membership and the existing Botbito
      permissions.
    </p>
  </div>
);

const PayoutSection = ({
  guild,
  data,
  reload,
  onUnauthorized,
}: {
  guild: BotbitoGuild;
  data: GuildDashboardPayouts;
  reload: () => void;
  onUnauthorized: () => void;
}) => (
  <DashboardCard id="payouts" title="Payout summary">
    <div className="mb-5 grid gap-4 sm:grid-cols-3">
      {[
        ['Pending', data.payout.totalPending],
        ['Claimable', data.payout.totalShareReady],
        ['Distributed', data.payout.totalDistributed],
      ].map(([label, amount]) => (
        <div key={label} className="border-l-2 border-indigo-400 pl-3">
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-1 text-xl font-semibold text-white">{formatZeny(Number(amount))}</p>
        </div>
      ))}
    </div>
    {data.payout.members.length > 0 ? (
      <Table
        headers={['Member', 'Pending', 'Claimable', 'Distributed']}
        rows={data.payout.members.map((member) => [
          member.displayName,
          formatZeny(member.pending),
          <span key={member.discordTag} className="text-emerald-300">
            {formatZeny(member.shareReady)}
          </span>,
          formatZeny(member.distributed),
        ])}
        sortableColumns={[0, 1, 2, 3]}
        compact
      />
    ) : (
      <PlaceholderDetails message="No payout rows are currently visible." />
    )}
    {guild.isPayoutEnabled ? (
      <PayoutReleaseManager guildId={guild.id} onChanged={reload} onUnauthorized={onUnauthorized} />
    ) : null}
  </DashboardCard>
);

const SignupSection = ({
  guildId,
  data,
  reload,
  onUnauthorized,
  currentUserId,
}: {
  guildId: string;
  data: GuildDashboardSignups;
  reload: () => void;
  onUnauthorized: () => void;
  currentUserId?: string;
}) => (
  <DashboardCard id="signups" title="Active signups">
    {data.signups.length > 0 ? (
      <div className="grid gap-4 lg:grid-cols-2">
        {data.signups.map((signup) => (
          <article
            key={signup.channelId}
            className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
          >
            <h3 className="font-semibold text-white">{signup.title}</h3>
            <p className="mt-1 text-sm text-slate-400">Organizer: {signup.organizerName}</p>
            <p className="mt-3 text-sm text-slate-300">
              {signup.slots.filter((slot) => slot.signupDisplayName !== null).length}/
              {signup.slots.length} main slots · {signup.reserves.length} reserves
            </p>
            {signup.notes !== null && signup.notes !== '' && (
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-400">{signup.notes}</p>
            )}
            <SignupManager
              guildId={guildId}
              signup={signup}
              onChanged={reload}
              onUnauthorized={onUnauthorized}
              currentUserId={currentUserId}
            />
          </article>
        ))}
      </div>
    ) : (
      <PlaceholderDetails message="No active signup sheets." />
    )}
  </DashboardCard>
);

const StatisticsSections = ({ data }: { data: GuildDashboardStats }) => (
  <div className="grid gap-6 lg:grid-cols-2">
    <DashboardCard title="Personal stats">
      {data.stats.personal.length > 0 ? (
        <ul className="space-y-3">
          {data.stats.personal.map((stat) => (
            <li key={stat.name} className="flex items-center justify-between">
              <span>
                {stat.emoji === '' ? '' : `${stat.emoji} `}
                {stat.name}
              </span>
              <span className="text-right text-sm text-slate-400">
                {formatZeny(stat.amount)}
                <br />
                {stat.joinedRuns}/{stat.totalRuns} runs
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-500">No personal statistics yet.</p>
      )}
    </DashboardCard>
    <DashboardCard title="Guild stats">
      {data.stats.guild.length > 0 ? (
        <ul className="space-y-3">
          {data.stats.guild.map((stat) => (
            <li key={stat.name} className="flex items-center justify-between">
              <span>
                {stat.emoji === '' ? '' : `${stat.emoji} `}
                {stat.name}
              </span>
              <span className="text-right text-sm text-slate-400">
                {formatZeny(stat.amount)}
                <br />
                {stat.totalRuns} runs
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-500">No guild statistics yet.</p>
      )}
    </DashboardCard>
  </div>
);

const ExportHistorySection = ({
  guildId,
  data,
  reload,
  onUnauthorized,
}: {
  guildId: string;
  data: GuildDashboardExports;
  reload: () => void;
  onUnauthorized: () => void;
}) => (
  <DashboardCard id="exports" title="Export history">
    {data.exports.length > 0 ? (
      <ul className="space-y-3">
        {data.exports.map((run) => (
          <li key={run.id} className="rounded-xl border border-slate-800 p-3 text-sm">
            <p className="font-medium text-white">{run.organizerName ?? 'Unknown organizer'}</p>
            <p className="mt-1 text-slate-400">
              {run.participantCount} participants · {run.status}
              {run.finalizationStatus === null || run.finalizationStatus === ''
                ? ''
                : ` · ${run.finalizationStatus}`}
            </p>
            <ExportManager
              guildId={guildId}
              run={run}
              onChanged={reload}
              onUnauthorized={onUnauthorized}
            />
          </li>
        ))}
      </ul>
    ) : (
      <PlaceholderDetails message="No exported runs." />
    )}
  </DashboardCard>
);

const getCooldownTypesMessage = (data: GuildDashboardSettings): string => {
  const message = data.settings.cooldownInstanceTypes.map((instance) => instance.name).join(', ');
  return message === '' ? 'Defaults' : message;
};

const SettingsSection = ({
  guild,
  data,
  reload,
  onUnauthorized,
}: {
  guild: BotbitoGuild;
  data: GuildDashboardSettings;
  reload: () => void;
  onUnauthorized: () => void;
}) => (
  <DashboardCard id="settings" title="Guild settings">
    <dl className="space-y-3 text-sm">
      <div>
        <dt className="text-slate-500">Payout channel</dt>
        <dd className="text-slate-200">{data.settings.payoutChannelId ?? 'Not configured'}</dd>
      </div>
      <div>
        <dt className="text-slate-500">Tracked schedule channels</dt>
        <dd className="text-slate-200">
          {data.settings.scheduleChannelIds.length > 0
            ? data.settings.scheduleChannelIds.length
            : 'None'}
        </dd>
      </div>
      <div>
        <dt className="text-slate-500">Cooldown instance types</dt>
        <dd className="text-slate-200">{getCooldownTypesMessage(data)}</dd>
      </div>
    </dl>
    <SettingsManager guild={guild} data={data} onChanged={reload} onUnauthorized={onUnauthorized} />
  </DashboardCard>
);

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
 * Renders dashboard cards from independently loaded section request states.
 * @param props - Dashboard section states and authenticated guild context.
 * @param props.guild - Selected authenticated guild used for permissions and mutations.
 * @param props.userDisplayName - Authenticated user's display name.
 * @param props.userId - Authenticated user's Discord identifier.
 * @param props.summary - Guild summary request state.
 * @param props.payouts - Payout request state.
 * @param props.signups - Signup request state.
 * @param props.exports - Export request state.
 * @param props.stats - Statistics request state.
 * @param props.settings - Settings request state.
 * @param props.onUnauthorized - Reloads authentication after an expired-session mutation.
 * @returns Independently loading and retryable dashboard cards.
 */
export const DashboardContent = ({
  guild,
  userDisplayName,
  userId,
  summary,
  payouts,
  signups,
  exports,
  stats,
  settings,
  onUnauthorized,
}: DashboardContentProps) => {
  const refreshSignupsAndExports = () => {
    signups.reload();
    exports.reload();
  };
  const refreshExportsPayoutsAndStats = () => {
    exports.reload();
    payouts.reload();
    stats.reload();
  };
  const refreshPayoutsAndStats = () => {
    payouts.reload();
    stats.reload();
  };

  return (
    <div className="space-y-6">
      <DashboardResource title="Guild summary" state={summary}>
        {(data) => <DashboardHeader guild={data.guild} userDisplayName={userDisplayName} />}
      </DashboardResource>
      <DashboardResource id="payouts" title="Payout summary" state={payouts}>
        {(data) => (
          <PayoutSection
            guild={guild}
            data={data}
            reload={refreshPayoutsAndStats}
            onUnauthorized={onUnauthorized}
          />
        )}
      </DashboardResource>
      <DashboardResource id="signups" title="Active signups" state={signups}>
        {(data) => (
          <SignupSection
            guildId={guild.id}
            data={data}
            reload={refreshSignupsAndExports}
            onUnauthorized={onUnauthorized}
            currentUserId={userId}
          />
        )}
      </DashboardResource>
      <DashboardResource title="Statistics" state={stats}>
        {(data) => <StatisticsSections data={data} />}
      </DashboardResource>
      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardResource id="exports" title="Export history" state={exports}>
          {(data) => (
            <ExportHistorySection
              guildId={guild.id}
              data={data}
              reload={refreshExportsPayoutsAndStats}
              onUnauthorized={onUnauthorized}
            />
          )}
        </DashboardResource>
        <DashboardResource id="settings" title="Guild settings" state={settings}>
          {(data) => (
            <SettingsSection
              guild={guild}
              data={data}
              reload={settings.reload}
              onUnauthorized={onUnauthorized}
            />
          )}
        </DashboardResource>
      </div>
    </div>
  );
};
