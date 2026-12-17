---
name: add-api-endpoint
description: Add or change a REST endpoint end-to-end in Trading App — shared contract, mock server route, server test, core API client and TanStack Query hook, then the UI. Use whenever the web or mobile app needs new data from the backend.
---

# Add an API endpoint

Work in this order. Each step should compile before you start the next one; the shared types make the
compiler tell you what's still missing.

## 1. Contract — `packages/shared/src/models.ts`

- Add or extend the response type. Keep it serialisable (numbers, strings, arrays; timestamps as epoch ms).
- If the endpoint takes an enum-like parameter, export a `const` tuple + a type guard (see `RANGES` / `isRange`).

## 2. Server — `apps/server/src`

- Put data logic in `market.ts` (or a new domain module), **not** in the route.
- Register the route in `http.ts`'s `routes` table. Validate params with the shared guard; return
  `400` for bad input and `404` for unknown resources, as JSON `{ error }`.
- Add a test in `app.test.ts` (happy path + one invalid input) and, if logic is non-trivial, a unit test
  for the domain module.

## 3. API client — `packages/core/src/stocks/api.ts`

- Add a method to the object returned by `createStocksApi`, using the `get<T>()` helper. Pass the `AbortSignal`.

## 4. Query hook — `packages/core/src/stocks/queries.ts`

- Add a key to `stockKeys`. Never inline query keys.
- Add the hook inside `createStockQueries` and return it. Each app re-exports it from `src/lib/stocks.ts`.
- Choose `staleTime` deliberately and leave a comment saying why.
- If the response contains quotes, seed `useQuotesStore` with them (see `useStocks`).
- Add a Vitest test in core for any non-trivial transformation.

## 5. Verify

Run `npm run verify`. Then `npm run server` + `npm run web` and check the screen that uses the data;
finish with `npm run build && npm run e2e`.

## Don't

- Don't add an HTTP client library; `fetch` + the helper is enough here.
- Don't put live/streaming data behind REST polling — that belongs on the socket (`packages/shared/src/protocol.ts`).
