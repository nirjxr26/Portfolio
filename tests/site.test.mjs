import test from "node:test"
import assert from "node:assert/strict"
import { access, readFile, readdir, stat } from "node:fs/promises"
import { createHash } from "node:crypto"
import {
  diffHashes,
  extractListedHashes,
  hashInlineScript,
  replaceCspHashesInText,
} from "../tools/verify/csp-sync.mjs"
import { asMarkdown, asSiteText, escapeXml } from "../tools/astro/site-text.mjs"

const home = await readFile(new URL("../dist/index.html", import.meta.url), "utf8")
const projects = await readFile(new URL("../dist/projects/index.html", import.meta.url), "utf8")
const note = await readFile(
  new URL("../dist/notes/pretty-is-not-the-same-as-clear/index.html", import.meta.url),
  "utf8",
)
const gamesNote = await readFile(
  new URL("../dist/notes/games-ive-played/index.html", import.meta.url),
  "utf8",
)
const sitemap = await readFile(new URL("../dist/sitemap.xml", import.meta.url), "utf8")
const robots = await readFile(new URL("../dist/robots.txt", import.meta.url), "utf8")
const llms = await readFile(new URL("../dist/llms.txt", import.meta.url), "utf8")
const indexMd = await readFile(new URL("../dist/index.md", import.meta.url), "utf8")
const notFound = await readFile(new URL("../dist/404.html", import.meta.url), "utf8")
const resumePage = await readFile(new URL("../dist/resume/index.html", import.meta.url), "utf8")
const humans = await readFile(new URL("../dist/humans.txt", import.meta.url), "utf8")
const rss = await readFile(new URL("../dist/rss.xml", import.meta.url), "utf8")
const feedJson = JSON.parse(await readFile(new URL("../dist/feed.json", import.meta.url), "utf8"))
const vercel = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"))
const cssFiles = [
  "tokens.css",
  "foundations.css",
  "layout.css",
  "components/section.css",
  "components/links.css",
  "components/rail.css",
  "components/breadcrumbs.css",
  "components/catalog.css",
  "components/timeline.css",
  "components/experience.css",
  "pages/home.css",
  "pages/notes.css",
  "pages/not-found.css",
  "pages/project.css",
  "pages/resume.css",
]
const css = (
  await Promise.all(
    cssFiles.map((file) => readFile(new URL(`../src/styles/${file}`, import.meta.url), "utf8")),
  )
).join("\n")

test("production pages keep their main landmark and restrictive policy", () => {
  for (const [page, schemaType] of [
    [home, "ProfilePage"],
    [projects, "CollectionPage"],
    [note, "BlogPosting"],
    [notFound, "WebPage"],
  ]) {
    assert.match(page, /<main\b/)
    assert.ok(page.includes('class="sheet-body"'))
    assert.match(page, /http-equiv="Content-Security-Policy"/)
    const scripts = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    const ldScripts = scripts.filter((script) => /type="application\/ld\+json"/.test(script[1]))
    assert.equal(ldScripts.length, 1)
    const hash = createHash("sha256").update(ldScripts[0][2]).digest("base64")
    assert.ok(page.includes(`script-src 'self' 'sha256-${hash}'`))
    const headerCSP = vercel.headers[0].headers.find(
      (header) => header.key === "Content-Security-Policy",
    ).value
    assert.ok(headerCSP.includes(`'sha256-${hash}'`))
    assert.doesNotMatch(page, /<style\b|\sstyle=/i)
    const schema = JSON.parse(ldScripts[0][2])
    assert.equal(schema["@context"], "https://schema.org")
    assert.ok(
      schema["@graph"].some((item) => item["@type"] === "Person" && item.name === "Nirjar Goswami"),
    )
    assert.ok(
      schema["@graph"].some(
        (item) => item["@type"] === "WebSite" && item.url === "https://nirjar.me/",
      ),
    )
    assert.ok(schema["@graph"].some((item) => item["@type"] === schemaType))
  }
})

test("featured project links resolve to distinct project entries", () => {
  for (const name of ["bastion", "trace"]) {
    assert.ok(home.includes(`/projects/${name}`))
    assert.ok(projects.includes(`id="${name}"`))
  }
})

test("project source links have distinct accessible labels", () => {
  for (const name of [
    "Bastion",
    "Trace",
    "HookDrop",
    "Kost",
    "Canopy",
    "VaultLock",
    "SmartFlow",
    "DeployLens",
    "BlamLess",
    "Parapet",
  ]) {
    assert.ok(projects.includes(`aria-label="View source code: ${name}"`))
  }
})

