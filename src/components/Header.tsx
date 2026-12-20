import React, { type FC } from 'react';
import { NavLink } from 'react-router-dom';

import { ENV } from '@/constants/index.ts';
import type { HeaderProps } from '@/types';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `transition-colors ${isActive ? 'text-blue-300 font-semibold' : 'text-gray-400 hover:text-gray-100'}`;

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
 * @returns The sticky navigation header.
 */
const Header: FC<HeaderProps> = ({ logoText = ENV.APPLICATION_NAME, routes }) => {
  const navItems = routes
    .filter((route) => typeof route.path === 'string' && route.path !== '*')
    .map((route) => {
      const path = route.path as string;
      const label = getRouteLabel(path, route.handle?.label);

      return (
        <NavLink key={path} to={path} className={linkClass}>
          {label}
        </NavLink>
      );
    });

  return (
    <header className="sticky top-0 left-0 right-0 w-full z-50 bg-blue-900/40 border-l-sky-400 shadow-sm">
      <div className="mx-auto flex items-center justify-between gap-4 px-12 py-3">
        <div className="text-lg font-bold text-amber-300">{logoText}</div>
        <nav className="flex flex-wrap items-center gap-4">{navItems}</nav>
      </div>
    </header>
  );
};

export default React.memo(Header);
