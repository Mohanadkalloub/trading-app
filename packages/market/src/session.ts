import { parseClientMessage, type Quote, type ServerMessage } from '@trading-app/shared';
import type { Market } from './market';

export interface Session {
  /** Handle one raw message from the client. */
  receive(raw: string): void;
  /** Stop streaming to this client. */
  close(): void;
}

/**
 * One client connection's protocol logic: validates messages, tracks the
 * client's subscriptions and streams only the quotes it asked for. The
 * transport (a real WebSocket on the server, an in-memory socket in the demo)
 * just moves strings in and out.
 */
export function createSession(market: Market, send: (message: ServerMessage) => void): Session {
  const symbols = new Set<string>();

  const unsubscribe = market.onQuotes((quotes: Quote[]) => {
    if (symbols.size === 0) return;
    const relevant = quotes.filter((q) => symbols.has(q.symbol));
    if (relevant.length) send({ type: 'quotes', quotes: relevant });
  });

  return {
    receive(raw) {
      const message = parseClientMessage(raw);
      if (!message) return send({ type: 'error', message: 'Malformed message' });

      switch (message.type) {
        case 'subscribe': {
          const known = message.symbols.map((s) => s.toUpperCase()).filter((s) => market.has(s));
          known.forEach((s) => symbols.add(s));
          send({ type: 'snapshot', quotes: market.quotes(known) });
          break;
        }
        case 'unsubscribe':
          message.symbols.forEach((s) => symbols.delete(s.toUpperCase()));
          break;
        case 'ping':
          send({ type: 'pong', id: message.id });
          break;
      }
    },
    close() {
      unsubscribe();
      symbols.clear();
    },
  };
}
