import React, { type FC, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { ENV } from '@/constants/index.ts';
import type { HeaderProps } from '@/types';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `header-color-glow ${isActive ? 'text-blue-300 font-semibold' : 'text-gray-400'}`;

const getRouteLabel = (path: string, routeLabel: unknown): string => {
  const hasRouteLabel = Boolean(routeLabel);
  if (hasRouteLabel) {
    return String(routeLabel);
  }

  const generatedLabel = path === '/' ? 'Home' : path.replace(/^\//, '').replaceAll('/', ' /');
  return generatedLabel === '' ? 'Link' : generatedLabel;
};

/**
 * Sticky top navigation header with a logo/brand name and route links.
 *
 * Generates `<NavLink>` elements from the supplied route objects, filtering
 * out catch-all (`'*'`) routes. The active link is highlighted with a blue
 * colour and bold weight via React Router's `isActive` class helper.
 *
 * Memoised with `React.memo` so it only re-renders when `routes` or
 * `logoText` changes.
 * @param props - Navigation header configuration.
 * @param props.logoText - Brand text; defaults to the application name.
 * @param props.routes - React Router objects with optional `handle.label` values.
 * @param props.rightContent - Optional authenticated or account-specific controls.
 * @returns The sticky navigation header.
 */
const Header: FC<HeaderProps> = ({ logoText = ENV.APPLICATION_NAME, routes, rightContent }) => {
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const { pathname } = useLocation();
  const navItems = routes
    .filter((route) => typeof route.path === 'string' && route.path !== '*')
    .map((route) => {
      const path = route.path as string;
      const label = getRouteLabel(path, route.handle?.label);

      return (
        <NavLink
          key={path}
          to={path}
          onClick={() => setIsNavigationOpen(false)}
          className={({ isActive }) =>
            `${linkClass({
              isActive: isActive || (path === '/' && pathname.startsWith('/guilds')),
            })} px-2 py-1 sm:border-l sm:border-white/15 sm:px-6`
          }
          end
        >
          {label}
        </NavLink>
      );
    });

  return (
    <header className="sticky top-0 left-0 right-0 w-full z-50 bg-blue-900/40 border-l-sky-400 shadow-sm">
      <div className="flex w-full flex-wrap items-center justify-between gap-4 px-4 py-3 sm:flex-nowrap sm:px-12">
        <div className="header-color-glow flex shrink-0 items-center gap-2 text-lg font-bold text-amber-300">
          <img
            src={`${import.meta.env.BASE_URL}botbitoicon.png`}
            alt=""
            loading="lazy"
            className="h-8 w-8 rounded-full object-cover"
          />
          <span>{logoText}</span>
        </div>
        <nav className="hidden flex-wrap items-center sm:flex">{navItems}</nav>
        {navItems.length > 0 && (
          <button
            type="button"
            aria-expanded={isNavigationOpen}
            aria-controls="mobile-navigation"
            className="header-color-glow rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 sm:hidden"
            onClick={() => setIsNavigationOpen((isOpen) => !isOpen)}
          >
            Menu
          </button>
        )}
        {isNavigationOpen && (
          <nav
            id="mobile-navigation"
            className="order-2 flex w-full basis-full flex-col gap-1 rounded-lg border border-slate-700 bg-slate-950/70 p-2 sm:hidden"
          >
            {navItems}
          </nav>
        )}
        {rightContent !== undefined && rightContent !== null && (
          <div className="order-last flex w-full basis-full min-w-0 items-center gap-2 sm:ml-auto sm:w-auto sm:basis-auto sm:gap-0">
            {rightContent}
          </div>
        )}
      </div>
    </header>
  );
};

export default React.memo(Header);
