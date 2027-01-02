import type {
  DashboardRun,
  GuildDashboardAvailableRuns,
  GuildDashboardPendingShares,
  GuildDashboardUpcomingRuns,
} from '../../types/api';
import {
  getDiscordChannelDeepLink,
  getDiscordChannelUrl,
  openDiscordLink,
} from '../../utils/discord-links';
import {
  dayBadgeFormatter,
  dayFormatter,
  formatZeny,
  getPendingShareTitle,
  getRelativeTime,
  getRunRoleLabel,
  monthBadgeFormatter,
  parseDashboardDate,
  timeFormatter,
  weekdayBadgeFormatter,
} from './dashboard-display';

interface RunItemProps {
  guildId: string;
  run: DashboardRun;
  actionLabel: 'Join' | 'View';
}

const STARTING_SOON_THRESHOLD_MS = 2 * 60 * 60_000;
const scrollingListClassName = 'min-h-0 flex-1 space-y-3 overflow-y-auto pr-1';

const getRunItemClassName = (isStartingSoon: boolean) =>
  isStartingSoon ? 'border-yellow-400/40 bg-yellow-400/15' : 'border-white/10 bg-white/10';

const getRunTimeClassName = (isStartingSoon: boolean) =>
  isStartingSoon ? 'text-yellow-200' : 'text-slate-300';

const getRelativeTimeClassName = (isStartingSoon: boolean) =>
  isStartingSoon ? 'text-yellow-300' : 'text-slate-500';

