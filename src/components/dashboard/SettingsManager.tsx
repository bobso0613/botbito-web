import { type SyntheticEvent, useState } from 'react';

import { ApiError, updateGuildSettings } from '../../services/api';
import type { BotbitoGuild, GuildDashboardSettings } from '../../types/api';
import { ActionMessage } from '../ActionMessage';

const buildSettingsPatch = (channelId: string, advancedPatch: string): Record<string, unknown> =>
  advancedPatch.trim()
    ? (JSON.parse(advancedPatch) as Record<string, unknown>)
    : { payoutChannelId: channelId };

export interface SettingsManagerProps {
  /** Guild whose settings can be updated. */
  guild: BotbitoGuild;
  /** Current persisted settings. */
  data: GuildDashboardSettings;
  /** Refresh callback invoked after a successful mutation. */
  onChanged: () => void;
  /** Optional expired-session handler. */
  onUnauthorized?: () => void;
}

/**
 * Updates guild settings through either a basic payout-channel form or raw JSON.
 *
 * The component renders only for administrators. A non-empty advanced patch takes
 * precedence over the channel field and is parsed locally before the API request;
 * server-side validation and atomic application are still required. Successful
 * updates invoke `onChanged`, while parse and API errors are shown inline.
 * @param props - Current guild settings and refresh callback.
 * @param props.guild - Guild identity and permission state.
 * @param props.data - Settings-section response.
 * @param props.onChanged - Refresh callback invoked after a successful save.
 * @param props.onUnauthorized - Reloads authentication after a 401 mutation response.
 * @returns The settings form, or `null` for a non-administrator.
 */
export const SettingsManager = ({
  guild,
  data,
  onChanged,
  onUnauthorized,
}: SettingsManagerProps) => {
  const [channelId, setChannelId] = useState(data.settings.payoutChannelId ?? '');
  const [busy, setBusy] = useState(false);
  const [advancedPatch, setAdvancedPatch] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      if (!advancedPatch.trim() && !channelId.trim()) {
        setError('A payout forum channel ID is required for a basic update.');
        setBusy(false);
        return;
      }
      const patch = buildSettingsPatch(channelId, advancedPatch);
      const result = await updateGuildSettings(guild.id, patch);
      setMessage(`Guild setting saved by Botbito (${result.operationId}).`);
      onChanged();
    } catch (operationError) {
      if (operationError instanceof ApiError && operationError.status === 401) onUnauthorized?.();
      setError(
        operationError instanceof Error ? operationError.message : 'The setting update failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (!guild.permissions.administrator) return null;

  return (
    <form onSubmit={submit} className="mt-5 border-t border-slate-800 pt-4">
      <label className="text-sm font-medium text-slate-300">
        Payout forum channel ID{' '}
        <input
          className="mt-2 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          value={channelId}
          onChange={(event) => setChannelId(event.target.value)}
          placeholder="Discord forum channel ID"
        />
      </label>
      <button
        type="submit"
        className="mt-3 rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
        disabled={busy}
      >
        Save setting
      </button>
      <label className="mt-5 block border-t border-slate-800 pt-4 text-sm font-medium text-slate-300">
        Advanced guild settings patch (JSON){' '}
        <textarea
          aria-label="Advanced guild settings JSON patch"
          className="mt-2 min-h-36 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs"
          value={advancedPatch}
          onChange={(event) => setAdvancedPatch(event.target.value)}
          placeholder={`{
  "guildScheduleSource": {
    "scheduleTextChannelIds": ["1234567890"]
  },
  "cooldownInstanceTypes": [...],
  "multiplierInstanceTypes": [...]
}`}
        />
      </label>
      <p className="mt-2 text-xs text-slate-500">
        Leave this blank to update only the payout forum. An advanced JSON patch is validated in the
        bot runtime and applied atomically.
      </p>
      <ActionMessage message={message} />
      <ActionMessage message={error} tone="error" />
    </form>
  );
};
