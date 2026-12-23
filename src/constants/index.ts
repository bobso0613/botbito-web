import type { RouteObject } from 'react-router-dom';

/** Application display name used by reusable navigation components. */
export const ENV = {
  APPLICATION_NAME:
    Boolean(import.meta.env.VITE_APPLICATION_NAME) === true
      ? import.meta.env.VITE_APPLICATION_NAME
      : 'Botbito Dashboard',
};

/** Public legal documents shown in the application header. */
export const LEGAL_ROUTES = [
  {
    path: '/',
    handle: { label: 'Dashboard' },
  },
  {
    path: '/commands',
    handle: { label: 'Commands' },
  },
] satisfies RouteObject[];

/** Legal links shown in the header when no authenticated account menu is available. */
export const PUBLIC_LEGAL_ROUTES = [
  {
    path: '/botbito-discord/terms-of-service',
    handle: { label: 'Terms of Service' },
  },
  {
    path: '/botbito-discord/privacy-policy',
    handle: { label: 'Privacy Policy' },
  },
] satisfies RouteObject[];

/** Supported tooltip placements. */
export const TOOLTIP_POSITION = {
  TOP: 'top',
  BOTTOM: 'bottom',
  LEFT: 'left',
  RIGHT: 'right',
} as const;
