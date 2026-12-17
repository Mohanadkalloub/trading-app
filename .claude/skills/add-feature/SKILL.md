---
name: add-feature
description: Add a user-facing feature to Trading App (core logic + web UI, optionally mobile) following its architecture rules. Use when adding a screen or capability such as alerts, portfolio or search history.
---

# Add a feature

## Before writing code

1. Re-read the **Architecture rules** in `CLAUDE.md`.
2. Classify every piece of state the feature needs:
   - comes from the server and is request/response → TanStack Query
   - streams → the live quotes store via `useLiveSubscription`
   - belongs to the user / device → a Zustand store (persist it if it must survive restarts)
3. If the feature needs new backend data, use the `add-api-endpoint` skill first.

## Layout

```
packages/core/src/<feature>/      state + pure logic + *.test.ts (no react-native / expo / next)
apps/web/src/components/          <Component>.tsx + <Component>.module.css
apps/web/src/app/<route>/page.tsx thin route: compose, don't compute
apps/mobile/src/features/...      only if the feature ships on mobile too
```

## Checklist

- [ ] Loading, error and empty states use `<StateView>`.
- [ ] Tokens only (`var(--color-*)` on web, `src/ui/theme.ts` on mobile); prices use tabular digits (`.num`).
- [ ] Lists follow `StockList`: memoised rows, per-symbol selectors, visible-only subscriptions.
- [ ] Streaming UI is a client component; server components import only `@trading-app/core/tokens`.
- [ ] Semantic HTML, keyboard access, labels on icon buttons, no nested interactive elements.
- [ ] Unit tests for any non-trivial logic.
- [ ] `npm run verify` and `npm run build && npm run e2e` pass, and you looked at it on desktop and phone widths.
