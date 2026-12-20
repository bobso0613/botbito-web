/** Application display name used by reusable navigation components. */
export const ENV = {
  APPLICATION_NAME:
    Boolean(import.meta.env.VITE_APPLICATION_NAME) === true
      ? import.meta.env.VITE_APPLICATION_NAME
      : 'Botbito Dashboard',
};

/** Supported tooltip placements. */
export const TOOLTIP_POSITION = {
  TOP: 'top',
  BOTTOM: 'bottom',
  LEFT: 'left',
  RIGHT: 'right',
} as const;