test("SEO metadata and crawler files identify both pages", () => {
  for (const [page, url] of [
    [home, "https://nirjar.me/"],
    [projects, "https://nirjar.me/projects/"],
    [note, "https://nirjar.me/notes/pretty-is-not-the-same-as-clear/"],
  ]) {
    assert.ok(page.includes(`<link rel="canonical" href="${url}">`))
    assert.match(page, /<meta name="description" content="[^"]+"/)
    assert.match(page, /<meta property="og:title" content="[^"]+"/)
    assert.ok(page.includes(`<meta property="og:url" content="${url}">`))
    assert.ok(sitemap.includes(`<loc>${url}</loc>`))
  }
  assert.match(robots, /Sitemap: https:\/\/nirjar\.me\/sitemap\.xml/)
  assert.doesNotMatch(sitemap, /404|index\.md|robots\.txt/)
  assert.match(notFound, /<h1 class="page-title">404<\/h1>/)
  assert.ok(notFound.includes('href="/projects"'))
  assert.doesNotMatch(notFound, /<aside class="rail"/)
  assert.ok(home.includes("rail-socials"))
  assert.ok(projects.includes("rail-socials"))
  assert.match(notFound, /class="page-shell"/)
  assert.doesNotMatch(notFound, /page-shell-single/)
  assert.match(notFound, /class="sheet sheet-not-found"/)
})

