import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { TOOLTIP_POSITION } from '@/constants/index.ts';

import { useDismissOnOutsideClick } from '../hooks/useDismissOnOutsideClick';
import type { BotbitoGuild } from '../types/api';
import { getSelectedGuildId, setSelectedGuildId } from '../utils/selected-guild';
import { DropdownChevron } from './DropdownChevron';
import Tooltip from './Tooltip';

export interface GuildSelectorProps {
  guilds: BotbitoGuild[];
}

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
 * Selects the active Discord guild and persists it across public pages.
 * @param props - Guild selector options.
 * @param props.guilds - Guilds available to the authenticated user.
 * @returns Guild selector trigger and floating option list.
 */
export const GuildSelector = ({ guilds }: GuildSelectorProps) => {
  const { guildId } = useParams();
  const navigate = useNavigate();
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
    setSelectedGuildId(nextGuildId);
    setOpen(false);
    void navigate(nextGuildId ? `/guilds/${nextGuildId}` : '/guilds');
  };

  return (
    <div ref={rootRef} className="relative min-w-0 w-1/2 sm:mr-4 sm:w-auto">
      <button
        type="button"
        aria-label="Select Discord server"
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-slate-300 transition hover:bg-slate-800"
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
            className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
            onClick={() => selectGuild('')}
          >
            Choose a Discord server
          </button>
          {guilds.map((guild) => (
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
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
                onClick={() => selectGuild(guild.id)}
              >
                <GuildIcon guild={guild} />
                <span className="truncate">{guild.name}</span>
              </button>
            </Tooltip>
          ))}
        </div>
      )}
    </div>
  );
};
