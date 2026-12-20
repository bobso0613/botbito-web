import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import ErrorDetails from '../components/ErrorDetails';
import { ExportManager } from '../components/ExportManager';
import { PayoutReleaseManager } from '../components/PayoutReleaseManager';
import PlaceholderDetails from '../components/PlaceholderDetails';
import { SettingsManager } from '../components/SettingsManager';
import { SignupManager } from '../components/SignupManager';
import SkeletonLoader from '../components/SkeletonLoader';
import Table from '../components/Table';
import { useAuth } from '../hooks/useAuth';
import { getGuildDashboard } from '../services/api';
import type { GuildDashboard } from '../types/api';

export interface DashboardPageProps {
  /** Renders the guild-selection prompt regardless of the route parameter. */
  requiresGuildSelection?: boolean;
}

/**
 * Formats a numeric payout amount as locale-separated zeny.
 * @param amount - Numeric zeny amount.
 * @returns The formatted amount with a trailing `z`.
 */
const formatZeny = (amount: number) => `${new Intl.NumberFormat('en-US').format(amount)}z`;

const Section = ({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section id={id} className="scroll-mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
    <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
    {children}
  </section>
);

const LoadingState = () => <SkeletonLoader rows={4} columns={4} />;

const getGuildAvailabilityMessage = (count: number): string => {
  if (count === 0) return 'No applicable Botbito servers were found.';
  const suffix = count === 1 ? '' : 's';
  return `${count} applicable server${suffix} available.`;
};

const getCooldownTypesMessage = (data: GuildDashboard): string => {
  const message = data.settings.cooldownInstanceTypes.map((instance) => instance.name).join(', ');
  return message === '' ? 'Defaults' : message;
};

const DashboardHeader = ({
  data,
  userDisplayName,
}: {
  data: GuildDashboard;
  userDisplayName?: string;
}) => (
  <>
    <div>
      <p className="text-sm text-indigo-300">Guild dashboard</p>
      <h1 className="mt-1 text-3xl font-bold text-white">{data.guild.name}</h1>
      <p className="mt-2 text-slate-400">
        Welcome, {userDisplayName}. Dashboard data follows Discord membership and the existing
        Botbito permissions.
      </p>
    </div>
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        ['Pending', data.payout.totalPending],
        ['Claimable', data.payout.totalShareReady],
        ['Distributed', data.payout.totalDistributed],
      ].map(([label, amount]) => (
        <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold text-white">{formatZeny(Number(amount))}</p>
        </div>
      ))}
    </div>
  </>
);

const PayoutSection = ({ data }: { data: GuildDashboard }) => (
  <Section id="payouts" title="Payout summary">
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
    {data.guild.isPayoutEnabled ? <PayoutReleaseManager guildId={data.guild.id} /> : null}
  </Section>
);

const SignupSection = ({
  data,
  reloadDashboard,
}: {
  data: GuildDashboard;
  reloadDashboard: () => void;
}) => (
  <Section id="signups" title="Active signups">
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
              {signup.slots.filter((slot) => slot.signupDisplayName !== '').length}/
              {signup.slots.length} main slots · {signup.reserves.length} reserves
            </p>
            {signup.notes !== '' && (
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-400">{signup.notes}</p>
            )}
            <SignupManager guildId={data.guild.id} signup={signup} onChanged={reloadDashboard} />
          </article>
        ))}
      </div>
    ) : (
      <PlaceholderDetails message="No active signup sheets." />
    )}
  </Section>
);

const StatisticsSections = ({ data }: { data: GuildDashboard }) => (
  <div className="grid gap-6 lg:grid-cols-2">
    <Section title="Personal stats">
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
    </Section>
    <Section title="Guild stats">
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
    </Section>
  </div>
);

