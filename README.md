# Portfolio rewrite

Minimal, content-first rebuild of nirjar.me.

## Stack

- Astro — static HTML, zero JS by default
- TypeScript — content schema and typed pages
- Markdown — articles in `src/content/articles`
- Plain CSS with tokens — no UI framework
- Rust — optional build-time tooling, added back only where needed

## Commands

- `npm run dev` — local dev server
- `npm run check` — type and Astro checks
- `npm run build` — static output in `dist/`
- `npm run preview` — preview the built site

## Isolation

This directory is a git worktree on branch `rewrite/minimal`. Commits here do not touch `main` or the primary working tree.
