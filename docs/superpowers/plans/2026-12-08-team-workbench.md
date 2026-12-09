# Team Workbench Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a usable Chinese team delivery workspace with linked tasks, bugs, tests, documents and team progress.
**Architecture:** Vinext renders a React client workspace. Authenticated API routes use a shared D1 JSON workspace with optimistic revision checks; R2 stores authorized attachments. Domain logic is pure TypeScript and tested using Node's test runner.
**Tech Stack:** Sites Vinext, React, TypeScript, D1/Drizzle, R2, lucide-react.
**Spec:** ../specs/2026-12-08-team-workbench-design.md

## Global Constraints
- Work only in D:\Project\sites\team-workbench; no global installation or configuration.
- Chinese labels, responsive layouts, keyboard-accessible dialogs; all demo content labeled.
- Hosted identity comes from Sites; authorize every API, no localStorage as shared records.
- No Git push or publication before corresponding user authorization.

## Task 1: Domain model and persistence
- [ ] Write and run failing tests for accurate completion/test metrics, permission checks, input validation, linked release gates, conflict handling, and demo cleanup preserving user content.
- [ ] Implement lib/model.ts, lib/seed.ts, lib/domain.ts and server workspace functions; add db/schema.ts and schema-only migration.
- [ ] Implement authenticated GET/POST /api/workspace and upload/download routes with size limits and authorization.
- [ ] Verify Node domain tests and TypeScript check.

## Task 2: Usable workspace UI
- [ ] Implement app/page.tsx, components/workbench.tsx, ui components and app/globals.css.
- [ ] Render dashboard, my work, projects, task table/board, bugs, tests, docs, team, releases and settings from shared data.
- [ ] Add dialogs, editing, filtering, status changes, comments, links, attachments and export; retain edits on errors.
- [ ] Verify build, API integration and browser flows (create/edit/filter, document persistence, Bug regression, responsive layout).

## Task 3: Review and delivery
- [ ] Run final independent review as required by executing-plans; fix important findings and test regressions.
- [ ] Update README with start/test/build and limitations; record validation evidence in progress.md.
- [ ] Open local preview for user; request push/private publication authorization only after a reviewable result exists.

## Review Focus
First-admin initialization races; reader writes; simultaneous workspace updates; untrusted document/link content; no-case releases and cancelled work items must not fabricate completion.
