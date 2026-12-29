# Trading App

A small, real-time trading app: live prices over a WebSocket, historical charts from 1D to 5Y, and a
persistent watchlist.

It is **cross-platform**: a **React Native (Expo) app** for iOS and Android, and a **responsive web app
(Next.js)**. Both are thin UI layers over one shared core (live feed, stores, data hooks, chart maths), so the
real-time logic is written once.

**Live demo (web): https://trading-app-gilt-pi.vercel.app/**

The hosted demo runs the market simulator inside the
browser (see [Hosted demo](#hosted-demo-no-server)); run it locally for the real WebSocket server.

| Mobile: markets (dark)                          | Mobile: detail (dark)                         | Mobile: markets (light)                                     | Mobile: detail (light)                                    | Mobile: loading                                   |
| ----------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------- |
| ![Markets](docs/screenshots/mobile-markets.png) | ![Detail](docs/screenshots/mobile-detail.png) | ![Markets light](docs/screenshots/mobile-light-markets.png) | ![Detail light](docs/screenshots/mobile-light-detail.png) | ![Skeleton](docs/screenshots/mobile-skeleton.png) |

![Web app: stock detail with live price and chart](docs/screenshots/web-detail.png)

| Web: light theme                               | Web: watchlist overview                | Web: inspecting the chart                                   | Web: loading skeleton                          |
| ---------------------------------------------- | -------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| ![Light theme](docs/screenshots/web-light.png) | ![Home](docs/screenshots/web-home.png) | ![Chart inspection](docs/screenshots/web-chart-inspect.png) | ![Skeleton](docs/screenshots/web-skeleton.png) |

## Run it

**Requirements:** Node 20+ (22 recommended, see `.nvmrc`) and npm 10+.

```bash
npm install
npm run server     # terminal 1 — mock backend (REST + WebSocket) on :4000. Keep it running.
```

### Mobile app (React Native)

```bash
npm run mobile     # terminal 2 — Expo dev server
```

- **On your phone:** install **Expo Go**, then scan the QR code (Camera app on iOS, Expo Go on Android).
  Phone and computer must be on the same Wi-Fi; the app finds the server through the Metro host address.
- **Simulator / emulator:** press `i` (iOS, needs Xcode) or `a` (Android, needs Android Studio).

On Windows, if the app says it can't reach the server, allow **Node.js** on private networks in Windows
Firewall. To point at another server: `EXPO_PUBLIC_API_URL=http://<ip>:4000 npm run mobile`.

### Web app (Next.js)

```bash
npm run web        # terminal 2 (or 3) — http://localhost:3000
```

Resize the window to see the phone layout. To point at another server, set `NEXT_PUBLIC_API_URL`.

### Checks

```bash
npm run verify                              # prettier, typecheck, lint, unit tests (what CI runs)
npm run build:mobile && npm run e2e:mobile  # React Native app, end to end, phone viewport, both themes
npm run build && npm run e2e                # web app, end to end, desktop + phone viewports
npm run e2e:demo                            # web app in demo mode, same checks with no server running
```

Server knobs: `PORT` (4000), `TICK_MS` (1000), `MOCK_LATENCY_MS` (250, artificial REST latency so
loading states are real).

### Hosted demo (no server)

Static hosts like Vercel can't keep a WebSocket server running, so the web app has a **demo mode**: the same
market simulator, REST routes and WebSocket protocol run in the browser, plugged in through the two
transport seams the client already has (`fetch` for REST, `createSocket` for the live feed). Everything above
the transport (PriceSocket, stores, queries, UI) is the same code as against the real server, and a
**Demo** badge says so.

- Mode is automatic: `localhost` / LAN addresses use the server, any other host uses demo mode.
- Force it with `NEXT_PUBLIC_BACKEND=demo|server` or `?backend=demo` in the URL.
- Deploying on Vercel: import the repo, set **Root Directory** to `apps/web`, keep the Next.js preset.

## What it does

Both apps:

- **Stock list** — name, live price and day change, with a green/red flash on every tick. Search by symbol or
  name.
- **Stock detail** — live price, change over the selected range, and an area chart for 1D / 1W / 1M / 3M / 1Y /
  5Y. Drag across the chart to inspect any point. On 1D, a dashed line marks the previous close.
- **Watchlist** — star a stock from the list or its detail screen; starred stocks get their own tab and
  persist across restarts.
- **Light and dark themes** — follow the phone/OS setting by default; the toggle in the header remembers an
  explicit choice.
- **Skeleton loading** — placeholders shaped like the real content, so nothing jumps when data arrives.
- **Connection status** — a "Live / Reconnecting" badge. The socket reconnects on its own and pauses while
  the app is in the background (or the browser tab is hidden).

Platform-specific touches:

- **Mobile:** haptic feedback on starring, pull to refresh, native stack navigation, status bar follows the theme.
- **Web:** master–detail layout on desktop, one pane at a time on phones (URL-driven, so deep links like
  `/stocks/TSLA` work), keyboard-operable chart (arrow keys), watchlist overview as live cards.

## Architecture

```
packages/shared   API contract: domain types, WebSocket protocol, runtime validators
packages/core     Client logic shared by web + mobile: live feed, stores, data hooks, chart maths,
                  formatting, design tokens. No react-native / expo / next imports allowed.
packages/market   Market simulator + REST routes + WebSocket session logic, runtime-agnostic.
                  Served over the network by apps/server, or in-memory for the hosted demo.
apps/server       Mock backend — Node transport (HTTP, ws, heartbeats) around packages/market
apps/web          Next.js App Router app (the main deliverable)
apps/mobile       Expo Router app (same backend, same core)
```

```
                 REST  /api/stocks, /api/stocks/:symbol/history?range=1Y
  ┌──────────────┐ ─────────────────────────────────────────────▶ ┌───────────┐
  │ web / mobile │      WS /ws  subscribe → snapshot → quotes…      │  Server   │
  │  (UI only)   │ ◀═════════════════════════════════════════════▶ │  market   │
  └──────┬───────┘                                                 │ simulator │
         │ uses                                                    └───────────┘
  ┌──────▼──────────────────────────────────────────────┐
  │ @trading-app/core  PriceSocket · quotes store · queries  │
  │               watchlist store · chart geometry      │
  └──────┬──────────────────────────────────────────────┘
         │ uses
  ┌──────▼────────┐
  │ @trading-app/shared│  types + protocol + validators (also used by the server)
  └───────────────┘
```

### WebSocket protocol

```ts
// client → server
{ type: 'subscribe',   symbols: ['AAPL', 'MSFT'] }
{ type: 'unsubscribe', symbols: ['MSFT'] }
{ type: 'ping', id: 1 }
// server → client
{ type: 'snapshot', quotes: Quote[] }   // immediately after subscribe
{ type: 'quotes',   quotes: Quote[] }   // batched per tick, only subscribed symbols
{ type: 'pong', id: 1 }
{ type: 'error', message }
```

## Decisions and trade-offs

**One core, two thin apps.** Everything
that isn't UI lives in `packages/core`: the socket client, the stores, the data hooks, the chart maths, the
theme tokens. The mobile and web apps are thin UI layers over it and inject what differs (API URL, storage,
how "app is hidden" is detected). Adding a platform means writing screens, not re-implementing real-time logic.

**A real WebSocket server instead of an in-app mock.** The brief allowed mocking; I mocked the _data_, not the
transport. Reconnects, dropped connections, backpressure and the protocol are exercised for real, and swapping
in a real market-data provider only touches `apps/server`.

**A hosted demo without forking the logic.** A shareable link needed hosting, and serverless platforms can't
hold WebSocket connections. Rather than a separate "fake" code path, the simulator, routes and protocol
session moved into `packages/market`, which `apps/server` serves over the network and the web app can run
in-memory. The client already took `fetch` and the socket factory as injected dependencies, so demo mode is a
transport swap: the same PriceSocket, stores and UI run against it, and the same E2E suite passes in both
modes. Locally and in development the real server is still the default.

**A shared contract package.** Types and message validators in `packages/shared` are used by both sides, so a
shape change breaks the compile on both ends until they agree. Every network message is also validated at
runtime — TypeScript types don't protect you from a bad payload.

**Subscriptions follow the screen.** The list subscribes only to rows in view (IntersectionObserver on web,
`onViewableItemsChanged` on mobile). `PriceSocket` ref-counts, so the list, the watchlist cards and the detail
page asking for AAPL share one subscription. With 20 mock stocks it's overkill; with thousands it's what keeps
the browser and the server healthy.

**Re-render budget: one tick, one row.** Quotes live in a store keyed by symbol and each row reads its own
quote through a per-symbol selector. The store only replaces objects that changed and ignores quotes older
than the one it has, so a slow REST response can't overwrite a newer socket price.

**The right tool for each kind of state.** Request/response data → TanStack Query (cache, retries,
`keepPreviousData` so switching ranges doesn't flash a spinner). Streaming data → a small Zustand store fed by
the socket. User data → a persisted Zustand store (localStorage on web, AsyncStorage on mobile).

**Server components where they help, client components where it's live.** The shell and routes are rendered
by Next; everything that streams is a client component. The watchlist rehydrates after mount so server and
client render the same HTML (no hydration mismatch).

**Resilient connection.** Exponential backoff with jitter (no thundering herd after a server restart),
subscriptions replayed after reconnect, a heartbeat to detect half-open sockets, and pause/resume when the
tab is hidden. The server pings clients too and drops slow consumers rather than buffering unbounded data.

**Believable mock data.** Prices follow geometric Brownian motion (moves proportional to price, never
negative). History is generated backwards from the live price, so the chart always ends exactly where the
ticker is. It's seeded per symbol/range/time bucket, so it's stable between requests, and the 1D series
starts at the previous close, so the chart agrees with the day's change.

**Expo for mobile.** Expo Router gives file-based, typed navigation; Expo Go means a reviewer can run the
app on a real phone in a minute, with no Xcode or Android Studio. Nothing here needs custom native code, so
a development build isn't required.

**Own chart over a charting library.** One area chart with inspection was ~150 lines of SVG, and its maths is
a pure, unit-tested function shared with mobile. A library becomes worth it once we need candles, volume,
indicators or zoom/pan (then: Lightweight Charts on web).

**Accessible by default.** Semantic landmarks and lists, real links for navigation (middle-click and
"open in new tab" work), `aria-pressed` stars, a keyboard-operable chart (`role="slider"` with a spoken
value), visible focus rings, and `prefers-reduced-motion` respected. No nested interactive elements.

**One set of design tokens, two styling systems.** Colours are defined once in `@trading-app/core` (a dark
and a light palette, with a test that keeps their keys identical), so web and mobile can't drift apart.
On mobile, a small `createStyles(colors => StyleSheet.create(...))` helper builds each component's styles
once per theme and caches them, so a theme switch swaps style sheets instead of rebuilding them on every
render. On web, the same tokens become CSS custom properties and theming is just swapping `data-theme` on
`<html>`; a tiny inline script applies the saved theme before first paint, avoiding the classic flash of
the wrong theme in server-rendered apps. No UI kit: the brief asked for a UI I'd put my name on.

**Skeletons over spinners.** Placeholders match each view's real layout (same row height, same chart height,
even the search bar), so nothing shifts when data arrives. On mobile they pulse on the native driver and stay
still when "reduce motion" is on. The watchlist waits for storage to load before deciding it's empty, so it
never flashes "Nothing here yet" to a user who has stocks starred.

### Not done (and what I'd do next)

- Deploy: the WebSocket server on a host that supports long-lived connections (Fly.io / Render), the web app
  on Vercel, and an EAS preview build of the mobile app, so reviewers get links instead of setup steps.
- Mobile component tests with React Native Testing Library, and a Maestro flow on a real device.
- Real market data provider and market hours (closed-market state).
- Accounts and a server-side watchlist with optimistic updates.
- Virtualised list and server-side search for a full exchange listing.
- Component tests (React Testing Library) and visual regression on the key screens.
- Sparklines per row, price alerts, i18n/RTL.

## Testing

| Layer      | Tool                | Covers                                                                                                                                       |
| ---------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Contract   | Vitest              | Message validation; rejects malformed/oversized input                                                                                        |
| Core       | Vitest              | Socket reconnect/backoff/ref-counting, store races, chart maths, persistence                                                                 |
| Server     | Vitest              | Price model invariants, history consistency, REST + WebSocket integration                                                                    |
| E2E mobile | Playwright + Chrome | The React Native app via react-native-web at phone size: skeleton, live ticks, watchlist, detail, ranges, theme follows OS + toggle persists |
| E2E web    | Playwright + Chrome | Live ticks, starring, persistence, routing, ranges, mouse + keyboard chart, themes, skeletons, phone layout                                  |
| CI         | GitHub Actions      | `npm run verify`, both builds and both E2E suites on every push                                                                              |

## How I worked with AI

AI was used throughout, deliberately and with guardrails. The setup is committed: `CLAUDE.md` (project rules
every agent reads), skills in `.claude/skills`, `/verify` and `/review` commands, a reviewer subagent, and a
hook that formats every file the agent edits. The full write-up — the loop I used, real prompts, and a table of
what the AI got wrong and how each mistake was caught — is in **[docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md)**.

---

Market data in this app is simulated and for demonstration only.

**Mohanad Kalloub** · [kalloubmohanad1@gmail.com](mailto:kalloubmohanad1@gmail.com) · [Portfolio](https://mohanadkalloub.vercel.app/)
