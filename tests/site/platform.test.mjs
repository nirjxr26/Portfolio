import test from "node:test"
import assert from "node:assert/strict"
import {
  home,
  sitemap,
  llms,
  indexMd,
  humans,
  rss,
  feedJson,
  vercel,
  css,
  access,
  readFile,
  diffHashes,
  extractListedHashes,
  hashInlineScript,
  replaceCspHashesInText,
  asMarkdown,
  asSiteText,
  escapeXml,
} from "./support/site.mjs"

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
    await readFile(new URL("../../dist/resume.json", import.meta.url), "utf8"),
  )
  assert.equal(resumeJson.basics.name, "Nirjar Goswami")
  assert.equal(resumeJson.education.length, 2)
  assert.equal(resumeJson.projects.length, 10)
  assert.deepEqual(
    resumeJson.basics.profiles.map((profile) => profile.network),
    ["GitHub", "LinkedIn", "X"],
  )
  const apiStatus = JSON.parse(
    await readFile(new URL("../../dist/api/status", import.meta.url), "utf8"),
  )
  assert.equal(apiStatus.status, "ok")
  assert.equal(apiStatus.service, "nirjar.me")
  assert.equal(apiStatus.checks.security_headers, "enforced")
  const apiProjects = JSON.parse(
    await readFile(new URL("../../dist/api/projects", import.meta.url), "utf8"),
  )
  assert.equal(apiProjects.projects.length, 10)
  assert.equal(apiProjects.projects[0].case_study, "/projects#bastion")
  const security = await readFile(
    new URL("../../dist/.well-known/security.txt", import.meta.url),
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
  const serviceWorker = await readFile(new URL("../../dist/sw.js", import.meta.url), "utf8")
  assert.ok(serviceWorker.includes("nirjar-portfolio-v7"))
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
    "assets/brand/favicon.svg",
    "assets/brand/apple-touch-icon.svg",
    "assets/brand/favicons/favicon-192x192.svg",
    "assets/brand/favicons/favicon-512x512.svg",
    "fonts/akt.woff2",
    "favicon.ico",
  ]) {
    await access(new URL("../../dist/" + file, import.meta.url))
  }
  const faviconSvg = await readFile(
    new URL("../../dist/assets/brand/favicon.svg", import.meta.url),
    "utf8",
  )
  assert.ok(faviconSvg.includes('fill="#000"'))
  assert.ok(!faviconSvg.includes("#2878ff"))
  await assert.rejects(access(new URL("../../dist/og-image.webp", import.meta.url)))
  assert.ok(
    home.includes('<link rel="icon" href="/favicon.ico?v=5" sizes="any" type="image/x-icon">'),
  )
  assert.ok(
    home.includes(
      '<link rel="preload" href="/fonts/akt.woff2?v=1" as="font" type="font/woff2" crossorigin>',
    ),
  )
  assert.doesNotMatch(home, /favicon-32x32|favicon-16x16/)
  assert.ok(home.includes('<link rel="manifest" href="/site.webmanifest">'))
  assert.doesNotMatch(home, /og:image|twitter:image|og-image/i)
  assert.ok(home.includes('<meta name="twitter:card" content="summary">'))
  assert.ok(home.includes('<meta name="twitter:site" content="@nirjxr">'))
  assert.ok(home.includes('src="/register-sw.js"'))
  assert.ok(home.includes("script-src 'self'"))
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

test("site-files helpers convert main content", () => {
  const html =
    '<main><div class="page-body"><h1>Hello</h1><p>Text <a href="/x">link</a>.</p><img src="/i.png" alt="hidden"></div><footer>Footer text</footer></main>'
  assert.ok(asSiteText(html).includes("HELLO"))
  assert.ok(asSiteText(html).includes("https://nirjar.me/x"))
  assert.ok(!asSiteText(html).includes("hidden"))
  assert.ok(!asSiteText(html).includes("Footer text"))
  const markdown = asMarkdown(html)
  assert.ok(markdown.includes("# Hello"))
  assert.ok(markdown.includes("[link](https://nirjar.me/x)"))
  assert.equal(escapeXml("a & <b>"), "a &amp; &lt;b&gt;")
})
