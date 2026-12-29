import type { SocketLike } from '@trading-app/core';
import { createInMemoryBackend } from '@trading-app/market';
import { BACKEND_MODE } from './config';

/**
 * The transport seams: real `fetch` + WebSocket against apps/server, or the
 * in-browser demo backend (same simulator, routes and protocol) when hosted.
 */
const demo = BACKEND_MODE === 'demo' && typeof window !== 'undefined' ? createInMemoryBackend() : null;

export const backendFetch: typeof fetch = demo ? demo.fetch : (...args) => fetch(...args);

export const createBackendSocket: ((url: string) => SocketLike) | undefined = demo
  ? () => demo.createSocket()
  : undefined;

export const isDemo = BACKEND_MODE === 'demo';
