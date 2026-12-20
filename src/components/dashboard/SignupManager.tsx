import { type SyntheticEvent, useState } from 'react';

import { ApiError, submitSignupAction, submitSignupExport } from '../../services/api';
import type { SignupSheetSummary } from '../../types/api';
import { ActionMessage } from '../ActionMessage';

export interface SignupManagerProps {
  /** Discord guild containing the signup. */
  guildId: string;
  /** Displayed signup snapshot; its `updatedAt` protects mutation concurrency. */
  signup: SignupSheetSummary;
  /** Reloads dashboard data after a successful mutation. */
  onChanged: () => void;
  /** Reloads authentication when a mutation reports an expired session. */
  onUnauthorized?: () => void;
  /** Authenticated Discord user ID used to identify the user's occupied slots. */
  currentUserId?: string;
}

const fieldClass =
  'rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400';
const buttonClass =
  'rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:border-indigo-500 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50';

type RunAction = (action: string, payload: Record<string, unknown>) => Promise<void>;

const QuickActionButtons = ({
  position,
  charNote,
  busy,
  runAction,
}: {
  position: string;
  charNote: string;
  busy: boolean;
  runAction: RunAction;
}) => (
  <div className="col-span-full flex flex-wrap gap-2">
    <button className={buttonClass} disabled={busy} type="submit">
      Add me
    </button>
    <button
      className={buttonClass}
      disabled={busy}
      type="button"
      onClick={() => void runAction('remove', { position })}
    >
      Remove me
    </button>
    <button
      className={buttonClass}
      disabled={busy}
      type="button"
      onClick={() => void runAction('tbc', { input: position })}
    >
      Toggle TBC
    </button>
    <button
      className={buttonClass}
      disabled={busy || charNote === ''}
      type="button"
      onClick={() => void runAction('charnote', { note: charNote, position })}
    >
      Set note
    </button>
    <button
      className={buttonClass}
      disabled={busy}
      type="button"
      onClick={() => void runAction('removecharnote', { input: position })}
    >
      Clear note
    </button>
  </div>
);

const QuickSignupForm = ({
  position,
  charNote,
  replaceOccupied,
  busy,
  setPosition,
  setCharNote,
  setReplaceOccupied,
  submitQuickAction,
  runAction,
}: {
  position: string;
  charNote: string;
  replaceOccupied: boolean;
  busy: boolean;
  setPosition: (value: string) => void;
  setCharNote: (value: string) => void;
  setReplaceOccupied: (value: boolean) => void;
  submitQuickAction: (event: SyntheticEvent<HTMLFormElement>) => void;
  runAction: RunAction;
}) => (
  <form onSubmit={submitQuickAction} className="mt-3 grid gap-2 sm:grid-cols-2">
    <input
      aria-label="Slot or reserve"
      className={fieldClass}
      placeholder="Slot (1, 2, random, reserve)"
      value={position}
      onChange={(event) => setPosition(event.target.value)}
      required
    />
    <input
      aria-label="Character note"
      className={fieldClass}
      placeholder="Character note"
      value={charNote}
      onChange={(event) => setCharNote(event.target.value)}
    />
    <label className="flex items-center gap-2 text-sm text-slate-400 sm:col-span-2">
      <input
        type="checkbox"
        checked={replaceOccupied}
        onChange={(event) => setReplaceOccupied(event.target.checked)}
      />
      <span>Replace occupied selected slots (requires confirmation)</span>
    </label>
    <QuickActionButtons position={position} charNote={charNote} busy={busy} runAction={runAction} />
  </form>
);

const ExportSignupForm = ({
  vendor,
  busy,
  setVendor,
  exportRun,
}: {
  vendor: string;
  busy: boolean;
  setVendor: (value: string) => void;
  exportRun: (event: SyntheticEvent<HTMLFormElement>) => Promise<void>;
}) => (
  <form
    onSubmit={exportRun}
    className="mt-4 flex flex-col gap-2 border-t border-slate-800 pt-3 sm:flex-row"
  >
    <input
      aria-label="Vendor name"
      className={`${fieldClass} flex-1`}
      placeholder="Vendor name"
      value={vendor}
      onChange={(event) => setVendor(event.target.value)}
      required
    />
    <button
      type="submit"
      className="rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-50"
      disabled={busy}
    >
      Export roster
    </button>
  </form>
);