test("crawler rules, humans.txt and llms.txt reflect the built site", () => {
  assert.match(
    home,
    /content="Based in Ahmedabad, Gujarat, India, mostly working on DevOps, cloud and cybersecurity\."/,
  )
  assert.match(robots, /User-agent: \*\s+Allow: \//)
  for (const agent of [
    "GPTBot",
    "ClaudeBot",
    "anthropic-ai",
    "CCBot",
    "Google-Extended",
    "Applebot-Extended",
    "Meta-ExternalAgent",
    "Bytespider",
  ]) {
    assert.ok(robots.includes(`User-agent: ${agent}\n`))
  }
  assert.match(robots, /User-agent: Bytespider\s+Disallow: \//)
  assert.match(llms, /Based in Ahmedabad/)
  assert.match(llms, /HOOKDROP/)
  assert.match(llms, /https:\/\/github\.com\/nirjxr26\/HookDrop/)
  assert.match(indexMd, /^---\ntitle: "Nirjar Goswami"/m)
  assert.doesNotMatch(indexMd, /## Tools/)
  assert.doesNotMatch(indexMd, /\[Resume\]\(https:\/\/nirjar\.me\/resume\)/)
  assert.match(indexMd, /local-first TUI forensic tool/)
  assert.match(projects, /local-first TUI forensic tool/)
  assert.doesNotMatch(home, /Every choice has a price/)
  assert.match(humans, /Stack: Astro, TypeScript, CSS/)
})

test("resume PDF is built, shown inline on the resume page, and linked from the sheet footer", async () => {
  await access(new URL("../dist/resume.pdf", import.meta.url))
  assert.ok(home.includes('href="/resume"'))
  assert.ok(projects.includes('href="/resume"'))
  assert.ok(resumePage.includes('src="/resume.pdf"'))
  assert.ok(resumePage.includes('href="/resume.pdf"'))
  assert.ok(resumePage.includes("resume-standalone"))
  assert.doesNotMatch(resumePage, /page-title|footer-bar|breadcrumbs/)
})

test("education entries link to official university websites", () => {
  for (const url of ["https://www.glsuniversity.ac.in/", "https://www.charusat.ac.in/"]) {
    assert.ok(home.includes(`href="${url}"`))
  }
})

test("unused fonts and university logos are not deployed", async () => {
  for (const file of [
    "../dist/fonts/Teko-Bold.ttf",
    "../dist/fonts/Teko-SemiBold.ttf",
    "../dist/fonts/f-m100.woff2",
    "../dist/assets/education/charusat.png",
    "../dist/assets/education/gls.webp",
  ]) {
    await assert.rejects(access(new URL(file, import.meta.url)))
  }
})

test("every page uses the index sheet width token", () => {
  assert.match(css, /--sheet-width:\s*828px/)
  assert.match(
    css,
    /\.page-shell\s*{[^}]*grid-template-columns:\s*var\(--rail-width\) minmax\(0, var\(--sheet-width\)\)/,
  )
  assert.match(css, /--rail-width:\s*5rem/)
  assert.match(css, /\.sheet-not-found\s*{[^}]*height:\s*calc\(100dvh - 4rem\)/)
  assert.match(css, /body \{[^}]*padding-top: 2rem;/)
  assert.match(css, /\.page-shell \{[^}]*padding-bottom: 0\.25rem;/)
  assert.doesNotMatch(css, /body \{[^}]*padding-block:/)
  assert.match(css, /\.page-shell \{[^}]*margin: 0 auto;/)
  assert.doesNotMatch(css, /\.page-shell \{[^}]*margin: 2rem auto;/)
  assert.match(css, /\.sheet-not-found \{[^}]*height: calc\(100dvh - 2rem\);/)
  assert.match(
    css,
    /@media \(max-width: 800px\) \{[\s\S]*?\.sheet \{[^}]*padding: var\(--sheet-pad\);/,
  )
  assert.match(css, /\.entry-list \{[^}]*gap: 0;/)
  assert.match(css, /\.note-title \{[^}]*margin: 0;/)
  assert.doesNotMatch(css, /\.section\+\.section/)
  assert.match(css, /html \{[^}]*overflow-x: clip;[^}]*height: 100%;/)
  assert.match(css, /body \{[^}]*overflow-x: clip;/)
  assert.doesNotMatch(css, /content:\s*attr\(href\)/)
  assert.match(css, /body \{[^}]*overflow-y: auto;/)
  assert.match(css, /\.rail \{[^}]*grid-row: 1 \/ -1;/)
})

test("hover URL previews derive from href without duplicated data attributes", () => {
  assert.ok(home.includes('href="https://mlflow.org"'))
  assert.ok(home.includes('href="/projects/bastion"'))
  assert.ok(home.includes('href="https://github.com/nirjxr26"'))
  assert.ok(home.includes('href="/resume"'))
  assert.ok(projects.includes('href="https://github.com/nirjxr26/Bastion"'))
  assert.doesNotMatch(css, /#0b3d75/)
  assert.doesNotMatch(home, /data-url=/)
  assert.doesNotMatch(projects, /data-url=/)
  assert.doesNotMatch(css, /content:\s*attr\(href\)/)
  assert.doesNotMatch(css, /data-url/)
})

test("home links to the standalone published note page", async () => {
  assert.match(home, /<h2>Notes<\/h2>/)
  assert.ok(home.includes('href="/notes/pretty-is-not-the-same-as-clear"'))
  assert.ok(home.includes("Pretty Is Not the Same as Clear"))
  assert.ok(home.includes('href="/notes/games-ive-played"'))
  assert.ok(home.includes("Games I&#39;ve Played"))
  assert.ok(gamesNote.includes('<h1 class="note-title">Games I&#39;ve Played</h1>'))
  assert.doesNotMatch(gamesNote, /<h3>|Open-World Action|Survival Horror|Racing|Total:/)
  assert.doesNotMatch(gamesNote, /<figcaption>/)
  assert.equal((gamesNote.match(/class="game-groups"/g) || []).length, 1)
  assert.equal((gamesNote.match(/class="game-grid"/g) || []).length, 8)
  const order = [
    "Grand Theft Auto V (Enhanced)",
    "Grand Theft Auto: The Trilogy - The Definitive Edition",
    "Red Dead Redemption 2",
    "Grand Theft Auto Online",
    "Grand Theft Auto IV",
    "Grand Theft Auto: San Andreas",
    "Grand Theft Auto: Vice City",
    "Grand Theft Auto III",
    "The Last of Us Part I",
    "The Last of Us Part II",
    "Dying Light: The Beast",
    "Ghost of Tsushima",
    "Days Gone",
    "Forza Horizon 6",
    "Forza Horizon 5",
    "Need for Speed: Most Wanted",
    "Far Cry 5",
    "Far Cry 4",
    "Far Cry 3",
    "Just Cause 3",
    "Just Cause 2",
    "Shadow of the Tomb Raider",
    "Rise of the Tomb Raider",
    "Resident Evil 4 (Remake)",
    "Resident Evil Village",
    "Resident Evil 3: Nemesis (Remake)",
    "Resident Evil 2 (Remake)",
    "Resident Evil 7: Biohazard",
    "Resident Evil: Revelations 2",
    "Resident Evil 6",
    "Resident Evil: Revelations",
    "Resident Evil 5",
  ]
  let cursor = 0
  for (const title of order) {
    const index = gamesNote.indexOf(`alt="Cover art for ${title}"`, cursor)
    assert.ok(index >= cursor, title)
    cursor = index
  }
  assert.equal((gamesNote.match(/<img /g) || []).length, 32)
  assert.equal((gamesNote.match(/srcset="[^"]+ 240w, [^"]+ 480w"/g) || []).length, 32)
  assert.doesNotMatch(gamesNote, /loading="lazy"/)
  assert.equal((gamesNote.match(/loading="eager"/g) || []).length, 32)
  assert.equal((gamesNote.match(/decoding="async"/g) || []).length, 32)
  assert.doesNotMatch(gamesNote, /src="https?:/)
  assert.ok(gamesNote.includes('alt="Cover art for Red Dead Redemption 2"'))
  assert.ok(gamesNote.includes('alt="Cover art for The Last of Us Part II"'))
  assert.ok(gamesNote.includes('alt="Cover art for Forza Horizon 6"'))
  assert.ok(gamesNote.includes('alt="Cover art for Rise of the Tomb Raider"'))
  assert.ok(gamesNote.includes('alt="Cover art for Shadow of the Tomb Raider"'))
  assert.ok(gamesNote.includes('alt="Cover art for Need for Speed: Most Wanted"'))
  const coverFiles = (await readdir(new URL("../dist/_astro/", import.meta.url))).filter((file) =>
    file.endsWith(".webp"),
  )
  assert.equal(coverFiles.length, 64)
  await assert.rejects(access(new URL("../dist/assets/notes/games/", import.meta.url)))
  assert.doesNotMatch(home, /I'd rather build something that answers their questions first/)
  assert.doesNotMatch(note, /<h1 class="page-title">Notes<\/h1>/)
  assert.ok(note.includes('<h1 class="note-title">Pretty Is Not the Same as Clear</h1>'))
  assert.ok(note.includes('datetime="2026-12-03"'))
  assert.ok(note.includes('href="https://nirjxr26.github.io/Portfolio/"'))
  assert.doesNotMatch(note, /old-homepage|This is what my old one looked like/)
  assert.ok(
    note.replace(/\s+/g, " ").includes("rather build something that answers their questions first"),
  )
  assert.ok(sitemap.includes("<loc>https://nirjar.me/notes/pretty-is-not-the-same-as-clear/</loc>"))
  assert.ok(llms.includes("Pretty Is Not the Same as Clear"))
})

test("content pages show breadcrumbs above the shared footer separator", () => {
  for (const page of [home, projects, note]) {
    const breadcrumbs = page.indexOf('class="breadcrumbs"')
    const footerBar = page.indexOf('class="footer-bar"')
    assert.ok(breadcrumbs >= 0)
    assert.ok(footerBar > breadcrumbs)
    assert.ok(page.includes('aria-label="Breadcrumb"'))
    assert.ok(page.includes('<span class="breadcrumbs-label">Navigation</span>'))
    assert.match(page, /<span class="breadcrumb-prefix" aria-hidden="true">\s*~ \/[^<]*<\/span>/)
  }
  assert.doesNotMatch(note, /href="\/notes"/)
  assert.doesNotMatch(notFound, /breadcrumbs|footer-bar/)
})

test("pages expose robots meta, with noindex on the 404 page", () => {
  for (const page of [home, projects, note, resumePage]) {
    assert.match(
      page,
      /<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">/,
    )
  }
  assert.match(notFound, /<meta name="robots" content="noindex, nofollow">/)
})

test("content pages emit BreadcrumbList schema matching visible breadcrumbs", () => {
  const cases = [
    [home, [["Home", "https://nirjar.me/"]]],
    [
      projects,
      [
        ["Home", "https://nirjar.me/"],
        ["Projects", "https://nirjar.me/projects/"],
      ],
    ],
    [
      note,
      [
        ["Home", "https://nirjar.me/"],
        [
          "Pretty Is Not the Same as Clear",
          "https://nirjar.me/notes/pretty-is-not-the-same-as-clear/",
        ],
      ],
    ],
  ]
  for (const [page, expected] of cases) {
    const schema = JSON.parse(
      page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
    )
    const list = schema["@graph"].find((item) => item["@type"] === "BreadcrumbList")
    assert.ok(list)
    assert.deepEqual(
      list.itemListElement.map((item) => [item.name, item.item]),
      expected,
    )
    assert.deepEqual(
      list.itemListElement.map((item) => item.position),
      expected.map((_, index) => index + 1),
    )
  }
  const notFoundSchema = JSON.parse(
    notFound.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  )
  assert.ok(!notFoundSchema["@graph"].some((item) => item["@type"] === "BreadcrumbList"))
})

test("note BlogPosting schema includes dateModified", () => {
  const schema = JSON.parse(
    note.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  )
  const posting = schema["@graph"].find((item) => item["@type"] === "BlogPosting")
  assert.equal(posting.datePublished, "2026-12-03")
  assert.equal(posting.dateModified, "2026-12-06")
})

test("pages advertise RSS and JSON feeds and the feeds list published notes", () => {
  for (const page of [home, projects, note, notFound]) {
    assert.ok(
      page.includes(
        '<link rel="alternate" type="application/rss+xml" title="Nirjar Goswami" href="/rss.xml">',
      ),
    )
    assert.ok(
      page.includes(
        '<link rel="alternate" type="application/feed+json" title="Nirjar Goswami" href="/feed.json">',
      ),
    )
  }
  assert.match(rss, /<rss version="2.0"/)
  assert.ok(rss.includes("<link>https://nirjar.me/notes/pretty-is-not-the-same-as-clear/</link>"))
  assert.ok(rss.includes("<pubDate>Thu, 03 Dec 2026 00:00:00 GMT</pubDate>"))
  assert.ok(rss.includes("<lastBuildDate>Sat, 19 Dec 2026 00:00:00 GMT</lastBuildDate>"))
  assert.ok(
    rss.includes(
      '<atom:link href="https://nirjar.me/rss.xml" rel="self" type="application/rss+xml" />',
    ),
  )
  assert.equal(feedJson.version, "https://jsonfeed.org/version/1.1")
  assert.equal(feedJson.feed_url, "https://nirjar.me/feed.json")
  assert.equal(feedJson.items.length, 3)
  assert.equal(feedJson.items[0].url, "https://nirjar.me/notes/games-ive-played/")
  assert.equal(feedJson.items[0].date_published, "2026-12-19T00:00:00Z")
  assert.equal(feedJson.items[1].url, "https://nirjar.me/notes/teaching-how-to-code-is-broken/")
  assert.equal(feedJson.items[1].date_published, "2026-12-13T00:00:00Z")
  assert.equal(feedJson.items[2].url, "https://nirjar.me/notes/pretty-is-not-the-same-as-clear/")
  assert.equal(feedJson.items[2].date_published, "2026-12-03T00:00:00Z")
  assert.equal(feedJson.items[2].date_modified, "2026-12-06T00:00:00Z")
  assert.ok(sitemap.includes("<loc>https://nirjar.me/rss.xml</loc>"))
  assert.ok(sitemap.includes("<loc>https://nirjar.me/feed.json</loc>"))
})

test("footer mentions RSS right after Resume", () => {
  for (const page of [home, projects, note]) {
    const footer = page.slice(page.indexOf('class="footer-bar"'))
    assert.ok(footer.length > 0)
    const resume = footer.indexOf("Resume")
    const rss = footer.indexOf("RSS")
    assert.ok(resume >= 0)
    assert.ok(rss > resume)
    assert.ok(footer.includes('href="/rss.xml"'))
  }
})

test("footer bar ends at RSS with no connect links row", () => {
  for (const page of [home, projects, note]) {
    const footer = page.slice(page.indexOf('class="footer-bar"'))
    assert.ok(footer.length > 0)
    assert.doesNotMatch(footer, /footer-links/)
    assert.doesNotMatch(footer, />Email</)
  }
  assert.ok(home.includes('class="rail-home"'))
  assert.ok(home.includes('aria-label="Home"'))
  assert.doesNotMatch(css, /\.footer-links/)
  assert.match(
    css,
    /\.lead,\s*\.section p,\s*\.section ul,\s*\.section ol,\s*\.timeline-copy \{[^}]*font-family: var\(--font-body\);[^}]*font-size: var\(--font-size-body\);/,
  )
  assert.match(css, /\.rail-home \{[^}]*display: block/)
  assert.match(css, /@media \(max-width: 800px\) \{[\s\S]*?width: 1\.125rem/)
  assert.match(css, /\.rail \{[^}]*padding-top: 9rem/)
})

test("machine services match old-site artefacts", async () => {
  for (const url of [
    "https://nirjar.me/resume/",
    "https://nirjar.me/feed.json",
    "https://nirjar.me/rss.xml",
    "https://nirjar.me/resume.json",
    "https://nirjar.me/api/status",
    "https://nirjar.me/api/projects",
  ]) {
    assert.ok(sitemap.includes("<loc>" + url + "</loc>"), url)
  }
  assert.match(
    sitemap,
    /<lastmod>2026-12-19<\/lastmod>\s*<changefreq>hourly<\/changefreq>\s*<priority>0\.5<\/priority>/,
  )
  assert.ok(rss.includes("<generator>nirjar.me prerender</generator>"))
  assert.ok(rss.includes("<category>Design</category>"))
  assert.equal(feedJson.favicon, "https://nirjar.me/favicon.ico")
  assert.deepEqual(feedJson.items[0].tags, ["Games"])
  assert.deepEqual(feedJson.items[1].tags, ["Education"])
  assert.deepEqual(feedJson.items[2].tags, ["Design"])
  assert.ok(llms.startsWith("# Nirjar Goswami\n"))
  assert.ok(llms.includes("- Email: nirjargoswami2626@gmail.com"))
  assert.ok(llms.includes("- RSS feed: https://nirjar.me/rss.xml"))
  assert.ok(indexMd.includes('rss: "https://nirjar.me/rss.xml"'))
  const rssHeaders = vercel.headers.find((header) => header.source === "/rss.xml")
  assert.ok(
    rssHeaders.headers.some(
      (header) => header.key === "Content-Type" && header.value.includes("application/rss+xml"),
    ),
  )
  const feedHeaders = vercel.headers.find((header) => header.source === "/feed.json")
  assert.ok(
    feedHeaders.headers.some(
      (header) => header.key === "Content-Type" && header.value.includes("application/feed+json"),
    ),
  )
  assert.match(humans, /RFC 9116/)
  assert.ok(humans.includes("Security policy: https://nirjar.me/.well-known/security.txt"))
  assert.ok(humans.includes("RSS feed: https://nirjar.me/rss.xml"))
  assert.ok(humans.includes("Hosting: Vercel"))
  const resumeJson = JSON.parse(
    await readFile(new URL("../dist/resume.json", import.meta.url), "utf8"),
  )
  assert.equal(resumeJson.basics.name, "Nirjar Goswami")
  assert.equal(resumeJson.education.length, 2)
  assert.equal(resumeJson.projects.length, 10)
  assert.deepEqual(
    resumeJson.basics.profiles.map((profile) => profile.network),
    ["GitHub", "LinkedIn", "X"],
  )
  const apiStatus = JSON.parse(
    await readFile(new URL("../dist/api/status", import.meta.url), "utf8"),
  )
  assert.equal(apiStatus.status, "ok")
  assert.equal(apiStatus.service, "nirjar.me")
  assert.equal(apiStatus.checks.security_headers, "enforced")
  const apiProjects = JSON.parse(
    await readFile(new URL("../dist/api/projects", import.meta.url), "utf8"),
  )
  assert.equal(apiProjects.projects.length, 10)
  assert.equal(apiProjects.projects[0].case_study, "/projects#bastion")
  const security = await readFile(
    new URL("../dist/.well-known/security.txt", import.meta.url),
    "utf8",
  )
  assert.ok(security.includes("Contact: mailto:nirjargoswami2626@gmail.com"))
  assert.match(security, /^Expires: /m)
  assert.ok(security.includes("Canonical: https://nirjar.me/.well-known/security.txt"))
  assert.ok(
    vercel.redirects.some(
      (redirect) =>
        redirect.source === "/security.txt" &&
        redirect.destination === "/.well-known/security.txt" &&
        redirect.permanent,
    ),
  )
  assert.ok(!vercel.rewrites?.some((rewrite) => rewrite.source === "/resume"))
  const pdfHeaders = vercel.headers.find((header) => header.source === "/resume.pdf")
  assert.ok(pdfHeaders)
  assert.ok(
    pdfHeaders.headers.some(
      (header) => header.key === "X-Frame-Options" && header.value === "SAMEORIGIN",
    ),
  )
  assert.ok(
    vercel.headers.indexOf(pdfHeaders) >
      vercel.headers.findIndex((header) => header.source === "/(.*)"),
  )
  for (const source of ["/assets/(.*)"]) {
    const cacheHeaders = vercel.headers.find((header) => header.source === source)
    assert.ok(
      cacheHeaders.headers.some(
        (header) =>
          header.key === "Cache-Control" &&
          header.value.includes("must-revalidate") &&
          !header.value.includes("immutable"),
      ),
      source,
    )
  }
  const fontHeaders = vercel.headers.find((header) => header.source === "/fonts/(.*)")
  assert.ok(
    fontHeaders.headers.some(
      (header) =>
        header.key === "Cache-Control" &&
        header.value.includes("max-age=31536000") &&
        header.value.includes("immutable"),
    ),
  )
  assert.match(css, /url\("\/fonts\/akt\.woff2\?v=1"\)/)
  assert.doesNotMatch(css, /Stilu/)
  const serviceWorker = await readFile(new URL("../dist/sw.js", import.meta.url), "utf8")
  assert.ok(serviceWorker.includes("nirjar-portfolio-v5"))
  assert.ok(serviceWorker.includes('startsWith("/_astro/")'))
  assert.ok(serviceWorker.includes('startsWith("/fonts/")'))
  assert.ok(!serviceWorker.includes('"/_assets/"'))
  assert.ok(!serviceWorker.includes('startsWith("/assets/")'))
  const securityHeaders = vercel.headers.find(
    (header) => header.source === "/.well-known/security.txt",
  )
  assert.ok(
    securityHeaders.headers.some(
      (header) => header.key === "Content-Type" && header.value.includes("text/plain"),
    ),
  )
  for (const file of [
    "site.webmanifest",
    "sw.js",
    "register-sw.js",
    "og-image.webp",
    "assets/brand/favicon.svg",
    "assets/brand/apple-touch-icon.svg",
    "fonts/akt.woff2",
    "favicon.ico",
  ]) {
    await access(new URL("../dist/" + file, import.meta.url))
  }
  assert.ok(
    home.includes('<link rel="icon" href="/favicon.ico?v=3" sizes="any" type="image/x-icon">'),
  )
  assert.ok(
    home.includes(
      '<link rel="preload" href="/fonts/akt.woff2?v=1" as="font" type="font/woff2" crossorigin>',
    ),
  )
  assert.doesNotMatch(home, /favicon-32x32|favicon-16x16/)
  assert.ok(home.includes('<link rel="manifest" href="/site.webmanifest">'))
  assert.ok(home.includes('<meta property="og:image" content="https://nirjar.me/og-image.webp">'))
  assert.ok(home.includes('<meta name="twitter:card" content="summary_large_image">'))
  assert.ok(home.includes('<meta name="twitter:site" content="@nirjxr">'))
  assert.ok(home.includes('src="/register-sw.js"'))
  assert.ok(home.includes("script-src 'self'"))
})

test("home external links and not-found canonical", () => {
  assert.match(home, /href="https:\/\/mlflow\.org"[^>]*target="_blank"/)
  assert.ok(notFound.includes('<link rel="canonical" href="https://nirjar.me/">'))
})

test("csp sync helpers hash, diff and rewrite", () => {
  assert.equal(hashInlineScript("abc"), "ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=")
  assert.deepEqual(diffHashes(["a", "b"], ["b", "c"]), { missing: ["a"], stale: ["c"] })
  assert.deepEqual(extractListedHashes("script-src 'self' 'sha256-x' 'sha256-y'"), ["x", "y"])
  const rewritten = replaceCspHashesInText("script-src 'self' 'sha256-old1' 'sha256-old2';", [
    "new1",
    "new2",
  ])
  assert.equal(rewritten, "script-src 'self' 'sha256-new1' 'sha256-new2';")
})

test("site-text helpers convert main content", () => {
  const html =
    '<main><div class="sheet-body"><h1>Hello</h1><p>Text <a href="/x">link</a>.</p><img src="/i.png" alt="hidden"></div><footer>Footer text</footer></main>'
  assert.ok(asSiteText(html).includes("HELLO"))
  assert.ok(asSiteText(html).includes("https://nirjar.me/x"))
  assert.ok(!asSiteText(html).includes("hidden"))
  assert.ok(!asSiteText(html).includes("Footer text"))
  const markdown = asMarkdown(html)
  assert.ok(markdown.includes("# Hello"))
  assert.ok(markdown.includes("[link](https://nirjar.me/x)"))
  assert.equal(escapeXml("a & <b>"), "a &amp; &lt;b&gt;")
})

test("built css guards against horizontal overflow", () => {
  assert.match(css, /html \{[^}]*overflow-x: clip;/)
  assert.match(css, /body \{[^}]*overflow-x: clip;/)
  assert.match(css, /\.page-shell \{[^}]*minmax\(0, var\(--sheet-width\)\)/)
  assert.match(css, /\.experience-logo \{[^}]*height: 100%;[^}]*object-fit: contain;/)
  assert.doesNotMatch(css, /100vw/)
  assert.doesNotMatch(css, /\.linux-logo/)
  assert.ok(home.includes('height="842"'))
  assert.doesNotMatch(home, /mixed-photo/)
  assert.match(css, /\.entry-item > :last-child \{[^}]*margin-bottom: 0;/)
  assert.match(css, /\.note-date \{[^}]*margin-top: 0\.75rem;/)
  assert.match(css, /\.note-article \{[^}]*margin-top: var\(--space-block\);/)
  assert.match(css, /\.section h2 \{[^}]*font-family: var\(--font-title\);/)
  assert.doesNotMatch(css, /\.terminal-head/)
  assert.match(css, /\.entry-item \{[^}]*padding-bottom: calc\(var\(--space-entry\) \* 0\.75\);/)
  assert.match(
    css,
    /\.entry-item \+ \.entry-item \{[^}]*padding-top: calc\(var\(--space-entry\) \* 0\.75\);/,
  )
  assert.match(css, /\.sheet \{[^}]*border-radius: var\(--sheet-radius\);/)
  assert.match(css, /\.page-shell \{[^}]*min-height: 100svh;/)
  assert.match(css, /body \{[^}]*min-height: 100svh;/)
  assert.match(css, /\.page-shell \{[^}]*min-height: 100vh;[^}]*min-height: 100svh;/)
  assert.match(css, /\.rail \{[^}]*justify-content: space-between;/)
  assert.match(css, /html \{[^}]*height: auto;/)
  assert.match(css, /\.sheet \{[^}]*padding-top: 1\.5rem;/)
  assert.match(css, /\.rail \{[^}]*padding: 0\.75rem 1\.25rem;/)
  assert.match(css, /\.sheet \{[^}]*flex: 1;/)
  assert.match(css, /\.page-shell \{[^}]*padding-bottom: 0;/)
  assert.match(css, /\.page-shell \{[^}]*align-items: stretch;/)
  assert.match(css, /\.footer-bar \{[^}]*flex-direction: column;/)
  assert.match(css, /\.footer-sep:first-child \{[^}]*display: none;/)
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
  await walk(new URL("../dist/", import.meta.url))
  let total = 0
  for (const file of files) {
    const { size } = await stat(file)
    total += size
    if (file.pathname.endsWith(".html")) assert.ok(size < 25 * 1024, file.pathname + " " + size)
    if (file.pathname.endsWith(".woff2")) assert.ok(size < 32 * 1024, file.pathname + " " + size)
  }
  assert.ok(total < 4 * 1024 * 1024, "dist total " + total)
  assert.ok(!files.some((file) => file.pathname.includes("Stilu")))
})

test("every built page keeps one h1 and accessible images and links", async () => {
  const pages = []
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const child = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir)
      if (entry.isDirectory()) await walk(child)
      else if (entry.name.endsWith(".html"))
        pages.push([child.pathname, await readFile(child, "utf8")])
    }
  }
  await walk(new URL("../dist/", import.meta.url))
  assert.equal(pages.length, 13)
  for (const [path, page] of pages) {
    const headings = (page.match(/<h1\b/g) || []).length
    // The standalone resume page is only a full-screen PDF embed.
    assert.equal(headings, path.endsWith("/resume/index.html") ? 0 : 1, path)
    for (const img of page.matchAll(/<img\b[^>]*>/g)) {
      assert.match(img[0], /\salt="[^"]*"/, path)
    }
    for (const anchor of page.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
      const text = anchor[1]
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim()
      assert.ok(
        text || /\baria-label="[^"]+"/.test(anchor[0]),
        path + ": " + anchor[0].slice(0, 80),
      )
    }
  }
})

test("built stylesheets ship every component style", async () => {
  const files = (await readdir(new URL("../dist/_astro/", import.meta.url))).filter((file) =>
    file.endsWith(".css"),
  )
  const built = (
    await Promise.all(
      files.map((file) => readFile(new URL("../dist/_astro/" + file, import.meta.url), "utf8")),
    )
  ).join("\n")
  for (const selector of [".experience-body", ".experience-logo", ".game-grid", ".timeline"]) {
    assert.ok(built.includes(selector), selector)
  }
})
