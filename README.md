# Ticker

A small, real-time stock tracking app: live prices over a WebSocket, historical charts from 1D to 5Y,
and a persistent watchlist. Built with Expo (iOS, Android and web) and a Node mock backend that
behaves like a real one.

| Markets                                  | Watchlist                                    | Detail (1D)                               | Scrubbing the 1Y chart                         |
| ---------------------------------------- | -------------------------------------------- | ----------------------------------------- | ---------------------------------------------- |
| ![Markets](docs/screenshots/markets.png) | ![Watchlist](docs/screenshots/watchlist.png) | ![Detail](docs/screenshots/detail-1d.png) | ![Scrub](docs/screenshots/detail-1y-scrub.png) |

## Run it

**Requirements:** Node 20+ (22 recommended, see `.nvmrc`), npm 10+. To run on a phone, install
**Expo Go** from the App Store / Play Store. Nothing else.

```bash
npm install
npm run server     # terminal 1 — mock backend on :4000
npm run mobile     # terminal 2 — Expo dev server (QR code + key shortcuts)
```

Use two terminals: Expo needs its own interactive terminal for the QR code and the `a` / `i` / `w`
shortcuts. Then:

- **Phone:** scan the QR code with Expo Go (Android) or the Camera app (iOS). Phone and computer must be on
  the same Wi-Fi. The app finds the server automatically through the Metro host address.
- **Android emulator / iOS simulator:** press `a` or `i` in terminal 2 (Android Studio / Xcode required).
- **Browser only:** `npm run web` starts both in one terminal and serves the app at http://localhost:8081.

On Windows, if the app says it can't reach the server, allow **Node.js** on private networks in
Windows Firewall.

If your network blocks LAN traffic, point the app at the server explicitly:
`EXPO_PUBLIC_API_URL=http://<your-ip>:4000 npm run mobile`.

### Checks

```bash
npm run verify     # prettier, typecheck, lint, unit tests (what CI runs)
npm run build:web  # export the web build
npm run e2e        # end-to-end smoke test of the web build in Chrome against the live server
```

Server knobs: `PORT` (4000), `TICK_MS` (1000), `MOCK_LATENCY_MS` (250, artificial REST latency so
loading states are real).

## What it does

- **Stock list** — 20 stocks with name, live price, day change and a green/red flash on every tick. Search by
  symbol or name. Pull to refresh.
- **Stock detail** — live price, change for the selected range, an area chart for 1D / 1W / 1M / 3M / 1Y / 5Y
  with touch-and-drag scrubbing (shows the price and date under your finger), previous close and range
  high/low. On 1D, a dashed line marks the previous close.
- **Watchlist** — star from the list, the detail header or the watchlist itself. Persists across restarts.
- **Connection status** — a "Live / Reconnecting" badge; the socket reconnects on its own and pauses
  while the app is in the background.

## Architecture

```
packages/shared   The API contract: domain types, the WebSocket protocol, runtime validators
apps/server       Mock backend — REST for metadata & history, WebSocket for live quotes
apps/mobile       Expo Router app
  src/app/          routes only (thin screens)
  src/features/     live/ stocks/ chart/ watchlist/ — each owns its state, UI and tests
  src/ui/           theme and feature-agnostic primitives
```

