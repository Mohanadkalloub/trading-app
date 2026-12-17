---
name: add-feature
description: Scaffold a new feature (feature folder, store or queries, components, route and tests) in the Ticker mobile app following its architecture rules. Use when adding a screen or a user-facing capability such as alerts, portfolio or search history.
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
apps/mobile/src/features/<feature>/
  <Feature>Store.ts | queries.ts     state
  <Component>.tsx                     UI owned by the feature
  <logic>.ts + <logic>.test.ts       pure logic, unit tested
apps/mobile/src/app/<route>.tsx      thin screen: compose, don't compute
```

## Checklist

- [ ] Loading, error and empty states use `<StateView>`.
- [ ] Theme tokens only (`src/ui/theme.ts`); numbers use `typography.numeric`.
- [ ] Lists use `StockList` or follow its pattern (stable callbacks, `getItemLayout`, visible-only subscriptions).
- [ ] Accessibility roles/labels on every pressable.
- [ ] Unit tests for any non-trivial logic.
- [ ] `npm run verify` passes and you looked at it running (`npm run web`).
