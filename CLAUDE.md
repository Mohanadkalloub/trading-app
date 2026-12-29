# Trading App — project memory for AI agents

Read this before changing anything. It is the contract between humans and agents working in this repo.
(`AGENTS.md` points here so Cursor, Codex and other tools get the same rules.)

## What this is

A live stock-tracking app: a stock list with streaming prices, a detail screen with a historical chart
(1D → 5Y), and a persistent watchlist. Mock backend, real protocol. Cross-platform: the React Native app is
the primary deliverable and the web app shares the same core.

```
packages/shared   API contract: domain types + WebSocket protocol + runtime validators
packages/core     Client logic shared by web + mobile (feed, stores, queries, chart maths, tokens)
packages/market   Market simulator, REST routes, WS session logic + in-memory backend (hosted demo)
apps/server       Node transport around packages/market: HTTP + WebSocket (heartbeat, backpressure)
apps/web          Next.js 16 App Router
apps/mobile       Expo SDK 58 / React Native app (primary deliverable)
```

## Commands (run from the repo root)

| Task                                   | Command                                             |
| -------------------------------------- | --------------------------------------------------- |
| Backend (always, in its own terminal)  | `npm run server`                                    |
| Web app (http://localhost:3000)        | `npm run web`                                       |
| Mobile app (Expo, own terminal)        | `npm run mobile`                                    |
| Everything CI runs                     | `npm run verify`                                    |
| End-to-end, mobile app                 | `npm run build:mobile && npm run e2e:mobile`        |
| End-to-end, web app                    | `npm run build && npm run e2e`                      |
| End-to-end, web demo mode (no server)  | `npm run e2e:demo`                                  |
| Tests for one workspace                | `npm test -w @trading-app/core` (or server, shared) |
| Add an Expo/native dependency          | `cd apps/mobile && npx expo install <pkg>`          |
| Next.js docs for the installed version | `node_modules/next/dist/docs/`                      |

## Definition of done

A change is done when **`npm run verify` passes** (format, typecheck, lint, tests) and:

- New logic has a unit test next to it (`*.test.ts`). Pure logic is extracted so it can be tested without rendering.
- A contract change starts in `packages/shared` and is reflected on both sides in the same change.
- UI changes were looked at (`npm run web`, and a simulator for mobile) — not just compiled.
  Both E2E suites (`e2e:mobile`, `e2e`) must pass.
- No new dependency without a one-line justification in the PR description.

## Architecture rules

1. **`packages/shared` is the single source of truth** for anything that crosses the network.
   Never redeclare a `Quote`, `Stock`, `Range` or message shape in the app or server.
2. **Validate at the boundary.** Untrusted input (socket messages on either side, REST query params) goes
   through `parseClientMessage` / `parseServerMessage` / `isRange`. Malformed input is dropped, never thrown.
3. **Server state vs client state are separate tools.**
   - Request/response data (stock metadata, history) → TanStack Query, keys from `stockKeys`.
   - Streaming quotes → `useQuotesStore` (Zustand), written only by `PriceSocket` and REST seeding.
   - User state (watchlist) → persisted Zustand store.
4. **Live data is subscribed, not global.** Components call `useLiveSubscription(symbols)` for what they
   show; `PriceSocket` ref-counts. Lists subscribe to _visible rows only_.
5. **Re-render budget:** a price tick must re-render only the components showing that symbol. Read quotes
   with the per-symbol selector `useQuote(symbol)`; never select the whole `quotes` map in a component.
6. **Logic in `packages/core`, UI in the apps.** Anything that isn't rendering (socket, stores, data
   hooks, maths, formatting, tokens) goes in core with a Vitest test. Core must not import react-native,
   expo or next; platform differences (URL, storage, lifecycle) are injected by the app.
7. **Routes are thin.** `src/app/` (both apps) only composes components. In `apps/web`, anything that
   streams is a client component; server components must import tokens via `@trading-app/core/tokens`,
   never the `@trading-app/core` barrel (it contains client-only React code).

## Code conventions

