import { useState } from 'react';

import { ApiError, submitExportAction } from '../../services/api';
import type { ExportSummary } from '../../types/api';
import { ActionMessage } from '../ActionMessage';

type ExportStatus = 'ready' | 'done-no-share' | 'cancelled';

type ExecuteAction = (
  action: string,
  payload: Record<string, unknown>,
  confirmText?: string
) => Promise<void>;

const ExportTextActions = ({
  busy,
  vendor,
  roster,
  setVendor,
  setRoster,
  execute,
}: {
  busy: boolean;
  vendor: string;
  roster: string;
  setVendor: (value: string) => void;
  setRoster: (value: string) => void;
  execute: ExecuteAction;
}) => (
  <>
    <button
      className="rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"
      disabled={busy}
      onClick={() => void execute('resyncexport', {})}
    >
      Resync
    </button>
    <input
      className="min-w-32 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
      placeholder="Vendor"
      value={vendor}
      onChange={(event) => setVendor(event.target.value)}
    />
    <button
      className="rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"
      disabled={busy || vendor === ''}
      onClick={() => void execute('changesharevendor', { vendor })}
    >
      Change vendor
    </button>
    <textarea
      aria-label="Payout roster"
      className="min-h-20 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs"
      placeholder="Updated party and Discord mention roster"
      value={roster}
      onChange={(event) => setRoster(event.target.value)}
    />
    <button
      className="rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"
      disabled={busy || roster === ''}
      onClick={() => void execute('changeshareparticipants', { roster })}
    >
      Change participants
    </button>
  </>
);

const ExportStatusActions = ({
  busy,
  status,
  setStatus,
  execute,
}: {
  busy: boolean;
  status: ExportStatus;
  setStatus: (value: ExportStatus) => void;
  execute: ExecuteAction;
}) => (
  <>
    <select
      aria-label="Final share status"
      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
      value={status}
      onChange={(event) => setStatus(event.target.value as ExportStatus)}
    >
      <option value="ready">Ready</option>
      <option value="done-no-share">No share</option>
      <option value="cancelled">Cancelled</option>
    </select>
    <button
      className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white"
      disabled={busy}
      onClick={() =>
        void execute(
          'finalize',
          { status },
          'Finalize this payout? This cannot be changed after Sheets work starts.'
        )
      }
    >
      Set status
    </button>
    <button
      className="rounded-lg bg-red-700 px-3 py-2 text-xs font-medium text-white"
      disabled={busy}
      onClick={() =>
        void execute(
          'removeexport',
          { confirmed: true },
          'Remove this export permanently? The payout thread and pending sheet column may be deleted.'
        )
      }
    >
      Remove
    </button>
  </>
);

/**
 * Provides destructive and state-changing actions for a Discord payout thread.
 *
 * The controls are hidden when the export has no thread. Successful actions call
 * `onChanged` after the API returns; failed actions remain visible as errors, with
 * manual-review responses explicitly identified. Finalization and removal require
 * browser confirmation before sending a mutation.
 * @param props - Export identity and dashboard refresh callback.
 * @param props.guildId - Discord guild identifier used for mutations.
 * @param props.run - Export snapshot whose thread is managed.
 * @param props.onChanged - Refresh callback invoked after each successful action.
 * @param props.onUnauthorized - Reloads authentication after a 401 mutation response.
 * @returns The management disclosure, or `null` for an unthreaded export.
 */
export const ExportManager = ({
  guildId,
  run,
  onChanged,
  onUnauthorized,
}: {
  guildId: string;
  run: ExportSummary;
  onChanged: () => void;
  onUnauthorized?: () => void;
}) => {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'ready' | 'done-no-share' | 'cancelled'>('ready');
  const [vendor, setVendor] = useState('');
  const [roster, setRoster] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const execute = async (
    action: string,
    payload: Record<string, unknown>,
    confirmText?: string
  ) => {
    if (confirmText !== undefined && confirmText !== '' && !window.confirm(confirmText)) return;
    if (run.threadId === null || run.threadId === '') return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const result = await submitExportAction(guildId, run.threadId, action, payload);
      setMessage(`Discord payout thread updated (${result.operationId}).`);
      onChanged();
    } catch (operationError) {
      let detail = 'The payout action failed.';
      if (operationError instanceof ApiError && operationError.status === 401) {
        onUnauthorized?.();
      }
      if (
        operationError instanceof ApiError &&
        operationError.operationStatus === 'manual-review'
      ) {
        detail = `Manual review required: ${operationError.message}`;
      } else if (operationError instanceof Error) {
        detail = operationError.message;
      }
      setError(detail);
    } finally {
      setBusy(false);
    }
  };

  if (run.threadId === null || run.threadId === '') return null;

  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-xs font-medium text-indigo-300">
        Manage payout thread
      </summary>
      <div className="mt-3 flex flex-wrap gap-2">
        <ExportTextActions
          busy={busy}
          vendor={vendor}
          roster={roster}
          setVendor={setVendor}
          setRoster={setRoster}
          execute={execute}
        />
        <ExportStatusActions busy={busy} status={status} setStatus={setStatus} execute={execute} />
      </div>
      <ActionMessage message={message} />
      <ActionMessage message={error} tone="error" />
    </details>
  );
};
