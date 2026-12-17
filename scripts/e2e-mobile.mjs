// End-to-end smoke test of the React Native app, rendered through its web build
// (react-native-web) at a phone-sized viewport, against the running mock server.
// Usage: npm run build:mobile && npm run e2e:mobile
//
// This exercises the real app code (screens, stores, live feed, theming) in CI
// without a simulator. Native-only behaviour is still checked by hand in Expo Go.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const DIST = 'apps/mobile/dist';
const APP = 'http://localhost:8082';
const SHOTS = process.env.SCREENSHOTS ?? 'docs/screenshots';
const isWin = process.platform === 'win32';

const ok = (msg) => console.log(`✓ ${msg}`);
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exitCode = 1;
};

if (!existsSync(DIST)) {
  console.error('Mobile web build missing. Run: npm run build:mobile');
  process.exit(1);
}

const server = spawn('npm', ['start', '-w', '@trading-app/server'], {
  env: { ...process.env, PORT: '4000', MOCK_LATENCY_MS: '0' },
  stdio: 'ignore',
  shell: isWin,
  detached: !isWin,
});
const stopServer = () => {
  try {
    if (isWin) spawn('taskkill', ['/pid', String(server.pid), '/t', '/f']);
    else process.kill(-server.pid);
  } catch {
    // already stopped
  }
};

// Static server with SPA fallback for the exported app.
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
const phone = (colorScheme) =>
  browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme });

try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch('http://localhost:4000/health')).ok) break;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }

  const errors = [];
  const track = (page) => {
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    return page;
  };

  // ---------- Skeleton while the list loads ----------
  const page = track(await phone('dark'));
  await page.route('**/api/stocks', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goto(APP);
  await page.waitForSelector('[aria-label="Loading stocks"]', { timeout: 10_000 });
  ok('skeleton shown while stocks load');
  await page.screenshot({ path: `${SHOTS}/mobile-skeleton.png` });
  await page.waitForSelector('text=AAPL', { timeout: 15_000 });
  ok('skeleton replaced by the list');
  await page.unroute('**/api/stocks');

  // ---------- Live prices ----------
  await page.waitForSelector('text=Live', { timeout: 10_000 });
  const prices = () => page.locator('text=/^\\$[0-9,]+\\.[0-9]{2}$/').allInnerTexts();
  const before = (await prices()).join('|');
  await page.waitForTimeout(3000);
  before !== (await prices()).join('|') ? ok('prices update live') : fail('no price changed in 3s');

  // ---------- Watchlist ----------
  await page.getByLabel('Add AAPL to watchlist').click();
  await page.getByLabel('Add NVDA to watchlist').click();
  await page.screenshot({ path: `${SHOTS}/mobile-markets.png` });
  await page.getByText('Watchlist', { exact: true }).last().click();
  await page.waitForSelector('text=NVDA');
  ok('starred stocks appear in the watchlist tab');

  // ---------- Detail ----------
  // Inactive tabs stay mounted in the web build, so open the detail from the Markets tab.
  await page.getByText('Markets', { exact: true }).last().click();
  await page.getByLabel('Apple Inc., AAPL').first().click();
  await page.waitForSelector('text=Previous close');
  await page.getByRole('tab', { name: '1Y' }).click();
  await page.waitForSelector('text=1Y high');
  ok('detail screen with range switching');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${SHOTS}/mobile-detail.png` });

  // ---------- Theme ----------
  await page.goto(APP);
  await page.waitForSelector('text=AAPL');
  await page.getByLabel('Switch to light theme').click();
  await page.reload();
  await page.waitForSelector('text=AAPL');
  (await page.getByLabel('Switch to dark theme').count())
    ? ok('theme toggle persists across reload')
    : fail('theme choice not persisted');
  (await page.getByText('NVDA', { exact: true }).count())
    ? ok('watchlist persisted across reload')
    : fail('watchlist lost');

  const light = track(await phone('light'));
  await light.goto(APP);
  await light.waitForSelector('text=AAPL');
  (await light.getByLabel('Switch to dark theme').count())
    ? ok('follows the OS light theme by default')
    : fail('did not follow OS theme');
  await light.waitForTimeout(1500);
  await light.screenshot({ path: `${SHOTS}/mobile-light-markets.png` });
  await light.getByLabel('Tesla Inc., TSLA').click();
  await light.waitForSelector('text=Previous close');
  await light.waitForTimeout(1500);
  await light.screenshot({ path: `${SHOTS}/mobile-light-detail.png` });

  errors.length ? fail(`console errors: ${errors.join(' | ')}`) : ok('no console errors');
} catch (e) {
  fail(e.message);
} finally {
  await browser.close();
  web.close();
  stopServer();
}
