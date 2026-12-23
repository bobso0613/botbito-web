import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { logoutUrl } from '../services/api';
import type { BotbitoGuild, DiscordUser } from '../types/api';
import { getSelectedGuildId, setSelectedGuildId } from '../utils/selected-guild';

interface AuthenticatedHeaderControlsProps {
  guilds: BotbitoGuild[];
  user: DiscordUser | null;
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
 * Renders the guild selector and Discord account menu for authenticated headers.
 * @param props - Authenticated user and available guilds.
 * @param props.guilds - Discord guilds available to the authenticated user.
 * @param props.user - Current Discord user, or `null` when unavailable.
 * @returns Guild navigation and account controls.
 */
export const AuthenticatedHeaderControls = ({ guilds, user }: AuthenticatedHeaderControlsProps) => {
  const { guildId } = useParams();
  const navigate = useNavigate();
  const storedGuildId = getSelectedGuildId();
  const selectedGuildId = guildId ?? storedGuildId;
  const selectedGuild = guilds.find((guild) => guild.id === selectedGuildId);
  const [guildMenuOpen, setGuildMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const guildMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (guildId !== undefined && guildId !== '') {
      setSelectedGuildId(guildId);
    }
  }, [guildId]);

  useEffect(() => {
    const closeMenus = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!guildMenuRef.current?.contains(target)) setGuildMenuOpen(false);
      if (!userMenuRef.current?.contains(target)) setUserMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeMenus);
    return () => document.removeEventListener('pointerdown', closeMenus);
  }, []);

  const selectGuild = (nextGuildId: string) => {
    setSelectedGuildId(nextGuildId);
    setGuildMenuOpen(false);
    void navigate(nextGuildId ? `/guilds/${nextGuildId}` : '/guilds');
  };

  return (
    <>
      <div ref={guildMenuRef} className="relative min-w-0 w-1/2 sm:mr-4 sm:w-auto">
        <button
          type="button"
          aria-label="Select Discord guild"
          aria-expanded={guildMenuOpen}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-100 transition hover:bg-slate-800"
          onClick={() => setGuildMenuOpen((open) => !open)}
        >
          {selectedGuild ? <GuildIcon guild={selectedGuild} /> : null}
          <span className="max-w-64 truncate">{selectedGuild?.name ?? 'Select a guild'}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none">
            <path
              d="m6 9 6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {guildMenuOpen && (
          <div
            role="listbox"
            aria-label="Discord guilds"
            className="absolute right-0 z-50 mt-2 max-h-72 w-full min-w-64 overflow-y-auto rounded-lg border border-slate-700 bg-slate-950 p-1 shadow-xl shadow-black/30"
          >
            <button
              type="button"
              role="option"
              aria-selected={selectedGuildId === ''}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
              onClick={() => selectGuild('')}
            >
              Select a guild
            </button>
            {guilds.map((guild) => (
              <button
                key={guild.id}
                type="button"
                role="option"
                aria-selected={selectedGuildId === guild.id}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
                onClick={() => selectGuild(guild.id)}
              >
                <GuildIcon guild={guild} />
                <span className="truncate">{guild.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div
        ref={userMenuRef}
        className="relative flex w-1/2 items-center border-l border-white/15 pl-4 sm:w-auto"
      >
        <button
          type="button"
          aria-label="Open account menu"
          aria-expanded={userMenuOpen}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-1 py-1 text-slate-300 transition hover:bg-slate-800 sm:w-auto"
          onClick={() => setUserMenuOpen((open) => !open)}
        >
          {user !== null && user.avatarUrl !== null && user.avatarUrl !== '' && (
            <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full" />
          )}
          <span className="whitespace-nowrap text-sm font-semibold">{user?.displayName}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none">
            <path
              d="m6 9 6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {userMenuOpen && (
          <div
            role="menu"
            aria-label="Account menu"
            className="absolute top-full right-0 z-50 mt-2 w-52 rounded-lg border border-slate-700 bg-slate-950 p-1 shadow-xl shadow-black/30"
          >
            <Link
              role="menuitem"
              to="/botbito-discord/terms-of-service"
              className="block rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Terms of Service
            </Link>
            <Link
              role="menuitem"
              to="/botbito-discord/privacy-policy"
              className="block rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Privacy Policy
            </Link>
            <div className="my-1 border-t border-slate-700" />
            <a
              role="menuitem"
              href={logoutUrl}
              className="block rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Log out
            </a>
          </div>
        )}
      </div>
    </>
  );
};
