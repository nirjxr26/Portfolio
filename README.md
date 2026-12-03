# Portfolio rewrite

Minimal, content-first rebuild of nirjar.me.

## Stack

- Astro — static HTML, zero JS by default
- TypeScript — typed props and content-ready structure
- Plain CSS with tokens — no UI framework
- `Stilu` for body copy, `FoundryMonoline-Bold` for the title, `TX-02` for mono

## Structure

- `src/layouts/BaseLayout.astro` — page shell with rail and white sheet
- `src/components/SideRail.astro` — vertical name rail
- `src/pages/index.astro` — landing page
- `src/pages/projects.astro` — project catalogue

## Commands

- `npm run dev` — local dev server
- `npm run check` — type and Astro checks
- `npm run build` — static output in `dist/`
- `npm test` — build and check production page structure, security policy, and project links
- `npm run preview` — preview the built site

## Isolation

This directory is a git worktree on branch `rewrite/minimal`. Commits here do not touch `main` or the primary working tree. `AGENTS.md` is copied from the main site and applies here.
