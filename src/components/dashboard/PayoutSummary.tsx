import type { GuildDashboardPayouts, GuildDashboardTips } from '../../types/api';
import {
  getDiscordUserDeepLink,
  getDiscordUserUrl,
  openDiscordLink,
} from '../../utils/discord-links';
import { formatZeny } from './dashboard-display';

const getTipBalance = (tips: GuildDashboardTips | null, currentUserId: string) =>
  tips?.tips.reduce((total, tip) => {
    const amount = Math.abs(tip.amount);
    if (tip.to.id === currentUserId) return total + amount;
    if (tip.from.id === currentUserId) return total - amount;
    return total;
  }, 0) ?? null;

const PayoutContact = ({
  contact,
}: {
  contact: GuildDashboardPayouts['payout']['claimContact'];
}) => {
  if (contact === null || contact === undefined) return null;
  const appUrl = getDiscordUserDeepLink(contact.id);
  const webUrl = getDiscordUserUrl(contact.id);
  return (
    <p className="mt-3 text-xs text-slate-400">
      {'Please ping '}
      <a
        href={webUrl}
        data-discord-app-url={appUrl}
        onClick={(event) => openDiscordLink(event, appUrl)}
        className="text-sky-300 underline decoration-sky-400/60 underline-offset-2 hover:text-sky-200"
      >
        @{contact.tag}
      </a>
      {' if you want to claim.'}
    </p>
  );
};

/**
 * Displays the authenticated member's payout balances and claim contact.
 * @param props - Payout section response.
 * @param props.data - Loaded payout section.
 * @param props.tips - Loaded tip history, or `null` while unavailable.
 * @param props.currentUserId - Authenticated Discord user identifier.
 * @returns Payout summary cards and optional claim reminder.
 */
export const PayoutSummary = ({
  data,
  tips,
  currentUserId,
}: {
  data: GuildDashboardPayouts;
  tips: GuildDashboardTips | null;
  currentUserId: string;
}) => {
  const personal = data.payout.personal;
  const personalAmount = (amount: number | undefined) =>
    personal === null ? 'Unavailable' : formatZeny(amount ?? 0);
  const balances = [
    {
      label: 'Claimable',
      emoji: '💰',
      key: 'shareReady',
      amount: personalAmount(personal?.shareReady),
      className: 'border-yellow-400/30 bg-yellow-400/30 text-yellow-100',
    },
    {
      label: 'Pending',
      emoji: '⏳',
      key: 'pending',
      amount: personalAmount(personal?.pending),
      className: 'border-violet-400/30 bg-violet-400/30 text-violet-100',
    },
    {
      label: 'Distributed',
      emoji: '✅',
      key: 'distributed',
      amount: personalAmount(personal?.distributed),
      className: 'border-green-400/30 bg-green-400/30 text-green-100',
    },
    {
      label: 'Tips (30d)',
      emoji: '🫙',
      key: 'tips',
      amount: tips === null ? '—' : formatZeny(getTipBalance(tips, currentUserId) ?? 0),
      className: 'border-sky-400/30 bg-sky-400/30 text-sky-100',
    },
  ] as const;
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {balances.map(({ label, emoji, key, amount, className }) => (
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
            <p className="mt-2 text-xl font-black sm:text-2xl">{amount}</p>
          </div>
        ))}
      </div>
      <PayoutContact contact={data.payout.claimContact} />
    </>
  );
};
