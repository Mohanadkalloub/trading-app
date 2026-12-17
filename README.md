# Trading App

A small, real-time trading app: live prices over a WebSocket, historical charts from 1D to 5Y, and a
persistent watchlist.

The main deliverable is a **responsive web app (Next.js)**. The same backend and the same client logic also
power a **React Native (Expo) app**, to show the architecture holds across platforms.

![Web app: stock detail with live price and chart](docs/screenshots/web-detail.png)

| Watchlist overview                     | Inspecting the chart                                        | Phone: list                                        | Phone: detail                                          |
| -------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------ |
| ![Home](docs/screenshots/web-home.png) | ![Chart inspection](docs/screenshots/web-chart-inspect.png) | ![Phone list](docs/screenshots/web-phone-list.png) | ![Phone detail](docs/screenshots/web-phone-detail.png) |

## Run it

**Requirements:** Node 20+ (22 recommended, see `.nvmrc`) and npm 10+.

```bash
npm install
npm run server     # terminal 1 — mock backend (REST + WebSocket) on :4000
npm run web        # terminal 2 — web app on http://localhost:3000
```

Open http://localhost:3000. Resize the window to see the phone layout.

<details>
<summary><b>Optional: the React Native app</b></summary>

Install **Expo Go** on a phone, or have Android Studio / Xcode for a simulator.

```bash
npm run server     # terminal 1
npm run mobile     # terminal 2 — scan the QR code, or press a / i for a simulator
```

Phone and computer must be on the same Wi-Fi. On Windows, if the app can't reach the server, allow
**Node.js** on private networks in Windows Firewall.

</details>

### Checks

```bash
npm run verify     # prettier, typecheck, lint, unit tests (what CI runs)
npm run build      # production build of the web app
npm run e2e        # end-to-end test of that build in Chrome, desktop + phone viewports
```

Server knobs: `PORT` (4000), `TICK_MS` (1000), `MOCK_LATENCY_MS` (250, artificial REST latency so
loading states are real). The web app finds the server on the same host at port 4000; override with
`NEXT_PUBLIC_API_URL`.

## What it does

- **Stock list** — name, live price and day change, with a green/red flash on every tick. Search by symbol or
  name; switch between all stocks and your watchlist.
- **Stock detail** — live price, change over the selected range, and an area chart for 1D / 1W / 1M / 3M / 1Y /
  5Y. Hover, drag (touch) or use the **arrow keys** to inspect any point. On 1D, a dashed line marks the
  previous close. The previous range stays on screen (dimmed) while the next one loads.
- **Watchlist** — star from the list, the detail page or a watchlist card. The home page shows your
  watchlist as live cards. Persists across reloads.
- **Responsive** — master–detail side by side on desktop; one pane at a time on phones, driven by the URL,
  so back/forward and deep links (`/stocks/TSLA`) just work.
- **Light and dark themes** — follows the OS by default; the toggle in the header remembers your choice.
  No flash of the wrong theme on load.
- **Skeleton loading** — the list, detail page, chart and watchlist cards show placeholders shaped like
  the real content, so nothing jumps when data arrives.
- **Connection status** — a "Live / Reconnecting" badge. The socket reconnects on its own and pauses while
  the tab is hidden.

## Architecture

```
packages/shared   API contract: domain types, WebSocket protocol, runtime validators
packages/core     Client logic shared by web + mobile: live feed, stores, data hooks, chart maths,
                  formatting, design tokens. No react-native / expo / next imports allowed.
apps/server       Mock backend — REST for metadata & history, WebSocket for live quotes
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

**Web first, platform logic second.** Everything that isn't UI lives in `packages/core`: the socket client,
the stores, the data hooks, the chart maths. The web and mobile apps are thin UI layers over it, and inject
what differs (API URL, storage, how "app is hidden" is detected). Adding a platform means writing screens, not
re-implementing real-time logic.

**A real WebSocket server instead of an in-app mock.** The brief allowed mocking; I mocked the _data_, not the
transport. Reconnects, dropped connections, backpressure and the protocol are exercised for real, and swapping
in a real market-data provider only touches `apps/server`.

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

**Own chart over a charting library.** One area chart with inspection was ~150 lines of SVG, and its maths is
a pure, unit-tested function shared with mobile. A library becomes worth it once we need candles, volume,
indicators or zoom/pan (then: Lightweight Charts on web).

**Accessible by default.** Semantic landmarks and lists, real links for navigation (middle-click and
"open in new tab" work), `aria-pressed` stars, a keyboard-operable chart (`role="slider"` with a spoken
value), visible focus rings, and `prefers-reduced-motion` respected. No nested interactive elements.

**CSS Modules + design tokens.** Colours are defined once in `@trading-app/core` (a dark and a light palette,
with a test that keeps their keys identical) and turned into CSS custom properties, so web and mobile can't
drift apart. Theming is just swapping `data-theme` on `<html>`: no component knows which theme is active.
A tiny inline script applies the saved theme before first paint, which avoids the classic flash of the
wrong theme in server-rendered apps. No UI kit: the brief asked for a UI I'd put my name on.

**Skeletons over spinners.** Placeholders reuse each view's real layout styles, so they occupy exactly the
space of the content they stand in for (no layout shift). The watchlist waits for local storage to load
before deciding it's empty, so it never flashes "Nothing here yet" to a user who has stocks starred.

### Not done (and what I'd do next)

- Deploy: the web app on Vercel and the WebSocket server on a host that supports long-lived connections
  (Fly.io / Render), so reviewers get a link.
- Real market data provider and market hours (closed-market state).
- Accounts and a server-side watchlist with optimistic updates.
- Virtualised list and server-side search for a full exchange listing.
- Component tests (React Testing Library) and visual regression on the key screens.
- Sparklines per row, price alerts, i18n/RTL.

## Testing

| Layer      | Tool                | Covers                                                                                                      |
| ---------- | ------------------- | ----------------------------------------------------------------------------------------------------------- |
| Contract   | Vitest              | Message validation; rejects malformed/oversized input                                                       |
| Core       | Vitest              | Socket reconnect/backoff/ref-counting, store races, chart maths, persistence                                |
| Server     | Vitest              | Price model invariants, history consistency, REST + WebSocket integration                                   |
| End to end | Playwright + Chrome | Live ticks, starring, persistence, routing, ranges, mouse + keyboard chart, themes, skeletons, phone layout |
| CI         | GitHub Actions      | `npm run verify`, web build, mobile bundle, E2E on every push                                               |

## How I worked with AI

AI was used throughout, deliberately and with guardrails. The setup is committed: `CLAUDE.md` (project rules
every agent reads), skills in `.claude/skills`, `/verify` and `/review` commands, a reviewer subagent, and a
hook that formats every file the agent edits. The full write-up — the loop I used, real prompts, and a table of
what the AI got wrong and how each mistake was caught — is in **[docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md)**.

---

Market data in this app is simulated and for demonstration only.

**Mohanad Kalloub** · [kalloubmohanad1@gmail.com](mailto:kalloubmohanad1@gmail.com) · [Portfolio](https://mohanadkalloub.vercel.app/)
