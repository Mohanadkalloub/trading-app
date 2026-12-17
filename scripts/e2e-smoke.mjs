// End-to-end smoke test of the exported web build against the running mock server.
// Usage: npm run e2e   (starts the server and a static file server itself)
//
// Uses your installed Google Chrome (playwright-core, no browser download).
// Set CHROME_PATH to point at a different Chromium binary.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const DIST = 'apps/mobile/dist';
const SHOTS = process.env.SCREENSHOTS ?? 'docs/screenshots';
const APP = 'http://localhost:8082';

const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exitCode = 1;
};
const ok = (msg) => console.log(`✓ ${msg}`);

// 1. Mock backend
const server = spawn('npm', ['start', '-w', '@ticker/server'], {
  env: { ...process.env, PORT: '4000', MOCK_LATENCY_MS: '0' },
  stdio: 'ignore',
  shell: process.platform === 'win32',
  detached: process.platform !== 'win32', // own process group, so we can stop npm *and* tsx
});
const stopServer = () => {
  try {
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(server.pid), '/t', '/f']);
    else process.kill(-server.pid);
  } catch {
    // already gone
  }
};

// 2. Static server for the exported web build (SPA fallback to index.html)
if (!existsSync(DIST)) {
  console.error(`Build missing. Run: npm run build:web`);
  process.exit(1);
}
const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf', '.png': 'image/png' };
const web = createServer((req, res) => {
  let file = join(DIST, decodeURIComponent(req.url.split('?')[0]));
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(8082);

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  args: ['--no-sandbox'],
});

try {
  await new Promise((r) => setTimeout(r, 2500));
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto(APP);
  await page.waitForSelector('text=AAPL', { timeout: 20_000 });
  await page.waitForSelector('text=Live', { timeout: 10_000 });
  ok('stock list rendered and socket is live');

  const firstPrice = () => page.locator('text=/\\$[0-9,]+\\.[0-9]{2}/').first().innerText();
  const prices = new Set();
  for (let i = 0; i < 8; i++) {
    prices.add(await firstPrice());
    await page.waitForTimeout(1000);
  }
  prices.size > 1 ? ok(`prices update live (${[...prices].join(' → ')})`) : fail('prices did not change');
  await page.screenshot({ path: `${SHOTS}/markets.png` });

  await page.getByLabel('Add AAPL to watchlist').click();
  await page.getByLabel('Add NVDA to watchlist').click();
  page.url() === `${APP}/` ? ok('starring does not navigate') : fail(`star click navigated to ${page.url()}`);

  await page.getByText('Watchlist', { exact: true }).last().click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${SHOTS}/watchlist.png` });

  await page.getByLabel('Apple Inc., AAPL').last().click();
  await page.waitForSelector('text=Previous close');
  await page.waitForTimeout(2000);
  ok('detail screen opened');
  await page.screenshot({ path: `${SHOTS}/detail-1d.png` });

  await page.getByRole('tab', { name: '1Y' }).click();
  await page.waitForSelector('text=1Y high');
  const chart = await page.getByLabel(/Price chart/).boundingBox();
  await page.mouse.move(chart.x + chart.width * 0.35, chart.y + 100);
  await page.mouse.down();
  await page.mouse.move(chart.x + chart.width * 0.4, chart.y + 100);
  await page.screenshot({ path: `${SHOTS}/detail-1y-scrub.png` });
  await page.mouse.up();
  ok('range switch and chart scrubbing');

  await page.goto(`${APP}/watchlist`);
  await page.waitForTimeout(2000);
  (await page.getByText('NVDA', { exact: true }).count())
    ? ok('watchlist persisted across reload')
    : fail('watchlist lost after reload');

  errors.length ? fail(`page errors: ${errors.join(' | ')}`) : ok('no page errors');
} catch (e) {
  fail(e.message);
} finally {
  await browser.close();
  web.close();
  stopServer();
}
