# How this was built with AI

I built this with **Claude** as a pair programmer (Claude Code-style agent with shell access), and I
treated it like a fast junior–mid engineer: I own the architecture and the decisions, it drafts code,
and nothing is trusted until it compiles, is tested, and has been looked at running.

## The loop

1. **Decide first, then prompt.** Before generating code I wrote down the shape of the system: three
   workspaces, the shared contract, which state goes where. Those decisions became `CLAUDE.md`, so every
   later prompt inherits them instead of me repeating them.
2. **Contract → backend → app.** Types and the socket protocol first, so the compiler enforces the
   agreement between server and app from the first line.
3. **Platform last.** The brief didn't name a platform, so I asked. While waiting, the real-time logic moved
   into `packages/core` and a Next.js app was built as a thin UI over it. The team then answered: React
   Native preferred, cross-platform even better. Because the logic was already shared, bringing the mobile
   app to parity (themes, skeletons) was UI work only, which is the best evidence the architecture is right.
4. **Small, verifiable steps.** After every step: typecheck, tests. After the UI: run it.
5. **Verify the real thing.** Unit tests weren't enough — I exported the web build, ran it in headless
   Chrome against the live mock server and scripted the user journeys (live ticks, star, watchlist
   persistence across reload, range switching, mouse and keyboard chart inspection, phone layout),
   checking screenshots and console errors. That script is committed (`npm run e2e`) and runs in CI.
6. **Feed mistakes back.** Anything the AI got wrong that another agent could get wrong again went into the
   "Gotchas" section of `CLAUDE.md`.

## What the AI got wrong (and how it was caught)

| Problem                                                                                                        | Caught by                      | Fix                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Shared package loaded as CommonJS by the Node server                                                           | Smoke-running the server       | `"type": "module"` in `packages/shared`                                                                                                   |
| Assumed TS auto-loads `@types/jest`; TS 6 defaults `types` to `[]`                                             | Typecheck                      | Explicit `types` in tsconfig, added to Gotchas                                                                                            |
| Used `ViewToken`; RN 0.88 renamed it `ListViewToken`                                                           | Typecheck                      | Renamed, added to Gotchas                                                                                                                 |
| Read `ref.current` during render (FlashingPrice, chart PanResponder)                                           | React Compiler lint rules      | Derived state + plain responder props, no refs in render                                                                                  |
| `<Link asChild>` dropped the row's style on web; star tap also navigated                                       | **E2E run + screenshot**       | `Pressable` + `router.push`                                                                                                               |
| Star button nested inside the row button (`<button>` in `<button>`)                                            | Running in dev mode (web)      | Star moved beside the row's pressable                                                                                                     |
| One-command `npm run dev` hid Expo's QR code and shortcuts                                                     | Running it on Windows          | Two terminals: `npm run server` + `npm run mobile`                                                                                        |
| Server `layout.tsx` imported the `@trading-app/core` barrel → client code in a server component                | `next build`                   | `@trading-app/core/tokens` entry point + `'use client'` on the provider                                                                   |
| A stock seemed frozen in screenshots while others moved                                                        | Looking at the screenshot      | Inspected WebSocket frames vs DOM: no bug, a quiet stretch in the simulation. Made the E2E check _any_ row changing instead of one symbol |
| E2E clicked a hidden duplicate "All stocks" control on the phone layout                                        | E2E failure                    | Target the back _link_ by role, not by text                                                                                               |
| First draft of the skeleton E2E step navigated around but asserted nothing                                     | Reading the diff before commit | Deleted it; replaced with a delayed request + explicit check that the skeleton appears, then is replaced by the chart                     |
| Sidebar tabs were 2px shorter without the watchlist count, so the list jumped when you starred the first stock | Comparing screenshots          | Fixed tab height                                                                                                                          |
| Mobile E2E clicked a row on a hidden tab (inactive tabs stay mounted in the web build)                         | E2E failure                    | Open the detail from the active tab; added to CLAUDE.md gotchas                                                                           |
| Mobile Markets skeleton had no search bar, so rows would jump down when data arrived                           | Looking at the screenshot      | Search-bar placeholder in the skeleton                                                                                                    |
| Simulation too volatile (a stock fell 10% in a minute)                                                         | Looking at the screenshot      | Lowered the demo volatility multiplier                                                                                                    |
| Live dot clipped at the chart edge                                                                             | Looking at the screenshot      | Right padding in chart geometry                                                                                                           |

