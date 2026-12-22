# AGENTS.md

Read this file before working in this repository.

## Rules

1. Cloud first: GitHub `main` is the source of truth. Pull before editing; push changes back. Never overwrite cloud content with stale local data.
2. Clarify before executing: if a request is ambiguous, ask and align on an accurate description first.
3. Preview before publishing: send a layout preview first; publish to GitHub only after approval.
4. No self-explanatory text on pages: visitor-facing content only. Internal notes never go on a page.
5. Brand: XLWave / XLWave Labs. Hero is brand-first, no personal name. Never fabricate numbers, clients, revenue, stars, or credentials. Company content: "the company page" only; no internal information, no client names.

6. Score before publishing: check every publish against the project scorecard; publish only at 90 or above. Below 90, fill the gaps first, then re-score.

## Error log

### 2026-12-22 — In-page component misjudged as site-wide conflict

- Action: a request for a sliding image component inside one project page was answered as if it required changing the site-wide picker.
- Result: a non-existent conflict. Site-level selection switches projects; the carousel is a small component inside one project.
- Lesson: identify the layer first (in-page component / site-wide component / navigation). Do not upgrade a local request into a global refactor. If unclear, ask.
