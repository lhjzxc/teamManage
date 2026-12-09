# Workbench Improvements Implementation Plan

> **For agentic workers:** Use the existing project checkout and preserve its untracked AGENTS.md. The user requested direct inspection and improvements; implement bounded fixes with regression tests, then perform a final review.

**Goal:** Make login/logout understandable, prevent lost edits, and fix reproducible workflow and data errors.
**Architecture:** Keep Sites identity and the current D1/R2 workspace. Add a public login landing route, share safe auth navigation helpers, and retain backend authorization. UI fixes reuse existing components and pure helpers.
**Tech Stack:** Vinext, React, TypeScript, Node test runner, D1/R2.
**Spec:** README.md, AGENTS.md, and the user's request to inspect and improve this application.

## Global Constraints
- Edit in the original project directory; preserve existing changes and live/local data.
- Do not add a separate password/OAuth system or weaken member authorization.
- Do not push, publish, change audience, or run destructive QA cleanup without current authorization.
- Use test-first changes for behavior and permission fixes; existing browser-local test identities only.

## Tasks
- [x] Reproduce login return loop; test safe auth paths, anonymous login page, explicit login and logout return. Add /login and visible account controls.
- [x] Test draft detection and API response failures; guard closing/unloading editors, prevent stale UI refreshes, and add clear session/network errors. Reauthentication restores same-account session drafts; pending comments block an accidental save-and-close.
- [x] Check list/board/traceability filters; fix navigation carrying invalid views between pages and hidden work items.
- [x] Reproduce Important findings from independent backend review; fix Unicode boundaries and demo-cleanup preservation with regression tests.
- [x] Run all domain tests, TypeScript, Sites production build, localhost auth and browser flows; document actual limits and changes.

## Verification
`npm test`, `npm run check`, Sites `build-site.mjs`, read/auth-only localhost checks, desktop and mobile browser QA. Existing data-writing integration scripts are not required for auth/UI fixes.
