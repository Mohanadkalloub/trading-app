import { networkInterfaces } from 'node:os';
import { startApp } from './app';

const port = Number(process.env.PORT ?? 4000);
const tickMs = Number(process.env.TICK_MS ?? 1000);
const latencyMs = Number(process.env.MOCK_LATENCY_MS ?? 250);

const app = await startApp({ port, tickMs, latencyMs });

const lan = Object.values(networkInterfaces())
  .flat()
  .find((i) => i && i.family === 'IPv4' && !i.internal)?.address;

console.log(`Trading App mock server running
  REST  http://localhost:${app.port}/api/stocks
  WS    ws://localhost:${app.port}/ws${lan ? `\n  LAN   http://${lan}:${app.port} (use this from a physical phone)` : ''}
  tick=${tickMs}ms latency=${latencyMs}ms`);

const shutdown = async () => {
  await app.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
