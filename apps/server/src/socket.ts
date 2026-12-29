import type { Server } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { createSession, type Market } from '@trading-app/market';
import { WS_PATH, type ServerMessage } from '@trading-app/shared';

const HEARTBEAT_MS = 30_000;
/** Drop updates for clients that can't keep up instead of buffering forever. */
const MAX_BUFFERED_BYTES = 1_000_000;

interface Client {
  socket: WebSocket;
  alive: boolean;
  close(): void;
}

/**
 * Node WebSocket transport. Protocol logic (subscriptions, snapshot, quotes,
 * ping) lives in @trading-app/market's session, shared with the demo backend;
 * this file adds what only a real network needs: heartbeats and backpressure.
 */
export function attachPriceSocket(server: Server, market: Market) {
  const wss = new WebSocketServer({ server, path: WS_PATH });
  const clients = new Set<Client>();

  wss.on('connection', (socket) => {
    const send = (message: ServerMessage) => {
      if (socket.readyState !== socket.OPEN) return;
      if (socket.bufferedAmount > MAX_BUFFERED_BYTES) return;
      socket.send(JSON.stringify(message));
    };
    const session = createSession(market, send);
    const client: Client = { socket, alive: true, close: () => session.close() };
    clients.add(client);

    socket.on('pong', () => (client.alive = true));
    socket.on('message', (data) => session.receive(data.toString()));
    socket.on('close', () => {
      session.close();
      clients.delete(client);
    });
  });

  // Detect half-open connections (e.g. a phone that lost signal).
  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (!client.alive) {
        client.close();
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
      clients.forEach((c) => {
        c.close();
        c.socket.terminate();
      });
      wss.close();
    },
    get clientCount() {
      return clients.size;
    },
  };
}