```
              REST  /api/stocks, /api/stocks/:symbol/history?range=1Y
  ┌────────┐ ───────────────────────────────────────────────▶ ┌───────────┐
  │  App   │      WS /ws  subscribe → snapshot → quotes…       │  Server   │
  │        │ ◀═══════════════════════════════════════════════▶ │  Market   │
  └────────┘                                                   │ simulator │
   TanStack Query (REST)   Zustand quotes store (WS)           └───────────┘
   Zustand + AsyncStorage (watchlist)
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

**A real WebSocket server instead of an in-app mock.** The brief allowed mocking; I mocked the _data_,
not the transport. That means reconnects, dropped connections, backpressure and the protocol are exercised
for real, and swapping in a real market-data provider only touches `apps/server`.

**A shared contract package.** Types and message validators live in `packages/shared`, used by both sides.
Changing a shape breaks the compile on both ends until they agree. Every message from the network is
validated at runtime too — TypeScript types don't protect you from a bad payload.

**Subscriptions follow the screen.** The list subscribes only to rows currently visible
(`onViewableItemsChanged`); the detail screen subscribes to its one symbol. `PriceSocket` ref-counts, so
two screens asking for AAPL share one subscription. With 20 mock stocks this is overkill; with thousands
it's what keeps the phone and the server alive.

**Re-render budget: one tick, one row.** Live quotes live in a Zustand store keyed by symbol and each row
reads its own quote with a per-symbol selector. The store only replaces objects that changed and ignores
quotes older than what it has (so a slow REST response can't overwrite a newer socket price).

**The right tool for each kind of state.**
REST data → TanStack Query (caching, retries, `keepPreviousData` so switching ranges doesn't flash a
spinner). Streaming data → a small store fed by the socket. User data → a persisted store. Mixing these
into one global store is the usual way these apps get hard to change.

**Resilient connection.** Exponential backoff with jitter (no thundering herd when a server restarts),
subscriptions replayed after reconnect, an app-level heartbeat to detect half-open sockets (common on
mobile networks), disconnect in the background and reconnect in the foreground. The server also pings
clients and drops slow consumers rather than buffering unbounded data.

**Believable mock data.** Prices follow geometric Brownian motion (moves proportional to price, never
negative). History is generated backwards from the live price, so the chart always ends exactly where the
ticker is. It's seeded per symbol/range/time-bucket, so it's stable between requests, and the 1D series
starts at the previous close, so the chart agrees with the day's change.

**Watchlist is on the device.** There are no user accounts, so the watchlist is persisted locally. The store
is the only place that knows that; replacing it with an API-backed optimistic cache wouldn't touch any
component.

**Own chart over a chart library.** One chart type with scrubbing was ~100 lines on `react-native-svg`, runs
in Expo Go and on web, and its maths is a pure function with unit tests. A charting library would be the
right call once we need candles, volume, indicators or 60fps gestures (then: `victory-native` on Skia +
Reanimated + Gesture Handler, which needs a development build).

**Expo + Expo Router.** Fastest path to iOS, Android and web from one codebase, file-based routing with
typed routes, and nobody needs Xcode or Android Studio to run it.

**Dark, number-first UI.** Tabular digits so prices don't jitter, colour reserved for direction, a live
status badge, and real loading / error / empty states on every screen.

### Not done (and what I'd do next)

- Real market data provider + market hours (closed-market state, pre/after-hours).
- Accounts and a server-side watchlist with optimistic updates.
- Virtualise and server-side search for a full exchange listing.
- Component tests with React Native Testing Library and a Maestro flow on real devices.
- Sparkline per row, price alerts, and i18n/RTL.
- Error reporting (Sentry) and analytics.

## Testing

| Layer      | Tool                | Covers                                                                    |
| ---------- | ------------------- | ------------------------------------------------------------------------- |
| Contract   | Vitest              | Message validation, rejects malformed/oversized input                     |
| Server     | Vitest              | Price model invariants, history consistency, REST + WebSocket integration |
| App logic  | Jest (jest-expo)    | Socket reconnect/backoff/ref-counting, store race handling, chart maths   |
| End to end | Playwright + Chrome | Live ticks, starring, persistence, navigation, ranges, scrubbing          |
| CI         | GitHub Actions      | `npm run verify` + web export on every push                               |

## How I worked with AI

AI was used throughout, deliberately and with guardrails. The setup is committed: `CLAUDE.md` (project
rules every agent reads), skills in `.claude/skills`, `/verify` and `/review` commands, a reviewer
subagent, and a hook that formats every file the agent edits. The full write-up — the loop I used, real
prompts, and a table of what the AI got wrong and how each mistake was caught — is in
**[docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md)**.

---

Market data in this app is simulated and for demonstration only.
