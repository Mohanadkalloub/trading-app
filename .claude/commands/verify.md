---
description: Run every check CI runs and fix whatever fails.
---

Run `npm run verify` from the repo root.

If anything fails:

1. Fix the root cause, not the symptom. Do not disable lint rules, add `// @ts-ignore`, loosen types,
   or skip/delete tests to make it pass. If you believe a rule is wrong for this case, stop and explain why.
2. Re-run `npm run verify` until it is green.
3. Summarise what failed and what you changed, in a few bullets.
