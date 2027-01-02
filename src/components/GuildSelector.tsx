import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { TOOLTIP_POSITION } from '@/constants/index.ts';

import { useDismissOnOutsideClick } from '../hooks/useDismissOnOutsideClick';
import type { BotbitoGuild } from '../types/api';
import { getSelectedGuildId, setSelectedGuildId } from '../utils/selected-guild';
import { DropdownChevron } from './DropdownChevron';
import Tooltip from './Tooltip';

export interface GuildSelectorProps {
  /** Discord guilds available to the authenticated user. */
  guilds: BotbitoGuild[];
}

const sortGuildsByName = (guilds: readonly BotbitoGuild[]): BotbitoGuild[] =>
  [...guilds].sort(
    (left, right) =>
      left.name.localeCompare(right.name, undefined, { sensitivity: 'base' }) ||
      left.id.localeCompare(right.id)
  );

const GuildIcon = ({ guild }: { guild: BotbitoGuild }) =>
  guild.iconUrl !== null && guild.iconUrl !== '' ? (
    <img src={guild.iconUrl} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-700 text-xs font-bold text-slate-200"
    >
      {guild.name.slice(0, 1).toUpperCase()}
    </span>
  );

/**
 * Provides navigation that retains the selected guild for other pages.
 * @returns Callback that persists and navigates to the selected guild.
 */
const useGuildNavigation = () => {
  const navigate = useNavigate();
  return useCallback(
    (guildId: string) => {
      setSelectedGuildId(guildId);
      void navigate(guildId !== '' ? `/guilds/${guildId}` : '/guilds');
    },
    [navigate]
  );
};

/**
 * Renders a prominent guild list for the dashboard selection page.
 * @param props - Guild list options.
 * @param props.guilds - Guilds available to the authenticated user.
 * @returns Selectable Discord server cards.
 */
export const GuildSelectionList = ({ guilds }: GuildSelectorProps) => {
  const selectGuild = useGuildNavigation();
  if (guilds.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label="Available Discord servers"
      className="mt-5 grid min-w-0 max-h-72 gap-2 overflow-y-auto px-1 py-1"
    >
      {sortGuildsByName(guilds).map((guild) => (
        <button
          key={guild.id}
          type="button"
          role="option"
          aria-selected={false}
          className="header-color-glow flex min-w-0 w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-3 text-left text-slate-200 transition-colors hover:border-indigo-400/50 hover:bg-slate-900 sm:gap-3 sm:px-4"
          onClick={() => selectGuild(guild.id)}
        >
          <GuildIcon guild={guild} />
          <span className="min-w-0 flex-1 truncate font-semibold">{guild.name}</span>
          <span aria-hidden="true" className="shrink-0 text-slate-500">
            →
          </span>
        </button>
      ))}
    </div>
  );
};

/**
 * Selects the active Discord guild and persists it across public pages.
 * @param props - Guild selector options.
 * @param props.guilds - Guilds available to the authenticated user.
 * @returns Guild selector trigger and floating option list.
 */
export const GuildSelector = ({ guilds }: GuildSelectorProps) => {
  const { guildId } = useParams();
  const navigateToGuild = useGuildNavigation();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selectedGuildId = guildId ?? getSelectedGuildId();
  const selectedGuild = guilds.find((guild) => guild.id === selectedGuildId);
  const closeMenu = useCallback(() => setOpen(false), []);
  useDismissOnOutsideClick(rootRef, closeMenu);

  useEffect(() => {
    if (guildId !== undefined && guildId !== '') setSelectedGuildId(guildId);
  }, [guildId]);

  const selectGuild = (nextGuildId: string) => {
    navigateToGuild(nextGuildId);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative min-w-0 w-1/2 sm:mr-4 sm:w-auto">
      <button
        type="button"
        aria-label="Select Discord server"
        aria-expanded={open}
        className="header-color-glow flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-slate-300"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        {selectedGuild ? <GuildIcon guild={selectedGuild} /> : null}
        <span className="max-w-64 truncate text-sm font-semibold">
          {selectedGuild?.name ?? 'Choose a Discord server'}
        </span>
        <DropdownChevron open={open} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label="Discord servers"
          className="absolute right-0 z-50 mt-2 max-h-72 w-full min-w-64 overflow-y-auto rounded-lg border border-slate-700 bg-slate-950 p-1 shadow-xl shadow-black/30"
        >
          <button
            type="button"
            role="option"
            aria-selected={selectedGuildId === ''}
            className="header-color-glow w-full rounded-md px-3 py-2 text-left text-sm text-slate-300"
            onClick={() => selectGuild('')}
          >
            Choose a Discord server
          </button>
          {sortGuildsByName(guilds).map((guild) => (
            <Tooltip
              key={guild.id}
              content={guild.name}
              className="w-full"
              placement={TOOLTIP_POSITION.BOTTOM}
            >
              <button
                type="button"
                role="option"
                aria-selected={selectedGuildId === guild.id}
                className="header-color-glow flex min-w-0 w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-300"
                onClick={() => selectGuild(guild.id)}
              >
                <GuildIcon guild={guild} />
                <span className="min-w-0 flex-1 truncate">{guild.name}</span>
              </button>
            </Tooltip>
          ))}
        </div>
      )}
    </div>
  );
};
