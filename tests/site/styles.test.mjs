import test from "node:test"
import assert from "node:assert/strict"
import {
  home,
  projects,
  note,
  shiftsNote,
  teachingNote,
  css,
  readFile,
  readdir,
  stat,
} from "./support/site.mjs"

test("every page uses the index main width token", () => {
  assert.match(css, /--main-width:\s*828px/)
  assert.match(
    css,
    /\.layout\s*{[^}]*grid-template-columns:\s*var\(--side-width\) minmax\(0, var\(--main-width\)\)/,
  )
  assert.match(css, /--side-width:\s*5rem/)
  assert.match(css, /\.page-error\s*{[^}]*grid-column:\s*2;[^}]*width:\s*100%;/)
  assert.doesNotMatch(css, /\.page-error\s*{[^}]*width:\s*min\(100%, var\(--main-width\)\)/)
  assert.match(css, /\.page-error\s*{[^}]*height:\s*calc\(100dvh - 4rem\)/)
  assert.match(css, /body \{[^}]*padding-top: 2rem;/)
  assert.match(css, /\.layout \{[^}]*padding-bottom: 0\.25rem;/)
  assert.doesNotMatch(css, /body \{[^}]*padding-block:/)
  assert.match(css, /\.layout \{[^}]*margin: 0 auto;/)
  assert.doesNotMatch(css, /\.layout \{[^}]*margin: 2rem auto;/)
  assert.match(css, /\.page-error \{[^}]*height: calc\(100dvh - 2rem\);/)
  assert.match(css, /@media \(max-width: 800px\) \{[\s\S]*?main \{[^}]*padding: var\(--main-pad\);/)
  assert.match(css, /\.project-list \{[^}]*gap: 0;/)
  assert.match(css, /\.note-title \{[^}]*margin: 0;/)
  assert.doesNotMatch(css, /\.block\+\.block/)
  assert.match(css, /html \{[^}]*overflow-x: clip;[^}]*height: 100%;/)
  assert.match(css, /body \{[^}]*overflow-x: clip;/)
  assert.doesNotMatch(css, /content:\s*attr\(href\)/)
  assert.match(css, /body \{[^}]*overflow-y: auto;/)
  assert.match(css, /\.sidebar \{[^}]*grid-row: 1 \/ -1;/)
  assert.doesNotMatch(css, /TX-02-Data/)
  assert.match(css, /--surface-subtle:\s*#f7f7f8/)
  assert.match(css, /--surface-muted:\s*#f3f4f6/)
  assert.match(css, /--border-subtle:\s*#e5e7eb/)
  assert.match(css, /\.note th,\s*\.note td \{[^}]*overflow-wrap: anywhere;/)
  assert.match(
    css,
    /\.note table \{[^}]*border: 1px solid color-mix\(in srgb, var\(--ink\) 28%, transparent\);[^}]*border-collapse: separate;/,
  )
  assert.match(
    css,
    /\.note thead th \{[^}]*background: var\(--surface-subtle\);[^}]*border-bottom-color: color-mix\(in srgb, var\(--ink\) 28%, transparent\);[^}]*font-weight: 700;/,
  )
  assert.match(css, /\.note tbody th \{[^}]*width: 32%;/)
  assert.match(
    css,
    /\.note \.games-tables \{[^}]*display: grid;[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/,
  )
  assert.match(
    css,
    /\.note \.games-column \{[^}]*display: flex;[^}]*justify-content: space-between;/,
  )
  assert.match(css, /\.note \.game-names li \{[^}]*display: flex;/)
})

test("content is justified and hyphenated words never break at the hyphen", () => {
  assert.match(css, /\.no-break \{[^}]*white-space: nowrap;/)
  assert.match(css, /\.page-intro \{[^}]*text-align: justify;/)
  assert.match(css, /\.block p \{[^}]*text-align: justify;/)
  assert.match(css, /\.block li:not\(\.timeline-item\) \{[^}]*text-align: justify;/)
  assert.match(css, /\.note p,\s*\.note li \{[^}]*text-align: justify;[^}]*hyphens: none;/)
  assert.match(
    css,
    /\.project p:not\(\.project-links\) \{[^}]*text-align: justify;[^}]*hyphens: none;/,
  )
  assert.match(home, /<span class="no-break">hands-on<\/span>/)
  assert.match(projects, /<span class="no-break">local-first<\/span> TUI forensic tool/)
  assert.match(note, /<span class="no-break">AI-slop<\/span>/)
  assert.match(teachingNote, /<span class="no-break">real-world<\/span>/)
  assert.match(shiftsNote, /<span class="no-break">weight-loss<\/span>/)
})

