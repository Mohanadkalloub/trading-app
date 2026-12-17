---
description: Review the current diff against the project's rules before committing.
---

Use the `reviewer` subagent to review `git diff` (staged and unstaged) against `CLAUDE.md`.

Report findings ordered by severity — bugs first, then rule violations, then nits — each with
`file:line`, what's wrong, and a concrete fix. Say explicitly if you found nothing.
Do not edit files during the review.
