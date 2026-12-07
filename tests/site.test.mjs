import test from "node:test"
import assert from "node:assert/strict"
import { access, readFile } from "node:fs/promises"
import { createHash } from "node:crypto"

const home = await readFile(new URL("../dist/index.html", import.meta.url), "utf8")
const projects = await readFile(new URL("../dist/projects/index.html", import.meta.url), "utf8")
const notesIndex = await readFile(new URL("../dist/notes/index.html", import.meta.url), "utf8")
const note = await readFile(new URL("../dist/notes/pretty-is-not-the-same-as-clear/index.html", import.meta.url), "utf8")
const sitemap = await readFile(new URL("../dist/sitemap.xml", import.meta.url), "utf8")
const robots = await readFile(new URL("../dist/robots.txt", import.meta.url), "utf8")
const llms = await readFile(new URL("../dist/llms.txt", import.meta.url), "utf8")
const indexMd = await readFile(new URL("../dist/index.md", import.meta.url), "utf8")
const notFound = await readFile(new URL("../dist/404.html", import.meta.url), "utf8")
const resumePage = await readFile(new URL("../dist/resume/index.html", import.meta.url), "utf8")
const sitemapPage = await readFile(new URL("../dist/sitemap/index.html", import.meta.url), "utf8")
const humans = await readFile(new URL("../dist/humans.txt", import.meta.url), "utf8")
const rss = await readFile(new URL("../dist/rss.xml", import.meta.url), "utf8")
const feedJson = JSON.parse(await readFile(new URL("../dist/feed.json", import.meta.url), "utf8"))
const vercel = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"))
const cssFiles = ["foundations.css", "layout.css", "components/section.css", "components/links.css", "components/breadcrumbs.css", "components/connect.css", "components/catalog.css", "components/timeline.css", "pages/home.css", "pages/notes.css", "pages/not-found.css", "pages/resume.css", "pages/sitemap.css"]
const css = (await Promise.all(cssFiles.map((file) => readFile(new URL(`../src/styles/${file}`, import.meta.url), "utf8")))).join("\n")

test("production pages keep their main landmark and restrictive policy", () => {
  for (const [page, schemaType] of [[home, "ProfilePage"], [projects, "CollectionPage"], [notesIndex, "CollectionPage"], [note, "BlogPosting"], [notFound, "WebPage"], [resumePage, "WebPage"], [sitemapPage, "WebPage"]]) {
    assert.match(page, /<main\b/)
    assert.ok(page.includes('class="sheet-body"'))
    assert.match(page, /http-equiv="Content-Security-Policy"/)
    const scripts = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    const ldScripts = scripts.filter((script) => /type="application\/ld\+json"/.test(script[1]))
    assert.equal(ldScripts.length, 1)
    const hash = createHash("sha256").update(ldScripts[0][2]).digest("base64")
    assert.ok(page.includes(`script-src 'self' 'sha256-${hash}'`))
    const headerCSP = vercel.headers[0].headers.find((header) => header.key === "Content-Security-Policy").value
    assert.ok(headerCSP.includes(`'sha256-${hash}'`))
    assert.doesNotMatch(page, /<style\b|\sstyle=/i)
    const schema = JSON.parse(ldScripts[0][2])
    assert.equal(schema["@context"], "https://schema.org")
    assert.ok(schema["@graph"].some((item) => item["@type"] === "Person" && item.name === "Nirjar Goswami"))
    assert.ok(schema["@graph"].some((item) => item["@type"] === "WebSite" && item.url === "https://nirjar.me/"))
    assert.ok(schema["@graph"].some((item) => item["@type"] === schemaType))
  }
})

test("featured project links resolve to distinct project entries", () => {
  for (const name of ["bastion", "trace"]) {
    assert.ok(home.includes(`/projects#${name}`))
    assert.ok(projects.includes(`id="${name}"`))
  }
})

test("project source links have distinct accessible labels", () => {
  for (const name of ["Bastion", "Trace", "HookDrop", "Kost", "Canopy", "VaultLock", "SmartFlow", "DeployLens", "BlamLess"]) {
    assert.ok(projects.includes(`aria-label="View ${name} source code"`))
  }
})