test("hover URL previews derive from href without duplicated data attributes", () => {
  assert.ok(home.includes('href="https://mlflow.org"'))
  assert.ok(home.includes('href="/projects/#bastion"'))
  assert.ok(home.includes('href="https://github.com/nirjxr26"'))
  assert.ok(home.includes('href="/resume/"'))
  assert.ok(projects.includes('href="https://github.com/nirjxr26/Bastion"'))
  assert.doesNotMatch(css, /#0b3d75/)
  assert.doesNotMatch(home, /data-url=/)
  assert.doesNotMatch(projects, /data-url=/)
  assert.doesNotMatch(css, /content:\s*attr\(href\)/)
  assert.doesNotMatch(css, /data-url/)
})

test("keyboard focus styles stay visible across light, dark and resume surfaces", () => {
  assert.match(css, /a:focus-visible \{[^}]*outline: 2px solid var\(--link\);/)
  assert.match(css, /\.skip-link:focus-visible \{[^}]*outline: 2px solid var\(--link\);/)
  assert.match(css, /\.skip-link:focus-visible \{[^}]*transform: translateY\(0\);/)
  assert.match(css, /\.resume-frame:focus-visible \{[^}]*outline: 2px solid var\(--link\);/)
  assert.match(css, /\.sidebar a:focus-visible \{[^}]*outline-color: #fff;/)
})

test("built css guards against horizontal overflow", () => {
  assert.match(css, /html \{[^}]*overflow-x: clip;/)
  assert.match(css, /body \{[^}]*overflow-x: clip;/)
  assert.match(css, /\.layout \{[^}]*minmax\(0, var\(--main-width\)\)/)
  assert.match(css, /\.logo-text-logo img \{[^}]*height: 100%;[^}]*object-fit: contain;/)
  assert.doesNotMatch(css, /100vw/)
  assert.doesNotMatch(css, /\.linux-logo/)
  assert.ok(home.includes('height="842"'))
  assert.doesNotMatch(home, /mixed-photo/)
  assert.match(css, /\.project > :last-child \{[^}]*margin-bottom: 0;/)
  assert.match(css, /\.note-date \{[^}]*margin-top: 0\.75rem;/)
  assert.match(css, /\.note \{[^}]*margin-top: var\(--space-md\);/)
  assert.match(css, /\.block h2 \{[^}]*font-family: var\(--font-body\);/)
  assert.doesNotMatch(css, /\.terminal-head/)
  assert.match(css, /\.project \{[^}]*padding-bottom: calc\(var\(--space-lg\) \* 0\.75\);/)
  assert.match(css, /\.project:first-child \{[^}]*padding-top: calc\(var\(--space-lg\) \* 0\.75\);/)
  assert.match(
    css,
    /\.project \+ \.project \{[^}]*padding-top: calc\(var\(--space-lg\) \* 0\.75\);/,
  )
  assert.match(css, /main \{[^}]*border-radius: var\(--main-radius\);/)
  assert.match(css, /\.layout \{[^}]*min-height: 100svh;/)
  assert.match(css, /body \{[^}]*min-height: 100svh;/)
  assert.match(css, /\.layout \{[^}]*min-height: 100vh;[^}]*min-height: 100svh;/)
  assert.match(css, /\.sidebar \{[^}]*justify-content: space-between;/)
  assert.match(css, /html \{[^}]*height: auto;/)
  assert.match(css, /main \{[^}]*padding-top: 1\.5rem;/)
  assert.match(css, /\.sidebar \{[^}]*padding: 0\.25rem 0\.5rem;/)
  assert.match(css, /main \{[^}]*flex: 1;/)
  assert.match(css, /\.layout \{[^}]*padding-bottom: 0;/)
  assert.match(css, /\.layout \{[^}]*align-items: stretch;/)
  assert.match(css, /\.footer-bar \{[^}]*flex-direction: column;/)
  assert.match(css, /\.footer-separator:first-child \{[^}]*display: none;/)
})

test("dist stays within size budgets", async () => {
  const files = []
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const child = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir)
      if (entry.isDirectory()) await walk(child)
      else files.push(child)
    }
  }
  await walk(new URL("../../dist/", import.meta.url))
  let total = 0
  for (const file of files) {
    const { size } = await stat(file)
    total += size
    if (file.pathname.endsWith(".html")) {
      // The games note carries 55 poster tags, so it gets a larger HTML allowance.
      const limit = file.pathname.endsWith("/notes/games-ive-played/index.html")
        ? 32 * 1024
        : 25 * 1024
      assert.ok(size < limit, file.pathname + " " + size)
    }
    if (file.pathname.endsWith(".css")) assert.ok(size < 40 * 1024, file.pathname + " " + size)
    if (file.pathname.endsWith(".js")) assert.ok(size < 8 * 1024, file.pathname + " " + size)
    if (file.pathname.endsWith(".woff2")) assert.ok(size < 32 * 1024, file.pathname + " " + size)
  }
  assert.ok(total < 4 * 1024 * 1024, "dist total " + total)
  const favicon = await stat(new URL("../../dist/favicon.ico", import.meta.url))
  assert.ok(favicon.size < 8 * 1024, "favicon.ico " + favicon.size)
  assert.ok(!files.some((file) => file.pathname.endsWith("/fonts/akt.woff2")))
})

test("built stylesheets ship every component style", async () => {
  const files = (await readdir(new URL("../../dist/_astro/", import.meta.url))).filter((file) =>
    file.endsWith(".css"),
  )
  const built = (
    await Promise.all(
      files.map((file) => readFile(new URL("../../dist/_astro/" + file, import.meta.url), "utf8")),
    )
  ).join("\n")
  for (const selector of [".logo-text", ".logo-text-logo", ".note table", ".timeline"]) {
    assert.ok(built.includes(selector), selector)
  }
  assert.ok(!built.includes("TX-02-Data"))
})