- TypeScript strict + `noUncheckedIndexedAccess`. No `any`; prefer `unknown` + a guard.
- Colours come from `@trading-app/core` tokens (web: `var(--color-*)` CSS properties; mobile: `src/ui/theme.ts`).
  No hex codes in components. Every token must exist in both `darkColors` and `lightColors` (a test enforces it).
- Web components never branch on the theme: use CSS variables. In SVG, apply them via `style`
  (`style={{ stroke: 'var(--color-up)' }}`), because presentation attributes don't resolve `var()`.
- Mobile styles are themed: `const useStyles = createStyles((colors) => StyleSheet.create({...}))` from
  `src/ui/theme.ts`, then `const styles = useStyles()` in the component. Inline colours come from
  `useColors()`. Never import a static palette in a component, or it won't follow the theme.
- Loading states use skeletons built from the view's own layout (web: `components/skeletons.tsx`;
  mobile: `src/ui/skeletons.tsx`),
  not spinners, so nothing shifts when data arrives.
- Every screen handles loading, error and empty via `<StateView>`.
- Accessibility: web uses semantic HTML, real links for navigation, `aria-*` on custom controls and keyboard
  support for anything you can do with a pointer; mobile uses `accessibilityRole` / `accessibilityLabel`.
- Web styles: CSS Modules next to the component. No inline styles except for computed values.
- The React Compiler lint rules are on: don't read `ref.current` during render.
- Comments explain _why_, not _what_.

## Gotchas we already hit (don't rediscover them)

- **Expo SDK 58 / RN 0.88** — APIs move every SDK. Check `apps/mobile/AGENTS.md` and the versioned Expo
  docs before using an Expo API from memory. `Tabs` now comes from `expo-router/js-tabs`.
- **TypeScript 6 defaults `types` to `[]`.** Ambient types (`jest`, `node`) must be listed in tsconfig.
- **`ViewToken` is now `ListViewToken`** in react-native's types.
- **`<Link asChild>` + a function `style` loses the style on web**, and nests the row's star button
  inside an anchor. Rows use `Pressable` + `router.push` instead.
- **No nested pressables.** A button inside a button renders `<button>` in `<button>` on web (a dev-mode
  error) and confuses screen readers. Put secondary actions (the star) _beside_ the row's pressable.
- **Don't run Expo under `concurrently`.** It loses its TTY: no QR code and no `a`/`i` shortcuts.
- **Next server components + barrel files:** importing `@trading-app/core` from `layout.tsx` pulled client-only
  React code into a server component and broke the build. Use the `@trading-app/core/tokens` entry point.
- **Persisted stores on web must skip hydration** and rehydrate after mount, or server and client HTML differ.
  Use `useWatchlistHydrated()` before treating an empty watchlist as empty.
- **Inactive tabs stay mounted** in the mobile app's web build, so an E2E selector can match a row on a
  hidden tab. Navigate to the tab you mean and target the row there.
- **Theme is set before React runs** (inline script in `layout.tsx`), so `<html>` has
  `suppressHydrationWarning` and `ThemeToggle` renders nothing theme-specific on the server.
- **Next 16:** `params` is a Promise in pages/layouts; Turbopack is the default; ESLint uses flat config.
- `npx expo install` needs network access to api.expo.dev; offline, read versions from
  `node_modules/expo/bundledNativeModules.json`.

## Skills and commands available

- `.claude/skills/add-api-endpoint` — add a REST endpoint end-to-end (shared → server → core hook → UI).
- `.claude/skills/add-feature` — add a feature (core logic + web UI, optionally mobile) following the rules above.
- `.claude/commands/verify.md` — `/verify`: run the full check and fix what fails.
- `.claude/commands/review.md` — `/review`: review the current diff against this file.
- `.claude/agents/reviewer.md` — read-only reviewer subagent used before opening a PR.

## Demo mode (hosted web)

- Backend behaviour (routes, protocol, simulation) lives in `packages/market`, never in `apps/server`,
  so the server and the in-browser demo can't drift. `apps/server` only adds Node transport concerns.
- `apps/web/src/lib/backend.ts` is the only place that chooses the transport; UI code never checks the mode
  (the `DemoBadge` is the exception, by design).
