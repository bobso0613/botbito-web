/**
 * Normalizes a Vite base URL for React Router.
 * @param baseUrl The configured Vite base URL.
 * @returns The base path without a trailing slash, or root for an empty value.
 */
export const deriveAppBasename = (baseUrl: string): string => baseUrl.replace(/\/$/, '') || '/';
