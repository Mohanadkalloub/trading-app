import { WS_PATH } from '@trading-app/shared';

/**
 * Which backend the app talks to:
 * - "server": the mock server in apps/server (local development).
 * - "demo":   the same market simulator running in the browser (hosted demo, e.g. on Vercel,
 *             where there is no long-lived server to hold WebSocket connections).
 *
 * NEXT_PUBLIC_BACKEND forces a mode, and so does ?backend=demo|server in the URL (handy for trying the
 * demo locally and for E2E). Otherwise: an explicit NEXT_PUBLIC_API_URL means "server";
 * a page served from localhost or a private LAN address means "server"; anything else is "demo".
 * (On the server render this is never used for requests: all data fetching happens in the browser.)
 */
export type BackendMode = 'server' | 'demo';

const isLocalHost = (host: string) =>
  host === 'localhost' ||
  host === '127.0.0.1' ||
  host === '[::1]' ||
  /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host);

function resolveMode(): BackendMode {
  const forced = process.env.NEXT_PUBLIC_BACKEND;
  if (forced === 'server' || forced === 'demo') return forced;
  if (typeof window !== 'undefined') {
    const fromUrl = new URLSearchParams(window.location.search).get('backend');
    if (fromUrl === 'server' || fromUrl === 'demo') return fromUrl;
  }
  if (process.env.NEXT_PUBLIC_API_URL) return 'server';
  if (typeof window === 'undefined') return 'server';
  return isLocalHost(window.location.hostname) ? 'server' : 'demo';
}

function resolveApiUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = typeof window === 'undefined' ? 'localhost' : window.location.hostname;
  return `http://${host}:4000`;
}

export const BACKEND_MODE = resolveMode();
export const API_URL = BACKEND_MODE === 'demo' ? 'https://demo.invalid' : resolveApiUrl();
export const WS_URL = API_URL.replace(/^http/, 'ws') + WS_PATH;
