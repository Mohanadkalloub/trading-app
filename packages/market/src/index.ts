/**
 * The mock market: simulator, REST routes and WebSocket session logic.
 * Used by apps/server (over real HTTP and WebSockets) and by the apps'
 * demo mode (in memory, for the hosted demo). No Node or DOM-only imports.
 */
export * from './catalog';
export * from './inMemoryBackend';
export * from './market';
export * from './routes';
export * from './session';