const OrganizerFields = ({
  organizerId,
  organizerName,
  busy,
  setOrganizerId,
  setOrganizerName,
  runAction,
}: {
  organizerId: string;
  organizerName: string;
  busy: boolean;
  setOrganizerId: (value: string) => void;
  setOrganizerName: (value: string) => void;
  runAction: RunAction;
}) => (
  <>
    <input
      aria-label="Organizer Discord user ID"
      className={fieldClass}
      placeholder="Organizer Discord ID"
      value={organizerId}
      onChange={(event) => setOrganizerId(event.target.value)}
    />
    <input
      aria-label="Organizer display name"
      className={fieldClass}
      placeholder="Organizer display name"
      value={organizerName}
      onChange={(event) => setOrganizerName(event.target.value)}
    />
    <button
      className={`${buttonClass} sm:col-span-2`}
      disabled={busy || organizerId === '' || organizerName === ''}
      onClick={() =>
        void runAction('swaporganizer', {
          userId: organizerId,
          displayName: organizerName,
        })
      }
    >
      Change organizer
    </button>
  </>
);

const SignupSetup = ({
  schedule,
  title,
  organizerId,
  organizerName,
  busy,
  setSchedule,
  setTitle,
  setOrganizerId,
  setOrganizerName,
  runAction,
}: {
  schedule: string;
  title: string;
  organizerId: string;
  organizerName: string;
  busy: boolean;
  setSchedule: (value: string) => void;
  setTitle: (value: string) => void;
  setOrganizerId: (value: string) => void;
  setOrganizerName: (value: string) => void;
  runAction: RunAction;
}) => (
  <details className="mt-4 border-t border-slate-800 pt-3">
    <summary className="cursor-pointer text-sm font-medium text-slate-300">
      Schedule and setup
    </summary>
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      <input
        aria-label="Run schedule"
        className={fieldClass}
        placeholder="DD/MM HH:MM GMT+8 or TBD"
        value={schedule}
        onChange={(event) => setSchedule(event.target.value)}
      />
      <button
        className={buttonClass}
        disabled={busy || schedule === ''}
        onClick={() => void runAction('sdt', { datetime: schedule })}
      >
        Set schedule
      </button>
      <input
        aria-label="Run title"
        className={fieldClass}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button
        className={buttonClass}
        disabled={busy || title === ''}
        onClick={() => void runAction('change', { title })}
      >
        Update title
      </button>
      <OrganizerFields
        organizerId={organizerId}
        organizerName={organizerName}
        busy={busy}
        setOrganizerId={setOrganizerId}
        setOrganizerName={setOrganizerName}
        runAction={runAction}
      />
    </div>
  </details>
);

const hasAnotherUsersOccupiedSlot = (
  signup: SignupSheetSummary,
  position: string,
  currentUserId: string | undefined
): boolean => {
  const positionInput = /^\d(?:[\d\s,]*\d)?/.exec(position.trim())?.[0];
  if (positionInput === undefined || positionInput === '' || currentUserId === undefined)
    return true;
  const selectedNumbers = new Set(
    positionInput
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part !== '')
      .map(Number)
  );
  return signup.slots.some(
    (slot) =>
      selectedNumbers.has(slot.number) &&
      slot.signupDisplayName !== null &&
      slot.signupDisplayName !== '' &&
      (slot.signupUserId === undefined ||
        slot.signupUserId === null ||
        slot.signupUserId !== currentUserId)
  );
};

