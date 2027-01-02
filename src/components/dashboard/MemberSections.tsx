import { useState } from 'react';

import type {
  DashboardTip,
  GuildDashboardCooldowns,
  GuildDashboardStats,
  GuildDashboardTips,
} from '../../types/api';
import {
  dayFormatter,
  formatZeny,
  fullDateFormatter,
  getRelativeTime,
  parseDashboardDate,
  pluralize,
} from './dashboard-display';

const TIP_PAGE_SIZE = 15;

const formatSignedZeny = (amount: number) =>
  `${amount >= 0 ? '+' : '-'}${formatZeny(Math.abs(amount))}`;

const getAmountClassName = (amount: number) => {
  if (amount > 0) return 'text-emerald-300';
  if (amount < 0) return 'text-red-300';
  return 'text-slate-300';
};

type PersonalStatsSort =
  'alphabetical-ascending' | 'alphabetical-descending' | 'amount-ascending' | 'amount-descending';

const TipTableRow = ({ tip, currentUserId }: { tip: DashboardTip; currentUserId: string }) => {
  const date = parseDashboardDate(tip.timestamp);
  const isSent = tip.from.id === currentUserId;
  const signedAmount = isSent ? -Math.abs(tip.amount) : Math.abs(tip.amount);
  return (
    <tr className="text-slate-300">
      <td className="max-w-64 truncate px-2 py-2">
        <span className="text-slate-400">@{tip.from.displayName}</span>
        {' → '}
        <span>@{tip.to.displayName}</span>
      </td>
      <td
        className={`whitespace-nowrap px-2 py-2 text-right font-semibold ${
          signedAmount >= 0 ? 'text-emerald-300' : 'text-red-300'
        }`}
      >
        {formatSignedZeny(signedAmount)}
      </td>
      <td
        className="whitespace-nowrap px-2 py-2 text-right text-slate-500"
        title={date !== null ? fullDateFormatter.format(date) : 'Unknown date'}
      >
        {date !== null ? getRelativeTime(date) : 'Unknown'}
      </td>
    </tr>
  );
};

/**
 * Renders the authenticated member's sortable personal statistics.
 * @param root0 - Component properties.
 * @param root0.data - Personal and guild statistics response.
 * @returns Personal statistic rows or an empty state.
 */
