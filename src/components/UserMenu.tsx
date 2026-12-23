import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { useDismissOnOutsideClick } from '../hooks/useDismissOnOutsideClick';
import { logoutUrl } from '../services/api';
import type { DiscordUser } from '../types/api';
import { setSelectedGuildId } from '../utils/selected-guild';
import { DropdownChevron } from './DropdownChevron';

export interface UserMenuProps {
  user: DiscordUser | null;
}

/**
 * Renders authenticated user identity and floating account actions.
 * @param props - Current authenticated user.
 * @param props.user - Current Discord user, or `null` when unavailable.
 * @returns User menu trigger and account actions.
 */
export const UserMenu = ({ user }: UserMenuProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const closeMenu = useCallback(() => setOpen(false), []);
  useDismissOnOutsideClick(rootRef, closeMenu);

  return (
    <div
      ref={rootRef}
      className="relative flex w-1/2 items-center border-l border-white/15 pl-4 sm:w-auto"
    >
      <button
        type="button"
        aria-label="Open account menu"
        aria-expanded={open}
        className="flex w-full items-center justify-center gap-2 rounded-lg px-1 py-1 text-slate-300 transition hover:bg-slate-800 sm:w-auto"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        {user !== null && user.avatarUrl !== null && user.avatarUrl !== '' && (
          <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full" />
        )}
        <span className="whitespace-nowrap text-sm font-semibold">{user?.displayName}</span>
        <DropdownChevron open={open} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute top-full right-0 z-50 mt-2 w-52 rounded-lg border border-slate-700 bg-slate-950 p-1 shadow-xl shadow-black/30"
        >
          <Link
            role="menuitem"
            to="/botbito-discord/terms-of-service"
            className="block rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={closeMenu}
          >
            Terms of Service
          </Link>
          <Link
            role="menuitem"
            to="/botbito-discord/privacy-policy"
            className="block rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={closeMenu}
          >
            Privacy Policy
          </Link>
          <div className="my-1 border-t border-slate-700" />
          <a
            role="menuitem"
            href={logoutUrl}
            className="block rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={() => {
              setSelectedGuildId('');
              closeMenu();
            }}
          >
            Log out
          </a>
        </div>
      )}
    </div>
  );
};
