import { Market, type MarketOptions } from './market';
import { handleApiRequest } from './routes';
import { createSession } from './session';

/** The WebSocket surface the app's PriceSocket uses (structurally typed, no DOM dependency). */
export interface InMemorySocket {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
}

export interface InMemoryBackendOptions {
  tickMs?: number;
  /** Simulated network latency for REST calls, so loading states still show. */
  latencyMs?: number;
  market?: MarketOptions;
}

const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 3;

/**
 * The whole mock backend running in the browser (or in Expo Go): same market
 * simulator, same REST routes, same WebSocket protocol as apps/server, exposed
 * through the two seams the app already has: a `fetch` and a socket factory.
 * Used for the hosted demo, where there is no server to run.
 */
export function createInMemoryBackend(options: InMemoryBackendOptions = {}) {
  const { tickMs = 1000, latencyMs = 200 } = options;
  const market = new Market(undefined, options.market);
  let timer: ReturnType<typeof setInterval> | null = null;
  let last = Date.now();
  let openSockets = 0;

  // Only tick while someone is connected, so an idle tab costs nothing.
  const startTicking = () => {
    if (timer) return;
    last = Date.now();
    timer = setInterval(() => {
      const now = Date.now();
      market.tick(now - last);
      last = now;
    }, tickMs);
  };
  const stopTicking = () => {
    if (timer && openSockets === 0) {
      clearInterval(timer);
      timer = null;
    }
  };

  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const signal = init?.signal;
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(resolve, latencyMs);
      signal?.addEventListener('abort', () => {
        clearTimeout(t);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const { status, body } = handleApiRequest(market, url);
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };

  const createSocket = (): InMemorySocket => {
    const socket: InMemorySocket = {
      readyState: CONNECTING,
      onopen: null,
      onclose: null,
      onerror: null,
      onmessage: null,
      send(data) {
        if (socket.readyState === OPEN) session.receive(data);
      },
      close() {
        if (socket.readyState === CLOSED) return;
        socket.readyState = CLOSED;
        session.close();
        openSockets -= 1;
        stopTicking();
        // Real sockets report close asynchronously.
        setTimeout(() => socket.onclose?.(), 0);
      },
    };
    const session = createSession(market, (message) => {
      if (socket.readyState !== OPEN) return;
      const data = JSON.stringify(message);
      // Deliver asynchronously, like a network would.
      setTimeout(() => socket.onmessage?.({ data }), 0);
    });

    setTimeout(() => {
      if (socket.readyState !== CONNECTING) return;
      socket.readyState = OPEN;
      openSockets += 1;
      startTicking();
      socket.onopen?.();
    }, 50);

    return socket;
  };

  return {
    market,
    fetch: fetchImpl as typeof fetch,
    createSocket,
    stop() {
      openSockets = 0;
      stopTicking();
    },
  };
}