test("SEO metadata and crawler files identify both pages", () => {
  for (const [page, url] of [[home, "https://nirjar.me/"], [projects, "https://nirjar.me/projects/"], [notesIndex, "https://nirjar.me/notes/"], [note, "https://nirjar.me/notes/pretty-is-not-the-same-as-clear/"], [sitemapPage, "https://nirjar.me/sitemap/"]]) {
    assert.ok(page.includes(`<link rel="canonical" href="${url}">`))
    assert.match(page, /<meta name="description" content="[^"]+"/)
    assert.match(page, /<meta property="og:title" content="[^"]+"/)
    assert.ok(page.includes(`<meta property="og:url" content="${url}">`))
    assert.ok(sitemap.includes(`<loc>${url}</loc>`))
  }
  assert.match(robots, /Sitemap: https:\/\/nirjar\.me\/sitemap\.xml/)
  assert.doesNotMatch(sitemap, /404|index\.md|robots\.txt/)
  assert.match(notFound, /Page not found/)
  assert.ok(notFound.includes('href="/projects"'))
  assert.doesNotMatch(notFound, /<aside class="rail"/)
  assert.doesNotMatch(home, /rail-socials|<aside class="rail"/)
  assert.doesNotMatch(projects, /rail-socials|<aside class="rail"/)
  assert.match(notFound, /class="page-shell"/)
  assert.doesNotMatch(notFound, /page-shell-single/)
  assert.match(notFound, /class="sheet sheet-not-found"/)
})

