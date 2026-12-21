import { type SyntheticEvent, useState } from 'react';

import { ApiError, submitPayoutRelease } from '../../services/api';
import { ActionMessage } from '../ActionMessage';

/**
 * Submits a payout release to the configured Botbito payout workflow.
 *
 * The form sends either the literal `"all"` or a comma-stripped numeric amount.
 * While the request is active, the submit control is disabled and duplicate UI
 * submissions are prevented. API errors are displayed in the component.
 * @param props - Discord guild identifier and dashboard refresh callback.
 * @param props.guildId - Discord guild identifier used for the release.
 * @param props.onChanged - Refresh callback invoked after a successful release.
 * @param props.onUnauthorized - Reloads authentication after a 401 mutation response.
 * @returns A disclosure containing the payout release form and operation state.
 */
export const PayoutReleaseManager = ({
  guildId,
  onChanged,
  onUnauthorized,
}: {
  guildId: string;
  onChanged: () => void;
  onUnauthorized?: () => void;
}) => {
  const [userId, setUserId] = useState('');
  const [channelId, setChannelId] = useState('');
  const [amount, setAmount] = useState('all');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    const numericAmount =
      amount.toLowerCase() === 'all' ? 'all' : Number(amount.replaceAll(',', ''));
    try {
      const result = await submitPayoutRelease(guildId, userId, channelId, numericAmount);
      setMessage(`Payout release posted to Discord (${result.operationId}).`);
      onChanged();
    } catch (operationError) {
      if (operationError instanceof ApiError && operationError.status === 401) {
        onUnauthorized?.();
      }
      setError(
        operationError instanceof Error ? operationError.message : 'The payout release failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="mt-5 border-t border-slate-800 pt-4">
      <summary className="cursor-pointer text-sm font-medium text-amber-300">
        Release shares (configured payout contact)
      </summary>
      <form className="mt-3 grid gap-2 sm:grid-cols-3" onSubmit={submit}>
        <input
          aria-label="Recipient Discord user ID"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          placeholder="Recipient user ID"
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
          required
        />
        <input
          aria-label="Discord output channel ID"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          placeholder="Output channel ID"
          value={channelId}
          onChange={(event) => setChannelId(event.target.value)}
          required
        />
        <input
          aria-label="Release amount"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          placeholder="all or zeny amount"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />
        <button
          type="submit"
          className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-3"
          disabled={busy}
        >
          Release and post result to Discord
        </button>
      </form>
      <ActionMessage message={message} />
      <ActionMessage message={error} tone="error" />
    </details>
  );
};
