import { parseServerMessage, type ClientMessage, type Quote, type Symbol } from '@trading-app/shared';

export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting';

/** The subset of the WebSocket API we rely on, so tests can inject a fake. */
export interface SocketLike {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
}

export interface PriceSocketOptions {
  url: string;
  onQuotes: (quotes: Quote[]) => void;
  onStatus?: (status: ConnectionStatus) => void;
  createSocket?: (url: string) => SocketLike;
  /** Reconnect backoff bounds. */
  minDelayMs?: number;
  maxDelayMs?: number;
  /** Ping interval; the connection is recycled if nothing arrives for two intervals. */
  heartbeatMs?: number;
  random?: () => number;
}

const OPEN = 1;

/**
 * Owns one WebSocket to the price feed.
 *
 * - Subscriptions are reference-counted: many screens can ask for the same
 *   symbol and it's only unsubscribed when the last one lets go.
 * - Reconnects with exponential backoff + jitter and replays subscriptions,
 *   since the server forgets them when a connection drops.
 * - A heartbeat detects silently dead connections (common on mobile networks).
 */
export class PriceSocket {
  private socket: SocketLike | null = null;
  private readonly refs = new Map<Symbol, number>();
  private status: ConnectionStatus = 'idle';
  private attempt = 0;
  private running = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastMessageAt = 0;
  private pingId = 0;

  private readonly createSocket: (url: string) => SocketLike;
  private readonly minDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly heartbeatMs: number;
  private readonly random: () => number;

  constructor(private readonly options: PriceSocketOptions) {
    this.createSocket = options.createSocket ?? ((url) => new WebSocket(url) as unknown as SocketLike);
    this.minDelayMs = options.minDelayMs ?? 500;
    this.maxDelayMs = options.maxDelayMs ?? 15_000;
    this.heartbeatMs = options.heartbeatMs ?? 10_000;
    this.random = options.random ?? Math.random;
  }

  get connectionStatus() {
    return this.status;
  }

  get subscribedSymbols(): Symbol[] {
    return [...this.refs.keys()];
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.attempt = 0;
    this.connect();
  }

  stop() {
    this.running = false;
    this.clearTimers();
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
    this.setStatus('idle');
  }

  /** Subscribe to symbols; returns a function that releases them. */
  subscribe(symbols: Symbol[]): () => void {
    const added = [];
    for (const symbol of new Set(symbols)) {
      const count = this.refs.get(symbol) ?? 0;
      this.refs.set(symbol, count + 1);
      if (count === 0) added.push(symbol);
    }
    if (added.length) this.send({ type: 'subscribe', symbols: added });

    let released = false;
    return () => {
      if (released) return;
      released = true;
      const removed = [];
      for (const symbol of new Set(symbols)) {
        const count = this.refs.get(symbol) ?? 0;
        if (count <= 1) {
          this.refs.delete(symbol);
          removed.push(symbol);
        } else {
          this.refs.set(symbol, count - 1);
        }
      }
      if (removed.length) this.send({ type: 'unsubscribe', symbols: removed });
    };
  }

  private connect() {
    this.setStatus(this.attempt === 0 ? 'connecting' : 'reconnecting');
    const socket = this.createSocket(this.options.url);
    this.socket = socket;

    socket.onopen = () => {
      this.attempt = 0;
      this.lastMessageAt = Date.now();
      this.setStatus('open');
      if (this.refs.size) this.send({ type: 'subscribe', symbols: this.subscribedSymbols });
      this.startHeartbeat();
    };

    socket.onmessage = (event) => {
      this.lastMessageAt = Date.now();
      if (typeof event.data !== 'string') return;
      const message = parseServerMessage(event.data);
      if (!message) return;
      if (message.type === 'snapshot' || message.type === 'quotes') {
        if (message.quotes.length) this.options.onQuotes(message.quotes);
      }
    };

    // onerror is always followed by onclose; reconnect logic lives there.
    socket.onerror = () => undefined;
    socket.onclose = () => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.clearTimers();
      if (this.running) this.scheduleReconnect();
    };
  }

  private scheduleReconnect() {
    this.attempt += 1;
    this.setStatus('reconnecting');
    const exp = Math.min(this.maxDelayMs, this.minDelayMs * 2 ** (this.attempt - 1));
    const delay = exp / 2 + (this.random() * exp) / 2; // "equal jitter"
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.running) this.connect();
    }, delay);
  }

  private startHeartbeat() {
    this.heartbeatTimer = setInterval(() => {
      if (Date.now() - this.lastMessageAt > this.heartbeatMs * 2) {
        // Looks dead: force a close so onclose triggers a reconnect.
        this.socket?.close();
        return;
      }
      this.send({ type: 'ping', id: ++this.pingId });
    }, this.heartbeatMs);
  }

  private send(message: ClientMessage) {
    if (this.socket?.readyState === OPEN) this.socket.send(JSON.stringify(message));
    // Otherwise it will be replayed from `refs` on the next open.
  }

  private clearTimers() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.reconnectTimer = null;
    this.heartbeatTimer = null;
  }

  private setStatus(status: ConnectionStatus) {
    if (status === this.status) return;
    this.status = status;
    this.options.onStatus?.(status);
  }
}