export const PersonalStats = ({ data }: { data: GuildDashboardStats }) => {
  const [sort, setSort] = useState<PersonalStatsSort>('alphabetical-ascending');
  if (data.stats.personal === null) {
    return <p className="py-5 text-center text-sm text-slate-400">Personal stats unavailable.</p>;
  }
  const sortedStats = [...data.stats.personal].sort((left, right) => {
    const comparison = sort.startsWith('alphabetical')
      ? left.name.localeCompare(right.name)
      : left.amount - right.amount || left.name.localeCompare(right.name);
    return sort.endsWith('descending') ? -comparison : comparison;
  });

  return data.stats.personal.length > 0 ? (
    <div>
      <label
        className="mb-3 flex items-center justify-end gap-2 text-xs text-slate-400"
        htmlFor="personal-stats-sort"
      >
        <span>Sort by</span>
        <select
          id="personal-stats-sort"
          aria-label="Sort your stats"
          value={sort}
          className="rounded-md border border-slate-600 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
          onChange={(event) => setSort(event.target.value as PersonalStatsSort)}
        >
          <option value="alphabetical-ascending">Alphabetical: A–Z</option>
          <option value="alphabetical-descending">Alphabetical: Z–A</option>
          <option value="amount-ascending">Amount earned: Low–High</option>
          <option value="amount-descending">Amount earned: High–Low</option>
        </select>
      </label>
      <ul className="space-y-3">
        {sortedStats.map((stat) => (
          <li
            key={stat.name}
            className="flex items-center justify-between gap-4 rounded-md border border-white/10 p-2.5"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-100">
                {stat.emoji !== undefined && stat.emoji !== '' ? `${stat.emoji} ` : ''}
                {stat.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stat.joinedRuns}/{stat.totalRuns} runs
              </p>
            </div>
            <span className={`shrink-0 text-sm font-bold ${getAmountClassName(stat.amount)}`}>
              {formatZeny(stat.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  ) : (
    <p className="py-5 text-center text-sm text-slate-400">No personal stats are available yet.</p>
  );
};

/**
 * Renders the authenticated member's alphabetically sorted weekly cooldown counters.
 * @param root0 - Component properties.
 * @param root0.data - Cooldown response.
 * @returns Cooldown cards and disclaimer.
 */
export const Cooldowns = ({ data }: { data: GuildDashboardCooldowns }) => (
  <div>
    {data.cooldowns.instances.length > 0 ? (
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[...data.cooldowns.instances]
          .sort((left, right) => left.name.localeCompare(right.name))
          .map((cooldown) => (
            <li key={cooldown.name} className="rounded-md border border-white/10 p-3">
              <p className="font-semibold text-white">
                {cooldown.emoji !== undefined && cooldown.emoji !== '' ? `${cooldown.emoji} ` : ''}
                {cooldown.name}
              </p>
              <p
                className={`mt-2 text-sm font-bold ${
                  cooldown.maximumAttempts > 0 && cooldown.attempts >= cooldown.maximumAttempts
                    ? 'line-through text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {cooldown.maximumAttempts === 0
                  ? `${cooldown.attempts} ${pluralize(cooldown.attempts, 'run')}`
                  : `${cooldown.attempts} of ${cooldown.maximumAttempts} ${pluralize(
                      cooldown.maximumAttempts,
                      'attempt'
                    )}`}
              </p>
            </li>
          ))}
      </ul>
    ) : (
      <p className="py-5 text-center text-sm text-slate-400">No cooldowns are being tracked.</p>
    )}
    {data.cooldowns.disclaimer !== null &&
    data.cooldowns.disclaimer !== undefined &&
    data.cooldowns.disclaimer !== '' ? (
      <p className="mt-5 border-t border-white/5 pt-4 text-xs leading-5 text-slate-500">
        {data.cooldowns.disclaimer}
      </p>
    ) : null}
  </div>
);

/**
 * Renders the `/tip show` table with 15-row client pagination.
 * @param root0 - Component properties.
 * @param root0.data - Confirmed tip history response.
 * @param root0.currentUserId - Authenticated Discord user identifier.
 * @returns Tip table, pagination controls, or an empty state.
 */
export const TipHistory = ({
  data,
  currentUserId,
}: {
  data: GuildDashboardTips;
  currentUserId: string;
}) => {
  const [page, setPage] = useState(0);
  if (data.tips.length === 0) {
    return <p className="py-5 text-center text-sm text-slate-400">No tips in the last 30 days.</p>;
  }
  const tips = [...data.tips].sort(
    (left, right) =>
      (parseDashboardDate(right.timestamp)?.getTime() ?? 0) -
      (parseDashboardDate(left.timestamp)?.getTime() ?? 0)
  );
  const totalPages = Math.max(1, Math.ceil(tips.length / TIP_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const displayedTips = tips.slice(currentPage * TIP_PAGE_SIZE, (currentPage + 1) * TIP_PAGE_SIZE);
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-slate-500">
              <th className="px-2 py-2 font-semibold">From → To</th>
              <th className="px-2 py-2 text-right font-semibold">Amount</th>
              <th className="px-2 py-2 text-right font-semibold">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {displayedTips.map((tip) => (
              <TipTableRow key={tip.id} tip={tip} currentUserId={currentUserId} />
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 ? (
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Page {currentPage + 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-md border border-slate-700 px-2 py-1 text-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage === 0}
              onClick={() => setPage(Math.max(0, currentPage - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="rounded-md border border-slate-700 px-2 py-1 text-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage === totalPages - 1}
              onClick={() => setPage(Math.min(totalPages - 1, currentPage + 1))}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

/**
 * Builds the cooldown card heading, including its current schedule range.
 * @param data - Loaded cooldown section, or `null` while unavailable.
 * @returns Cooldown heading with an optional date range.
 */
export const getCooldownTitle = (data: GuildDashboardCooldowns | null) => {
  const start = parseDashboardDate(data?.cooldowns.rangeStart);
  const end = parseDashboardDate(data?.cooldowns.rangeEnd);
  if (start === null || end === null) return <span>⏲️ Your cooldowns</span>;
  return (
    <span>
      {'⏲️ Your cooldowns'}
      <span className="ml-2 font-normal text-slate-500">
        {' · '}
        {dayFormatter.format(start)} – {dayFormatter.format(end)}
      </span>
    </span>
  );
};
