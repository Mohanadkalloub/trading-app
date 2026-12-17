import type { Server } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { parseClientMessage, WS_PATH, type Quote, type ServerMessage } from '@trading-app/shared';
import type { Market } from './market';

const HEARTBEAT_MS = 30_000;
/** Drop updates for clients that can't keep up instead of buffering forever. */
const MAX_BUFFERED_BYTES = 1_000_000;

interface Client {
  socket: WebSocket;
  symbols: Set<string>;
  alive: boolean;
}

export function attachPriceSocket(server: Server, market: Market) {
  const wss = new WebSocketServer({ server, path: WS_PATH });
  const clients = new Set<Client>();

  const send = (client: Client, message: ServerMessage) => {
    if (client.socket.readyState !== client.socket.OPEN) return;
    if (client.socket.bufferedAmount > MAX_BUFFERED_BYTES) return;
    client.socket.send(JSON.stringify(message));
  };

  wss.on('connection', (socket) => {
    const client: Client = { socket, symbols: new Set(), alive: true };
    clients.add(client);

    socket.on('pong', () => (client.alive = true));
    socket.on('close', () => clients.delete(client));
    socket.on('message', (data) => {
      const message = parseClientMessage(data.toString());
      if (!message) return send(client, { type: 'error', message: 'Malformed message' });

      switch (message.type) {
        case 'subscribe': {
          const known = message.symbols.map((s) => s.toUpperCase()).filter((s) => market.has(s));
          known.forEach((s) => client.symbols.add(s));
          send(client, { type: 'snapshot', quotes: market.quotes(known) });
          break;
        }
        case 'unsubscribe':
          message.symbols.forEach((s) => client.symbols.delete(s.toUpperCase()));
          break;
        case 'ping':
          send(client, { type: 'pong', id: message.id });
          break;
      }
    });
  });

  const unsubscribe = market.onQuotes((quotes: Quote[]) => {
    for (const client of clients) {
      if (client.symbols.size === 0) continue;
      const relevant = quotes.filter((q) => client.symbols.has(q.symbol));
      if (relevant.length) send(client, { type: 'quotes', quotes: relevant });
    }
  });

  // Detect half-open connections (e.g. a phone that lost signal).
  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (!client.alive) {
        client.socket.terminate();
        clients.delete(client);
        continue;
      }
      client.alive = false;
      client.socket.ping();
    }
  }, HEARTBEAT_MS);

  return {
    close() {
      clearInterval(heartbeat);
      unsubscribe();
      clients.forEach((c) => c.socket.terminate());
      wss.close();
    },
    get clientCount() {
      return clients.size;
    },
  };
}
