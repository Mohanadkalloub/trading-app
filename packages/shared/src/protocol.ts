import type { Quote, Symbol } from './models';

/**
 * WebSocket protocol.
 *
 * The client subscribes to the symbols it is currently showing; the server
 * replies with a `snapshot` for those symbols, then streams batched `quotes`.
 * Subscriptions are per connection and are NOT restored by the server after
 * a reconnect — the client is responsible for re-sending them.
 */

export type ClientMessage =
  | { type: 'subscribe'; symbols: Symbol[] }
  | { type: 'unsubscribe'; symbols: Symbol[] }
  | { type: 'ping'; id: number };

export type ServerMessage =
  | { type: 'snapshot'; quotes: Quote[] }
  | { type: 'quotes'; quotes: Quote[] }
  | { type: 'pong'; id: number }
  | { type: 'error'; message: string };

export const WS_PATH = '/ws';
export const MAX_SYMBOLS_PER_MESSAGE = 200;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

const isSymbolList = (v: unknown): v is Symbol[] =>
  Array.isArray(v) &&
  v.length <= MAX_SYMBOLS_PER_MESSAGE &&
  v.every((s) => typeof s === 'string' && s.length > 0 && s.length <= 10);

const isQuote = (v: unknown): v is Quote =>
  isObject(v) &&
  typeof v.symbol === 'string' &&
  typeof v.price === 'number' &&
  typeof v.previousClose === 'number' &&
  typeof v.change === 'number' &&
  typeof v.changePercent === 'number' &&
  typeof v.timestamp === 'number';

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Validates untrusted input on the server. Returns null for anything malformed. */
export function parseClientMessage(raw: string): ClientMessage | null {
  const msg = safeJson(raw);
  if (!isObject(msg)) return null;
  switch (msg.type) {
    case 'subscribe':
    case 'unsubscribe':
      return isSymbolList(msg.symbols) ? { type: msg.type, symbols: msg.symbols } : null;
    case 'ping':
      return typeof msg.id === 'number' ? { type: 'ping', id: msg.id } : null;
    default:
      return null;
  }
}

/** Validates server input on the client. Returns null for anything malformed. */
export function parseServerMessage(raw: string): ServerMessage | null {
  const msg = safeJson(raw);
  if (!isObject(msg)) return null;
  switch (msg.type) {
    case 'snapshot':
    case 'quotes':
      return Array.isArray(msg.quotes) && msg.quotes.every(isQuote)
        ? { type: msg.type, quotes: msg.quotes }
        : null;
    case 'pong':
      return typeof msg.id === 'number' ? { type: 'pong', id: msg.id } : null;
    case 'error':
      return typeof msg.message === 'string' ? { type: 'error', message: msg.message } : null;
    default:
      return null;
  }
}