const useSignupActions = ({
  guildId,
  signup,
  vendor,
  onChanged,
  onUnauthorized,
  setBusy,
  setMessage,
  setError,
}: {
  guildId: string;
  signup: SignupSheetSummary;
  vendor: string;
  onChanged: () => void;
  onUnauthorized?: () => void;
  setBusy: (value: boolean) => void;
  setMessage: (value: string | null) => void;
  setError: (value: string | null) => void;
}) => {
  const runAction: RunAction = async (action, payload) => {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const result = await submitSignupAction(
        guildId,
        signup.channelId,
        action,
        payload,
        signup.updatedAt
      );
      setMessage(`Discord and signup sheet updated (${result.operationId}).`);
      onChanged();
    } catch (operationError) {
      let detail = 'The signup action failed.';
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

  const exportRun = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await submitSignupExport(guildId, signup.channelId, { vendor });
      setMessage(`Payout export published to Discord (${result.operationId}).`);
      onChanged();
    } catch (operationError) {
      if (operationError instanceof ApiError && operationError.status === 401) {
        onUnauthorized?.();
      }
      setError(operationError instanceof Error ? operationError.message : 'The export failed.');
    } finally {
      setBusy(false);
    }
  };

  return { runAction, exportRun };
};

/**
 * Edits a signup sheet and publishes roster exports through Botbito.
 *
 * Every signup mutation includes the sheet's `updatedAt` value for optimistic
 * concurrency. A stale sheet is reported as an API error, while
 * `manual-review` operation failures are called out separately. Replacing an
 * occupied slot requires browser confirmation. Successful mutations call
 * `onChanged` to refresh the authoritative snapshot.
 * @param props - Signup identity, version snapshot, and refresh callback.
 * @param props.guildId - Discord guild identifier used for mutations.
 * @param props.signup - Signup snapshot and optimistic-concurrency token.
 * @param props.onChanged - Refresh callback invoked after a successful mutation.
 * @param props.onUnauthorized - Reloads authentication after a 401 mutation response.
 * @param props.currentUserId - Authenticated Discord ID used for occupied-slot ownership.
 * @returns The expandable signup-management controls and inline operation state.
 */
export const SignupManager = ({
  guildId,
  signup,
  onChanged,
  onUnauthorized,
  currentUserId,
}: SignupManagerProps) => {
  const [position, setPosition] = useState('');
  const [charNote, setCharNote] = useState('');
  const [vendor, setVendor] = useState('');
  const [schedule, setSchedule] = useState('');
  const [title, setTitle] = useState(signup.title);
  const [organizerId, setOrganizerId] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [replaceOccupied, setReplaceOccupied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { runAction, exportRun } = useSignupActions({
    guildId,
    signup,
    vendor,
    onChanged,
    onUnauthorized,
    setBusy,
    setMessage,
    setError,
  });

  const submitQuickAction = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      replaceOccupied &&
      hasAnotherUsersOccupiedSlot(signup, position, currentUserId) &&
      !window.confirm('Replace any occupied selected slots with your signup?')
    ) {
      return;
    }
    void runAction('add', {
      input: position,
      char: charNote,
      replaceOccupied,
    });
  };

  return (
    <details className="mt-4 border-t border-slate-800 pt-3">
      <summary className="cursor-pointer text-sm font-medium text-indigo-300">
        Manage signup
      </summary>
      <QuickSignupForm
        position={position}
        charNote={charNote}
        replaceOccupied={replaceOccupied}
        busy={busy}
        setPosition={setPosition}
        setCharNote={setCharNote}
        setReplaceOccupied={setReplaceOccupied}
        submitQuickAction={submitQuickAction}
        runAction={runAction}
      />
      <ExportSignupForm vendor={vendor} busy={busy} setVendor={setVendor} exportRun={exportRun} />
      <SignupSetup
        schedule={schedule}
        title={title}
        organizerId={organizerId}
        organizerName={organizerName}
        busy={busy}
        setSchedule={setSchedule}
        setTitle={setTitle}
        setOrganizerId={setOrganizerId}
        setOrganizerName={setOrganizerName}
        runAction={runAction}
      />
      <ActionMessage message={message} />
      <ActionMessage message={error} tone="error" />
    </details>
  );
};
