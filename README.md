# Portfolio rewrite

Minimal, content-first rebuild of nirjar.me.

## Stack

- Astro — static HTML, zero runtime JavaScript by default
- TypeScript — typed props and content-ready structure
- Plain CSS with tokens — no UI framework
- `Stilu` — the only font used by body copy and titles
- Vercel — production deployment and response headers

## Structure

- `src/layouts/BaseLayout.astro` — page shell, SEO metadata, JSON-LD, and production CSP
- `src/styles/` — foundations, layout, component, and per-page CSS
- `src/components/layout/SideRail.astro` — vertical name rail, home link, social links, and resume link
- `src/components/ui/Section.astro` — reusable titled section with an optional aside slot
- `src/components/ui/TextLink.astro` — reusable text link with external-link and accessible-label support
- `src/components/home/EducationTimeline.astro` — reusable education timeline
- `src/data/site.ts` — site name, default description, and social links
- `src/data/projects.ts` — project catalogue data
- `src/data/education.ts` — education entries
- `src/lib/structured-data.ts` — JSON-LD generation and CSP hash
- `src/pages/index.astro` — landing page
- `src/pages/projects.astro` — project catalogue page
- `src/pages/404.astro` — custom not-found page
- `src/pages/robots.txt.ts` — generated robots rules
- `tools/astro/site-text.mjs` — builds `llms.txt`, `index.md`, and `sitemap.xml` from production output
- `astro.config.mjs` — Astro, integration, and build configuration
- `public/assets/images/logos/` — deployed section logo SVGs
- `public/humans.txt` — humans.txt credits and site information
- `public/resume.pdf` — resume linked from the rail and footer
- `tests/site.test.mjs` — production structure, security, SEO, link, and generated-file checks
- `vercel.json` — Vercel framework, build, cache, and security headers

## Commands

- `npm run dev` — local dev server
- `npm run check` — type and Astro checks
- `npm run build` — static output in `dist/`
- `npm test` — build and run production checks
- `npm run preview` — preview the built site

## Isolation

This directory is a git worktree on branch `rewrite/minimal`. Commits here do not touch `main` or the primary working tree. `AGENTS.md` is copied from the main site and applies here.