The layout and nesting bugs passed typecheck, lint and every unit test. That's why "look at it running" is part
of the definition of done in `CLAUDE.md`.

## Representative prompts

> Design a monorepo for a live stock tracker: Expo app, Node mock backend with a real WebSocket, and a
> shared package that owns every type crossing the network. Propose the folder layout and the WS protocol
> (subscribe/unsubscribe/snapshot/batched quotes/ping). Don't write code yet.

> Implement `PriceSocket`: ref-counted subscriptions, exponential backoff with jitter, replay
> subscriptions on reconnect, heartbeat to detect dead connections. Inject the socket factory so it's
> testable with fake timers. Then write the tests.

> The history endpoint must never disagree with the live ticker. Generate history backwards from the live
> price, seeded per (symbol, range, time bucket) so it's stable between requests, and for 1D pin the
> first point to the previous close.

> The role is frontend web. Move everything that isn't UI into a platform-agnostic package, inject what
> differs per platform (API URL, storage, app-hidden lifecycle), keep the mobile app green, then build a
> responsive Next.js master–detail UI on top. The chart must be usable with a keyboard.

> Review this diff against CLAUDE.md as if you didn't write it. Bugs first.

## The AI setup committed in this repo

| File                                      | Purpose                                                             |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `CLAUDE.md`                               | Project memory: architecture rules, conventions, definition of done |
| `AGENTS.md`                               | Points other tools (Cursor, Codex…) to the same rules               |
| `apps/mobile/AGENTS.md`                   | Expo's own guidance: don't trust training data for Expo APIs        |
| `.claude/settings.json`                   | Safe command allowlist, denies destructive commands, format hook    |
| `.claude/hooks/format-edited-file.mjs`    | Auto-formats every file the agent edits (cross-platform)            |
| `.claude/skills/add-api-endpoint`         | Repeatable recipe: contract → server → test → client → hook         |
| `.claude/skills/add-feature`              | Repeatable recipe for a new feature folder + screen                 |
| `.claude/commands/verify.md`, `review.md` | `/verify` and `/review` slash commands                              |
| `.claude/agents/reviewer.md`              | Read-only reviewer subagent with a fixed checklist                  |

## Tools

- **Claude** (agentic, with shell) — scaffolding, implementation, tests, review passes.
- **TypeScript strict, ESLint (expo + React Compiler rules), Prettier** — the guardrails the AI must satisfy.
- **Next.js 16** (web) and **Expo SDK 58** (mobile) on one shared core.
- **Vitest** (shared, core, server).
- **Playwright + headless Chrome** — end-to-end check of the web build, desktop and phone viewports.
- **GitHub Actions** — the same `npm run verify` on every push.

## Running it on my own machine

I set the project up from scratch on Windows 11 (Node 26, VS Code, Android Studio emulator) to make sure a
reviewer can run it the same way. That surfaced real issues no CI run would have caught:

- **One-command dev script hid Expo's QR code and shortcuts.** Running Expo under `concurrently` takes away
  its interactive terminal. I split it into `npm run server` + `npm run mobile` and updated the README.
- **A dev-only error on web:** `<button>` cannot contain a nested `<button>`. The star sat inside the row's
  pressable. Production builds don't show this warning, so the E2E test missed it; running in dev mode
  caught it. The star is now a sibling of the row.
- **Line endings.** Git on Windows converted files to CRLF, which made Prettier's check fail. Added
  `.gitattributes` to enforce LF on every platform.
- **Emulator setup.** Expo Go on the emulator was outdated and Expo upgraded it automatically; a fresh
  Android image needed a few minutes on first boot before it was responsive.
- **Clarifying the brief.** The task didn't name a platform, and the role is frontend. I asked the team which
  they preferred and, while waiting, built the web app on top of the same core. Their answer (React Native,
  cross-platform even better) led to the final shape: mobile first, web on the same core, both tested end to end.
