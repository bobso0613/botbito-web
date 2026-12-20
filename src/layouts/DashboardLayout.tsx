import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';

import Footer from '../components/Footer';
import { useAuth } from '../hooks/useAuth';
import { logoutUrl } from '../services/api';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:bg-slate-800'
  }`;

/**
 * Provides guild navigation and renders the active dashboard route outlet.
 *
 * Changing the guild selector updates the route without managing dashboard
 * data locally. The logout link delegates session termination to the Botbito API.
 * @returns The authenticated dashboard shell and active route content.
 */
export const DashboardLayout = () => {
  const { user, guilds } = useAuth();
  const { guildId } = useParams();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <NavLink to="/guilds" className="text-lg font-bold text-white">
            Botbito
          </NavLink>
          <select
            aria-label="Select Discord guild"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm sm:max-w-xs"
            value={guildId ?? ''}
            onChange={(event) =>
              navigate(event.target.value ? `/guilds/${event.target.value}` : '/guilds')
            }
          >
            <option value="">Select a guild</option>
            {guilds.map((guild) => (
              <option key={guild.id} value={guild.id}>
                {guild.name}
              </option>
            ))}
          </select>
          <div className="hidden items-center gap-2 sm:flex">
            {user !== null && user.avatarUrl !== null && user.avatarUrl !== '' && (
              <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full" />
            )}
            <span className="text-sm text-slate-300">{user?.displayName}</span>
          </div>
          <a
            href={logoutUrl}
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Log out
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {guildId !== undefined && guildId !== '' ? (
          <nav className="mb-6 flex gap-2 overflow-x-auto" aria-label="Dashboard">
            <NavLink to={`/guilds/${guildId}`} end className={navClass}>
              Overview
            </NavLink>
            <a href="#payouts" className={navClass({ isActive: false })}>
              Payouts
            </a>
            <a href="#signups" className={navClass({ isActive: false })}>
              Signups
            </a>
            <a href="#exports" className={navClass({ isActive: false })}>
              Exports
            </a>
            <a href="#settings" className={navClass({ isActive: false })}>
              Settings
            </a>
          </nav>
        ) : null}
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};