const ExportHistorySection = ({
  data,
  reloadDashboard,
}: {
  data: GuildDashboard;
  reloadDashboard: () => void;
}) => (
  <Section id="exports" title="Export history">
    {data.exports.length > 0 ? (
      <ul className="space-y-3">
        {data.exports.map((run) => (
          <li key={run.id} className="rounded-xl border border-slate-800 p-3 text-sm">
            <p className="font-medium text-white">{run.organizerName ?? 'Unknown organizer'}</p>
            <p className="mt-1 text-slate-400">
              {run.participantCount} participants · {run.status}
              {run.finalizationStatus === '' ? '' : ` · ${run.finalizationStatus}`}
            </p>
            <ExportManager guildId={data.guild.id} run={run} onChanged={reloadDashboard} />
          </li>
        ))}
      </ul>
    ) : (
      <PlaceholderDetails message="No exported runs." />
    )}
  </Section>
);

const SettingsSection = ({
  data,
  reloadDashboard,
}: {
  data: GuildDashboard;
  reloadDashboard: () => void;
}) => (
  <Section id="settings" title="Guild settings">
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
    <SettingsManager data={data} onChanged={reloadDashboard} />
  </Section>
);

const DashboardContent = ({
  data,
  userDisplayName,
  reloadDashboard,
}: {
  data: GuildDashboard;
  userDisplayName?: string;
  reloadDashboard: () => void;
}) => (
  <div className="space-y-6">
    <DashboardHeader data={data} userDisplayName={userDisplayName} />
    <PayoutSection data={data} />
    <SignupSection data={data} reloadDashboard={reloadDashboard} />
    <StatisticsSections data={data} />
    <div className="grid gap-6 lg:grid-cols-2">
      <ExportHistorySection data={data} reloadDashboard={reloadDashboard} />
      <SettingsSection data={data} reloadDashboard={reloadDashboard} />
    </div>
  </div>
);

/**
 * Displays Botbito data for the guild selected by the route.
 *
 * Data is loaded with a cookie-authenticated API request and refreshed after
 * successful mutations. Errors are associated with the guild identifier so a
 * failure from a previously selected guild is not shown for the current route.
 * The page does not render settings or mutation controls until the authenticated
 * guild list confirms that the requested server is available.
 * @param props - Route-view options.
 * @param props.requiresGuildSelection - Forces the guild-selection state when `true`.
 * @returns Guild selection, loading, error, or populated dashboard content.
 */
export const DashboardPage = ({ requiresGuildSelection = false }: DashboardPageProps) => {
  const { guildId } = useParams();
  const { guilds, user } = useAuth();
  const [data, setData] = useState<GuildDashboard | null>(null);
  const [requestError, setRequestError] = useState<{
    guildId: string;
    message: string;
  } | null>(null);
  const selectedGuild = useMemo(
    () => guilds.find((guild) => guild.id === guildId),
    [guilds, guildId]
  );

  const reloadDashboard = useCallback(() => {
    if (guildId === undefined || guildId === '') return;
    void getGuildDashboard(guildId)
      .then(setData)
      .catch((requestError: unknown) =>
        setRequestError({
          guildId,
          message:
            requestError instanceof Error ? requestError.message : 'Could not load this guild.',
        })
      );
  }, [guildId]);

  useEffect(() => {
    if (guildId === undefined || guildId === '') return;
    reloadDashboard();
  }, [guildId, reloadDashboard]);

  if (requiresGuildSelection || guildId === undefined || guildId === '') {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
        <h1 className="text-2xl font-bold text-white">Choose a Discord server</h1>
        <p className="mt-3 text-slate-400">
          Only servers where Botbito is installed and you are a member appear in the selector.
        </p>
        <p className="mt-6 text-sm text-slate-500">{getGuildAvailabilityMessage(guilds.length)}</p>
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

  const error = requestError?.guildId === guildId ? requestError.message : null;
  if (error !== null) {
    return <ErrorDetails message={error} retryOnClick={reloadDashboard} />;
  }

  if (data?.guild.id !== guildId) return <LoadingState />;

  return (
    <DashboardContent
      data={data}
      userDisplayName={user?.displayName}
      reloadDashboard={reloadDashboard}
    />
  );
};
