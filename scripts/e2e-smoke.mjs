// End-to-end smoke test of the production web build against the running mock server.
// Usage: npm run build && npm run e2e
//
// --demo (npm run e2e:demo): rebuilds the web app in demo mode and runs the same checks with
// NO mock server, the way the hosted demo (Vercel) runs: the market simulates in the browser.
//
// Uses your installed Google Chrome via playwright-core (no browser download).
// Set CHROME_PATH to point at a different Chromium binary.
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright-core';

const APP = 'http://localhost:3000';
const DEMO = process.argv.includes('--demo');
// Demo runs don't overwrite the README screenshots.
const SHOTS = process.env.SCREENSHOTS ?? (DEMO ? tmpdir() : 'docs/screenshots');
const isWin = process.platform === 'win32';

const ok = (msg) => console.log(`✓ ${msg}`);
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exitCode = 1;
};

/** Start an npm script in its own process group so we can stop it (and its children) cleanly. */
function run(args, env = {}) {
  const child = spawn('npm', args, {
    env: { ...process.env, ...env },
    stdio: 'ignore',
    shell: isWin,
    detached: !isWin,
  });
  return () => {
    try {
      if (isWin) spawn('taskkill', ['/pid', String(child.pid), '/t', '/f']);
      else process.kill(-child.pid);
    } catch {
      // already stopped
    }
  };
}

async function waitFor(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`${url} did not start within ${timeoutMs / 1000}s`);
}

if (DEMO) {
  const build = spawnSync('npm', ['run', 'build', '-w', '@trading-app/web'], {
    env: { ...process.env, NEXT_PUBLIC_BACKEND: 'demo' },
    stdio: 'inherit',
    shell: isWin,
  });
  if (build.status !== 0) process.exit(build.status ?? 1);
}

const stopServer = DEMO
  ? () => {}
  : run(['start', '-w', '@trading-app/server'], { PORT: '4000', MOCK_LATENCY_MS: '0' });
const stopWeb = run(['start', '-w', '@trading-app/web']);

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  args: ['--no-sandbox'],
});

try {
  if (!DEMO) await waitFor('http://localhost:4000/health');
  await waitFor(APP);

  // ---------- Desktop ----------
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(APP);
  await page.waitForSelector('li[data-symbol="AAPL"]', { timeout: 20_000 });
  await page.waitForSelector('text=Live', { timeout: 10_000 });
  ok('stock list rendered and socket is live');
  if (DEMO) {
    (await page.getByText('Demo', { exact: true }).isVisible())
      ? ok('demo badge shown (no server running)')
      : fail('demo badge missing');
  }

  // Any row changing proves live updates (a single symbol can legitimately sit still for a few seconds).
  const snapshot = () => page.locator('li[data-symbol] .num').allInnerTexts();
  const before = (await snapshot()).join('|');
  await page.waitForTimeout(3000);
  before !== (await snapshot()).join('|') ? ok('prices update live') : fail('no price changed in 3s');

  for (const s of ['NVDA', 'AAPL', 'TSLA']) await page.getByLabel(`Add ${s} to watchlist`).click();
  page.url() === `${APP}/` ? ok('starring does not navigate') : fail(`star click navigated to ${page.url()}`);
  await page.waitForSelector('text=Your watchlist');
  (await page.locator('main li').count()) === 3
    ? ok('watchlist overview shows 3 cards')
    : fail('watchlist cards');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/web-home.png` });

  await page.getByLabel('Apple Inc., AAPL').first().click();
  await page.waitForSelector('text=Previous close');
  page.url().endsWith('/stocks/AAPL') ? ok('detail route opened') : fail(`unexpected url ${page.url()}`);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/web-detail.png` });

  await page.getByRole('tab', { name: '1Y' }).click();
  await page.waitForSelector('text=1Y high');
  const chart = page.getByRole('slider');
  const box = await chart.boundingBox();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/web-chart-inspect.png` });
  await page.mouse.move(0, 0);

  await chart.focus();
  await page.keyboard.press('Home');
  const valuetext = await chart.getAttribute('aria-valuetext');
  /on \w{3} \d+, \d{4}/.test(valuetext ?? '')
    ? ok(`keyboard inspection works ("${valuetext}")`)
    : fail(`keyboard inspection: ${valuetext}`);

  await page.goto(APP);
  await page.waitForSelector('text=Your watchlist');
  (await page.locator('main li').count()) === 3
    ? ok('watchlist persisted across reload')
    : fail('watchlist lost after reload');

  // Theme: follows the OS by default, toggles, and remembers the choice.
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  (await theme()) === 'dark'
    ? ok('theme follows OS preference (dark)')
    : fail(`initial theme ${await theme()}`);
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  (await theme()) === 'light' ? ok('theme toggles to light') : fail('theme toggle');
  await page.goto(`${APP}/stocks/AAPL`);
  await page.waitForSelector('text=Previous close');
  (await theme()) === 'light' ? ok('theme choice persisted') : fail('theme not persisted');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/web-light.png` });
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();

  // Skeletons: slow the first chart request down and check the placeholder is shown in its place.
  // (Demo mode has no network requests to intercept, so this check needs the real server.)
  if (!DEMO) {
    const cold = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    await cold.route('**/history?range=1D', async (route) => {
      await new Promise((r) => setTimeout(r, 2000));
      await route.continue();
    });
    await cold.goto(`${APP}/stocks/AMD`);
    await cold.waitForSelector('[aria-label="Loading chart"]', { timeout: 5000 });
    ok('chart skeleton shown while history loads');
    await cold.screenshot({ path: `${SHOTS}/web-skeleton.png` });
    await cold.waitForSelector('[role="slider"]', { timeout: 10_000 });
    ok('skeleton replaced by the chart');
    await cold.close();
  }

  errors.length ? fail(`console errors: ${errors.join(' | ')}`) : ok('no console errors (desktop)');

  // ---------- Phone ----------
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
  });
  const phoneErrors = [];
  phone.on('pageerror', (e) => phoneErrors.push(String(e)));
  await phone.goto(APP);
  await phone.waitForSelector('li[data-symbol="AAPL"]');
  (await phone.locator('main').isVisible())
    ? fail('phone home should show only the list')
    : ok('phone: list-only home');
  await phone.waitForTimeout(1000);
  await phone.screenshot({ path: `${SHOTS}/web-phone-list.png` });
  await phone.getByLabel('Tesla Inc., TSLA').click();
  await phone.waitForSelector('text=Previous close');
  (await phone.locator('aside').isVisible())
    ? fail('phone detail should hide the list')
    : ok('phone: detail-only view');
  await phone.waitForTimeout(1000);
  await phone.screenshot({ path: `${SHOTS}/web-phone-detail.png` });
  await phone.getByRole('link', { name: 'All stocks' }).click();
  await phone.waitForSelector('li[data-symbol="AAPL"]');
  ok('phone: back to list');
  phoneErrors.length ? fail(`page errors (phone): ${phoneErrors.join(' | ')}`) : ok('no page errors (phone)');
} catch (e) {
  fail(e.message);
} finally {
  await browser.close();
  stopWeb();
  stopServer();
}
