import type { GuildDashboardPayouts } from '../../types/api';
import { formatZeny } from './dashboard-display';

const payoutLabels = [
  {
    label: 'Claimable',
    emoji: '💰',
    key: 'shareReady',
    className: 'col-span-2 border-yellow-400/30 bg-yellow-400/30 text-yellow-100',
  },
  {
    label: 'Pending',
    emoji: '⏳',
    key: 'pending',
    className: 'border-violet-400/30 bg-violet-400/30 text-violet-100',
  },
  {
    label: 'Distributed',
    emoji: '✅',
    key: 'distributed',
    className: 'border-green-400/30 bg-green-400/30 text-green-100',
  },
] as const;

/**
 * Displays the authenticated member's payout balances and claim contact.
 * @param props - Payout section response.
 * @param props.data - Loaded payout section.
 * @returns Payout summary cards and optional claim reminder.
 */
export const PayoutSummary = ({ data }: { data: GuildDashboardPayouts }) => {
  const personal = data.payout.personal;
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {payoutLabels.map(({ label, emoji, key, className }) => (
          <div key={key} className={`rounded-md border p-3 ${className}`}>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-75">
              {key === 'shareReady' &&
              data.payout.claimableEmojiUrl !== null &&
              data.payout.claimableEmojiUrl !== undefined &&
              data.payout.claimableEmojiUrl !== '' ? (
                <img
                  src={data.payout.claimableEmojiUrl}
                  alt=""
                  className="h-3.5 w-3.5 object-contain"
                />
              ) : (
                emoji
              )}
              <span>{label}</span>
            </p>
            <p className="mt-2 text-xl font-black sm:text-2xl">
              {formatZeny(personal?.[key] ?? 0)}
            </p>
          </div>
        ))}
      </div>
      {data.payout.claimContact !== null && data.payout.claimContact !== undefined ? (
        <p className="mt-3 text-xs text-slate-400">
          {'Please ping '}
          <a
            href={`https://discord.com/users/${encodeURIComponent(data.payout.claimContact.id)}`}
            target="_blank"
            rel="noreferrer"
            className="text-sky-300 underline decoration-sky-400/60 underline-offset-2 hover:text-sky-200"
          >
            @{data.payout.claimContact.tag}
          </a>
          {' if you want to claim.'}
        </p>
      ) : null}
    </>
  );
};
