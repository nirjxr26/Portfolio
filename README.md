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
- `src/data/site.json` — single-source site URL, name, description, and social links (re-exported by `src/data/site.ts`)
- `src/data/projects.ts` — project catalogue data
- `src/data/education.ts` — education entries
- `src/lib/structured-data.ts` — JSON-LD generation and CSP hash
- `src/pages/index.astro` — landing page
- `src/pages/projects.astro` — project catalogue page
- `src/pages/404.astro` — custom not-found page
- `src/pages/sitemap.astro` — tree index of pages and external links
- `src/pages/resume.astro` — standalone page embedding the resume PDF
- `src/pages/notes/pretty-is-not-the-same-as-clear.astro` — standalone published note
- `src/pages/robots.txt.ts` — generated robots rules
- `tools/astro/site-text.mjs` — builds `llms.txt`, `index.md`, and `sitemap.xml` from production output
- `tools/verify/site.mjs` — runs the vendored Parapet verifier against `dist/`
- `tools/verify/csp-sync.mjs` — checks or re-syncs Vercel CSP hashes against built JSON-LD
- `tools/verify/overflow.mjs` — headless-Chrome sweep asserting no horizontal scroll at five viewport widths
- `tools/parapet/` — vendored Parapet verifier (see its README for syncing upstream)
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
- `npm run verify:site` — Parapet link, anchor, sitemap, and CSP-hash verification
- `npm run verify:csp` — check Vercel CSP hashes match built JSON-LD (run `npm run sync:csp` after JSON-LD copy changes)
- `npm run verify:overflow` — no-horizontal-scroll check across five viewport widths
- `npm run lint` — ESLint (Astro, TypeScript, JavaScript)
- `npm run format` / `npm run format:check` — Prettier write / check

## CSP hashes

Inline JSON-LD scripts are allow-listed by SHA-256 hash in the `vercel.json` Content-Security-Policy. After changing any copy that feeds JSON-LD, run `npm run build` then `npm run sync:csp`. CI runs `npm run verify:csp` and fails on missing or stale hashes.

## Fonts

Font URLs are versioned (`?v=1`). `/fonts/` is cached immutably for a year beside the service-worker cache, so bump the version number in `src/styles/foundations.css` and the preload in `src/layouts/BaseLayout.astro` whenever a font file changes.

## Isolation

This directory is a git worktree on branch `rewrite/minimal`. Commits here do not touch `main` or the primary working tree. `AGENTS.md` is copied from the main site and applies here.
