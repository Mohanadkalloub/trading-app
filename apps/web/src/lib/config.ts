import { WS_PATH } from '@trading-app/shared';

/**
 * Mock server address. NEXT_PUBLIC_API_URL wins; otherwise use the host the page
 * was served from on port 4000, so opening the dev server from another device
 * on the LAN still finds the backend. (On the server render this value is never
 * used for requests: all data fetching happens in the browser.)
 */
function resolveApiUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = typeof window === 'undefined' ? 'localhost' : window.location.hostname;
  return `http://${host}:4000`;
}

export const API_URL = resolveApiUrl();
export const WS_URL = API_URL.replace(/^http/, 'ws') + WS_PATH;