const RunItem = ({ guildId, run, actionLabel }: RunItemProps) => {
  const date = parseDashboardDate(run.timestamp);
  const roleLabel = getRunRoleLabel(run);
  const channelUrl = getDiscordChannelUrl(guildId, run.channelId);
  const channelDeepLink = getDiscordChannelDeepLink(guildId, run.channelId);
  const startDifference = date === null ? null : date.getTime() - Date.now();
  const isStartingSoon =
    startDifference !== null && startDifference > 0 && startDifference < STARTING_SOON_THRESHOLD_MS;
  return (
    <li className={`rounded-md border p-3 ${getRunItemClassName(isStartingSoon)}`}>
      <div className="flex items-stretch gap-3">
        {date !== null ? (
          <div className="grid h-16 w-16 shrink-0 place-items-center self-start rounded-md border border-indigo-400/20 bg-indigo-400/10 py-1">
            <span className="text-[0.65rem] font-bold uppercase tracking-wider text-indigo-300">
              {monthBadgeFormatter.format(date)}
            </span>
            <span className="text-lg font-black leading-5 text-white">
              {dayBadgeFormatter.format(date)}
            </span>
            <span className="text-[0.65rem] font-bold uppercase tracking-wider text-indigo-400/80">
              {weekdayBadgeFormatter.format(date)}
            </span>
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-white">
            {run.emoji !== undefined && run.emoji !== '' ? `${run.emoji} ` : ''}
            {run.title}
            {isStartingSoon ? (
              <span className="ml-1 text-xs font-normal text-yellow-300"> (starting soon)</span>
            ) : null}
          </p>
          {date !== null ? (
            <p className={`mt-2 text-sm ${getRunTimeClassName(isStartingSoon)}`}>
              {timeFormatter.format(date)}
              <span className={`ml-1 ${getRelativeTimeClassName(isStartingSoon)}`}>
                {` (${getRelativeTime(date)})`}
              </span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Schedule to be announced</p>
          )}
          {roleLabel !== '' ? <p className="mt-1 text-xs text-slate-400">{roleLabel}</p> : null}
          {run.channelName !== null && run.channelName !== undefined && run.channelName !== '' ? (
            <p className="mt-2 truncate text-xs text-slate-500">#{run.channelName}</p>
          ) : null}
          {run.organizerName !== null && run.organizerName !== '' ? (
            <p className="mt-1 text-[0.7rem] text-slate-500">Organized by {run.organizerName}</p>
          ) : null}
        </div>
        {run.channelId !== '' ? (
          <a
            className="shrink-0 self-start rounded-md border border-indigo-400/30 bg-indigo-400/10 px-3 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-400/20"
            href={channelUrl}
            data-discord-app-url={channelDeepLink}
            onClick={(event) => openDiscordLink(event, channelDeepLink)}
            aria-label={`Open ${run.title} in Discord`}
          >
            {actionLabel}
          </a>
        ) : null}
      </div>
    </li>
  );
};

/**
 * Renders schedules the authenticated member has joined.
 * @param root0 - Component properties.
 * @param root0.guildId - Selected Discord guild identifier.
 * @param root0.data - Personal upcoming runs response.
 * @returns Upcoming run cards or an empty state.
 */
export const UpcomingRuns = ({
  guildId,
  data,
}: {
  guildId: string;
  data: GuildDashboardUpcomingRuns;
}) => {
  const runs = [...data.upcomingRuns].sort(
    (left, right) =>
      (parseDashboardDate(left.timestamp)?.getTime() ?? Number.MAX_SAFE_INTEGER) -
      (parseDashboardDate(right.timestamp)?.getTime() ?? Number.MAX_SAFE_INTEGER)
  );
  return runs.length > 0 ? (
    <ul className={scrollingListClassName}>
      {runs.map((run) => (
        <RunItem key={run.id} guildId={guildId} run={run} actionLabel="View" />
      ))}
    </ul>
  ) : (
    <p className="py-5 text-center text-sm text-slate-400">You have no upcoming runs.</p>
  );
};

/**
 * Renders active future runs the authenticated member has not joined.
 * @param root0 - Component properties.
 * @param root0.guildId - Selected Discord guild identifier.
 * @param root0.data - Available guild runs response.
 * @returns Available run cards or an empty state.
 */
export const AvailableRuns = ({
  guildId,
  data,
}: {
  guildId: string;
  data: GuildDashboardAvailableRuns;
}) => {
  const runs = [...data.availableRuns]
    .filter((run) => {
      const date = parseDashboardDate(run.timestamp);
      return date !== null && date.getTime() >= Date.now();
    })
    .sort(
      (left, right) =>
        (parseDashboardDate(left.timestamp)?.getTime() ?? 0) -
        (parseDashboardDate(right.timestamp)?.getTime() ?? 0)
    );
  return runs.length > 0 ? (
    <ul className={scrollingListClassName}>
      {runs.map((run) => (
        <RunItem key={run.id} guildId={guildId} run={run} actionLabel="Join" />
      ))}
    </ul>
  ) : (
    <p className="py-5 text-center text-sm text-slate-400">
      No active runs are waiting for your signup.
    </p>
  );
};

/**
 * Renders linked pending payout shares and their spreadsheet metadata.
 * @param root0 - Component properties.
 * @param root0.guildId - Selected Discord guild identifier.
 * @param root0.data - Pending payout-share response.
 * @returns Pending share rows or an empty state.
 */
export const PendingShares = ({
  guildId,
  data,
}: {
  guildId: string;
  data: GuildDashboardPendingShares;
}) => {
  if (data.personalAvailable === false) {
    return <p className="py-5 text-center text-sm text-slate-400">Pending shares unavailable.</p>;
  }
  return data.pendingShares.length > 0 ? (
    <ul className={scrollingListClassName}>
      {data.pendingShares.map((share) => {
        const date = parseDashboardDate(share.timestamp);
        const title = getPendingShareTitle(share);
        const threadId = share.threadId;
        const threadLinks =
          threadId !== null && threadId !== undefined && threadId !== ''
            ? {
                appUrl: getDiscordChannelDeepLink(guildId, threadId),
                webUrl: getDiscordChannelUrl(guildId, threadId),
              }
            : null;
        return (
          <li
            key={share.id}
            className="flex items-center justify-between gap-4 rounded-md border border-white/10 bg-white/10 p-3"
          >
            <div className="min-w-0">
              {threadLinks !== null ? (
                <a
                  className="truncate font-medium text-sky-300 underline decoration-sky-400/60 underline-offset-2 hover:text-sky-200"
                  href={threadLinks.webUrl}
                  data-discord-app-url={threadLinks.appUrl}
                  onClick={(event) => openDiscordLink(event, threadLinks.appUrl)}
                >
                  {title}
                </a>
              ) : (
                <p className="truncate font-medium text-slate-200">{title}</p>
              )}
              {date !== null ? (
                <p className="mt-1 text-xs text-slate-500">{dayFormatter.format(date)}</p>
              ) : null}
              {share.vendor !== undefined && share.vendor !== '' ? (
                <p className="mt-1 text-xs text-slate-400">Vendor: {share.vendor}</p>
              ) : null}
            </div>
            <span className="shrink-0 text-sm font-bold text-violet-200">
              {formatZeny(share.amount)}
            </span>
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="py-5 text-center text-sm text-slate-400">No pending shares right now.</p>
  );
};