test("crawler rules, humans.txt and llms.txt reflect the built site", () => {
  assert.match(home, /content="Based in Ahmedabad, Gujarat, India, mostly working on DevOps, cloud and cybersecurity\."/)
  assert.match(robots, /User-agent: \*\s+Allow: \//)
  for (const agent of ["GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Google-Extended", "Applebot-Extended", "Meta-ExternalAgent", "Bytespider"]) {
    assert.ok(robots.includes(`User-agent: ${agent}\n`))
  }
  assert.match(robots, /User-agent: Bytespider\s+Disallow: \//)
  assert.match(llms, /Based in Ahmedabad/)
  assert.match(llms, /HOOKDROP/)
  assert.match(llms, /https:\/\/github\.com\/nirjxr26\/HookDrop/)
  assert.match(indexMd, /^---\ntitle: "Nirjar Goswami"/m)
  assert.match(indexMd, /## Tools/)
  assert.match(indexMd, /\[Resume\]\(https:\/\/nirjar\.me\/resume\)/)
  assert.match(indexMd, /local-first TUI forensic tool/)
  assert.match(projects, /local-first TUI forensic tool/)
  assert.doesNotMatch(home, /Every choice has a price/)
  assert.match(humans, /Stack: Astro, TypeScript, CSS/)
})

test("resume PDF is built, shown inline on the resume page, and linked from the sheet footer", async () => {
  await access(new URL("../dist/resume.pdf", import.meta.url))
  assert.ok(home.includes('href="/resume"'))
  assert.ok(projects.includes('href="/resume"'))
  assert.ok(resumePage.includes('data="/resume.pdf"'))
  assert.ok(resumePage.includes('href="/resume.pdf"'))
})

test("education entries link to official university websites", () => {
  for (const url of ["https://www.glsuniversity.ac.in/", "https://www.charusat.ac.in/"]) {
    assert.ok(home.includes(`href="${url}"`))
  }
})

test("unused fonts and university logos are not deployed", async () => {
  for (const file of ["../dist/fonts/Teko-Bold.ttf", "../dist/fonts/Teko-SemiBold.ttf", "../dist/assets/education/charusat.png", "../dist/assets/education/gls.webp"]) {
    await assert.rejects(access(new URL(file, import.meta.url)))
  }
})

test("every page uses the index sheet width token", () => {
  assert.match(css, /--sheet-width:\s*828px/)
  assert.match(css, /\.page-shell\s*{[^}]*grid-template-columns:\s*minmax\(0, var\(--sheet-width\)\)/)
  assert.match(css, /grid-template-columns:\s*minmax\(0, var\(--sheet-width\)\)/)
  assert.match(css, /\.sheet-not-found\s*{[^}]*height:\s*calc\(100dvh - 4rem\)/)
})

test("hover URL previews derive from href without duplicated data attributes", () => {
  assert.ok(home.includes('href="https://mlflow.org"'))
  assert.ok(home.includes('href="/projects#bastion"'))
  assert.ok(home.includes('href="https://github.com/nirjxr26"'))
  assert.ok(home.includes('href="/resume"'))
  assert.ok(projects.includes('href="https://github.com/nirjxr26/Bastion"'))
  assert.doesNotMatch(css, /#0b3d75/)
  assert.doesNotMatch(home, /data-url=/)
  assert.doesNotMatch(projects, /data-url=/)
  assert.match(css, /content:\s*attr\(href\)/)
  assert.doesNotMatch(css, /data-url/)
})

test("home links to the standalone published note page", () => {
  assert.match(home, /<h2>Notes<\/h2>/)
  assert.ok(home.includes('href="/notes/pretty-is-not-the-same-as-clear"'))
  assert.ok(home.includes("Pretty Is Not the Same as Clear"))
  assert.doesNotMatch(home, /I'd rather build something that answers their questions first/)
  assert.ok(note.includes('<h1 class="page-title">Notes</h1>'))
  assert.ok(note.includes('<h2 class="note-title">Pretty Is Not the Same as Clear</h2>'))
  assert.ok(note.includes('datetime="2026-12-03"'))
  assert.ok(note.includes('href="https://nirjxr26.github.io/Portfolio/"'))
  assert.doesNotMatch(note, /old-homepage|This is what my old one looked like/)
  assert.ok(note.replace(/\s+/g, " ").includes("rather build something that answers their questions first"))
  assert.ok(sitemap.includes("<loc>https://nirjar.me/notes/pretty-is-not-the-same-as-clear/</loc>"))
  assert.ok(llms.includes("Pretty Is Not the Same as Clear"))
  assert.ok(notesIndex.includes('href="/notes/pretty-is-not-the-same-as-clear"'))
  assert.ok(notesIndex.includes('class="sheet-body"'))
  assert.doesNotMatch(notesIndex, /Short notes on design/)
  assert.doesNotMatch(notesIndex, /Published on:/)
})

test("content pages show breadcrumbs above the shared footer separator", () => {
  for (const page of [home, projects, notesIndex, note]) {
    const breadcrumbs = page.indexOf('class="breadcrumbs"')
    const footerBar = page.indexOf('class="footer-bar"')
    assert.ok(breadcrumbs >= 0)
    assert.ok(footerBar > breadcrumbs)
    assert.ok(page.includes('aria-label="Breadcrumb"'))
    assert.ok(page.includes('<span class="breadcrumbs-label">Navigation</span>'))
    assert.ok(page.includes('<span class="breadcrumb-prefix" aria-hidden="true">~ /</span>'))
  }
  assert.ok(note.includes('href="/notes"'))
  assert.doesNotMatch(notFound, /breadcrumbs|footer-bar/)
})

test("pages expose robots meta, with noindex on the 404 page", () => {
  for (const page of [home, projects, notesIndex, note, resumePage, sitemapPage]) {
    assert.match(page, /<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">/)
  }
  assert.match(notFound, /<meta name="robots" content="noindex, nofollow">/)
})

test("content pages emit BreadcrumbList schema matching visible breadcrumbs", () => {
  const cases = [
    [home, [["Home", "https://nirjar.me/"]]],
    [projects, [["Home", "https://nirjar.me/"], ["Projects", "https://nirjar.me/projects/"]]],
    [notesIndex, [["Home", "https://nirjar.me/"], ["Notes", "https://nirjar.me/notes/"]]],
    [note, [["Home", "https://nirjar.me/"], ["Notes", "https://nirjar.me/notes/"], ["Pretty Is Not the Same as Clear", "https://nirjar.me/notes/pretty-is-not-the-same-as-clear/"]]],
    [resumePage, [["Home", "https://nirjar.me/"], ["Resume", "https://nirjar.me/resume/"]]],
    [sitemapPage, [["Home", "https://nirjar.me/"], ["Sitemap", "https://nirjar.me/sitemap/"]]],
  ]
  for (const [page, expected] of cases) {
    const schema = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
    const list = schema["@graph"].find((item) => item["@type"] === "BreadcrumbList")
    assert.ok(list)
    assert.deepEqual(list.itemListElement.map((item) => [item.name, item.item]), expected)
    assert.deepEqual(list.itemListElement.map((item) => item.position), expected.map((_, index) => index + 1))
  }
  const notFoundSchema = JSON.parse(notFound.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.ok(!notFoundSchema["@graph"].some((item) => item["@type"] === "BreadcrumbList"))
})

test("note BlogPosting schema includes dateModified", () => {
  const schema = JSON.parse(note.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  const posting = schema["@graph"].find((item) => item["@type"] === "BlogPosting")
  assert.equal(posting.datePublished, "2026-12-03")
  assert.equal(posting.dateModified, "2026-12-06")
})

test("pages advertise RSS and JSON feeds and the feeds list published notes", () => {
  for (const page of [home, projects, notesIndex, note, resumePage, sitemapPage, notFound]) {
    assert.ok(page.includes('<link rel="alternate" type="application/rss+xml" title="Nirjar Goswami" href="/rss.xml">'))
    assert.ok(page.includes('<link rel="alternate" type="application/feed+json" title="Nirjar Goswami" href="/feed.json">'))
  }
  assert.match(rss, /<rss version="2.0"/)
  assert.ok(rss.includes("<link>https://nirjar.me/notes/pretty-is-not-the-same-as-clear/</link>"))
  assert.ok(rss.includes("<pubDate>Thu, 03 Dec 2026 00:00:00 GMT</pubDate>"))
  assert.ok(rss.includes("<lastBuildDate>Sun, 06 Dec 2026 00:00:00 GMT</lastBuildDate>"))
  assert.ok(rss.includes('<atom:link href="https://nirjar.me/rss.xml" rel="self" type="application/rss+xml" />'))
  assert.equal(feedJson.version, "https://jsonfeed.org/version/1.1")
  assert.equal(feedJson.feed_url, "https://nirjar.me/feed.json")
  assert.equal(feedJson.items.length, 1)
  assert.equal(feedJson.items[0].url, "https://nirjar.me/notes/pretty-is-not-the-same-as-clear/")
  assert.equal(feedJson.items[0].date_published, "2026-12-03T00:00:00Z")
  assert.equal(feedJson.items[0].date_modified, "2026-12-06T00:00:00Z")
  assert.ok(sitemap.includes("<loc>https://nirjar.me/rss.xml</loc>"))
  assert.ok(sitemap.includes("<loc>https://nirjar.me/feed.json</loc>"))
})

test("footer mentions RSS right after Resume", () => {
  for (const page of [home, projects, notesIndex, note]) {
    const footer = page.slice(page.indexOf('class="footer-bar"'))
    assert.ok(footer.length > 0)
    const resume = footer.indexOf("Resume")
    const rss = footer.indexOf("RSS")
    assert.ok(resume >= 0)
    assert.ok(rss > resume)
    assert.ok(footer.includes('href="/rss.xml"'))
  }
})

test("Connect section sits below the navigation breadcrumbs with all icons", () => {
  for (const page of [home, projects, notesIndex, note]) {
    const nav = page.indexOf('class="breadcrumbs"')
    const connect = page.indexOf('class="connect"')
    const footerBar = page.indexOf('class="footer-bar"')
    assert.ok(nav >= 0)
    assert.ok(connect > nav)
    assert.ok(footerBar > connect)
    const section = page.slice(connect, footerBar)
    assert.ok(section.includes(">Connect<"))
    for (const href of ["mailto:nirjargoswami2626@gmail.com", "https://x.com/nirjxr", "https://github.com/nirjxr26", "https://www.linkedin.com/in/nirjxr"]) {
      assert.ok(section.includes('href="' + href + '"'), href)
    }
    for (const label of ["Email", "X", "GitHub", "LinkedIn"]) {
      assert.ok(section.includes(">" + label + "<"), label)
    }
    assert.equal(section.match(/<svg\b/g).length, 4)
    assert.doesNotMatch(section, /href="\/rss\.xml"/)
    assert.doesNotMatch(section, /resume\.pdf/)
  }
  assert.match(css, /\.connect-link \{[^}]*color: var\(--muted\);[^}]*text-decoration: underline;/)
  assert.doesNotMatch(css, /\.connect-link \{[^}]*color: var\(--link\)/)
  assert.doesNotMatch(notFound, /class="connect"/)
})

test("machine services match old-site artefacts", async () => {
  for (const url of ["https://nirjar.me/resume/", "https://nirjar.me/feed.json", "https://nirjar.me/rss.xml", "https://nirjar.me/resume.json", "https://nirjar.me/api/status", "https://nirjar.me/api/projects"]) {
    assert.ok(sitemap.includes("<loc>" + url + "</loc>"), url)
  }
  assert.match(sitemap, /<lastmod>2026-12-06<\/lastmod>\s*<changefreq>hourly<\/changefreq>\s*<priority>0\.5<\/priority>/)
  assert.ok(rss.includes("<generator>nirjar.me prerender</generator>"))
  assert.ok(rss.includes("<category>Design</category>"))
  assert.equal(feedJson.favicon, "https://nirjar.me/assets/brand/favicon.svg")
  assert.deepEqual(feedJson.items[0].tags, ["Design"])
  assert.ok(llms.startsWith("# Nirjar Goswami\n"))
  assert.ok(llms.includes("- Email: nirjargoswami2626@gmail.com"))
  assert.ok(llms.includes("- RSS feed: https://nirjar.me/rss.xml"))
  assert.ok(indexMd.includes('rss: "https://nirjar.me/rss.xml"'))
  const rssHeaders = vercel.headers.find((header) => header.source === "/rss.xml")
  assert.ok(rssHeaders.headers.some((header) => header.key === "Content-Type" && header.value.includes("application/rss+xml")))
  const feedHeaders = vercel.headers.find((header) => header.source === "/feed.json")
  assert.ok(feedHeaders.headers.some((header) => header.key === "Content-Type" && header.value.includes("application/feed+json")))
  assert.match(humans, /RFC 9116/)
  assert.ok(humans.includes("Security policy: https://nirjar.me/.well-known/security.txt"))
  assert.ok(humans.includes("RSS feed: https://nirjar.me/rss.xml"))
  assert.ok(humans.includes("Hosting: Vercel"))
  const resumeJson = JSON.parse(await readFile(new URL("../dist/resume.json", import.meta.url), "utf8"))
  assert.equal(resumeJson.basics.name, "Nirjar Goswami")
  assert.equal(resumeJson.education.length, 2)
  assert.equal(resumeJson.projects.length, 9)
  assert.deepEqual(resumeJson.basics.profiles.map((profile) => profile.network), ["GitHub", "LinkedIn", "X"])
  const apiStatus = JSON.parse(await readFile(new URL("../dist/api/status", import.meta.url), "utf8"))
  assert.equal(apiStatus.status, "ok")
  assert.equal(apiStatus.service, "nirjar.me")
  assert.equal(apiStatus.checks.security_headers, "enforced")
  const apiProjects = JSON.parse(await readFile(new URL("../dist/api/projects", import.meta.url), "utf8"))
  assert.equal(apiProjects.projects.length, 9)
  assert.equal(apiProjects.projects[0].case_study, "/projects#bastion")
  const security = await readFile(new URL("../dist/.well-known/security.txt", import.meta.url), "utf8")
  assert.ok(security.includes("Contact: mailto:nirjargoswami2626@gmail.com"))
  assert.match(security, /^Expires: /m)
  assert.ok(security.includes("Canonical: https://nirjar.me/.well-known/security.txt"))
  assert.ok(vercel.redirects.some((redirect) => redirect.source === "/security.txt" && redirect.destination === "/.well-known/security.txt" && redirect.permanent))
  assert.ok(!vercel.rewrites?.some((rewrite) => rewrite.source === "/resume"))
  const pdfHeaders = vercel.headers.find((header) => header.source === "/resume.pdf")
  assert.ok(pdfHeaders)
  assert.ok(pdfHeaders.headers.some((header) => header.key === "X-Frame-Options" && header.value === "SAMEORIGIN"))
  assert.ok(vercel.headers.indexOf(pdfHeaders) > vercel.headers.findIndex((header) => header.source === "/(.*)"))
  const securityHeaders = vercel.headers.find((header) => header.source === "/.well-known/security.txt")
  assert.ok(securityHeaders.headers.some((header) => header.key === "Content-Type" && header.value.includes("text/plain")))
  for (const file of ["site.webmanifest", "sw.js", "register-sw.js", "og-image.webp", "assets/brand/favicon.svg", "assets/brand/apple-touch-icon.svg", "fonts/f-m100.woff2"]) {
    await access(new URL("../dist/" + file, import.meta.url))
  }
  assert.ok(home.includes('<link rel="icon" type="image/svg+xml" href="/assets/brand/favicon.svg">'))
  assert.ok(home.includes('<link rel="manifest" href="/site.webmanifest">'))
  assert.ok(home.includes('<meta property="og:image" content="https://nirjar.me/og-image.webp">'))
  assert.ok(home.includes('<meta name="twitter:card" content="summary_large_image">'))
  assert.ok(home.includes('<meta name="twitter:site" content="@nirjxr">'))
  assert.ok(home.includes('src="/register-sw.js"'))
  assert.ok(home.includes("script-src 'self'"))
})

test("sitemap page shows tree of pages, subpages and others", () => {
  assert.ok(sitemapPage.replace(/\s+/g, " ").includes("An index of all public pages and external links available on this website, in one place."))
  assert.match(css, /font-family: "PortfolioMono"/)
  assert.doesNotMatch(css, /\.sitemap-tree \{[^}]*font-weight:/)
  assert.match(css, /\.sitemap-tree \{[^}]*color: var\(--ink\);/)
  for (const label of ["nirjar.me/", "index.md/", "[ Agent view ]", "projects/", "notes/", "pretty-is-not-the-same-as-clear/", "resume/", "sitemap/"]) {
    assert.ok(sitemapPage.includes(label), label)
  }
  for (const href of ["/index.md", "/projects/", "/notes/", "/notes/pretty-is-not-the-same-as-clear/", "/resume/", "/sitemap/"]) {
    assert.ok(sitemapPage.includes('href="' + href + '"'), href)
  }
  assert.doesNotMatch(sitemapPage, />api\//)
  assert.doesNotMatch(sitemapPage, />Others</)
  assert.doesNotMatch(sitemapPage, /humans\.txt/)
  assert.doesNotMatch(sitemapPage, />bastion\//)
  const mainContent = sitemapPage.slice(0, sitemapPage.indexOf("<footer"))
  assert.doesNotMatch(mainContent, /Disclaimer: All links below/)
  assert.doesNotMatch(mainContent, /href="https:\/\/github\.com\/nirjxr26"/)
  assert.doesNotMatch(mainContent, /href="https:\/\/x\.com\/nirjxr"/)
  assert.doesNotMatch(mainContent, /href="https:\/\/www\.linkedin\.com\/in\/nirjxr"/)
  assert.ok(sitemap.includes("<loc>https://nirjar.me/sitemap/</loc>"))
  assert.ok(home.includes(">Site Map<"))
  assert.ok(home.includes('href="/sitemap"'))
})
