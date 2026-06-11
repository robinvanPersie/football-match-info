# Agent Instructions

## API Quota Protection

This project calls football-data.org through local Next.js API routes. The upstream API has request limits, so browser page loads and reloads can consume the user's quota.

- Do not open, reload, or visually verify the local app in a browser unless the user explicitly asks for it.
- Do not use browser-based checks against `localhost:3000` as a default verification step.
- Prefer static code review, TypeScript/ESLint checks, and targeted source inspection for ordinary changes.
- If visual verification is useful, ask the user first or use a mock/fixture mode that does not call the real football-data.org API.
- Keep any running dev server from being treated as permission to browse the app; a browser visit is a separate action that needs explicit user intent.
