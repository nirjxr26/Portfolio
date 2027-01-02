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
    "https://www.nirjar.me/",
    "https://www.nirjar.me/notes/eight-shifts-to-watch-in-2027/",
    "https://www.nirjar.me/notes/games-ive-played/",
    "https://www.nirjar.me/notes/pretty-is-not-the-same-as-clear/",
    "https://www.nirjar.me/notes/teaching-how-to-code-is-broken/",
    "https://www.nirjar.me/projects/",
    "https://www.nirjar.me/resume/",
  ]) {
    assert.ok(sitemap.includes("<loc>" + url + "</loc>"), url)
  }
  assert.equal((sitemap.match(/<loc>/g) || []).length, 7)
  for (const url of ["/feed.json", "/rss.xml", "/resume.json", "/api/status", "/api/projects"]) {
    assert.ok(!sitemap.includes("<loc>https://www.nirjar.me" + url + "</loc>"), url)
  }
  assert.doesNotMatch(sitemap, /<changefreq>hourly<\/changefreq>/)
  assert.ok(rss.includes("<generator>nirjar.me prerender</generator>"))
  assert.ok(rss.includes("<category>Society</category>"))
  assert.ok(rss.includes("<category>Design</category>"))
  assert.equal(feedJson.favicon, "https://www.nirjar.me/favicon.ico?v=6")
  assert.deepEqual(feedJson.items[0].tags, ["Society"])
  assert.deepEqual(feedJson.items[1].tags, ["Games"])
  assert.deepEqual(feedJson.items[2].tags, ["Education"])
  assert.deepEqual(feedJson.items[3].tags, ["Design"])
  assert.ok(llms.startsWith("# Nirjar Goswami\n"))
  assert.ok(llms.includes("- Email: nirjargoswami2626@gmail.com"))
  assert.ok(llms.includes("- RSS feed: https://www.nirjar.me/rss.xml"))
  assert.ok(indexMd.includes('rss: "https://www.nirjar.me/rss.xml"'))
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
  assert.ok(humans.includes("Security policy: https://www.nirjar.me/.well-known/security.txt"))
  assert.ok(humans.includes("RSS feed: https://www.nirjar.me/rss.xml"))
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
  assert.equal(apiStatus.kind, "build-info")
  assert.equal(apiStatus.snapshot, true)
  assert.match(apiStatus.generated_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  assert.equal("timestamp" in apiStatus, false)
  assert.equal(apiStatus.checks.build, "ok")
  assert.equal(apiStatus.checks.security_headers, "configured")
  assert.equal(apiStatus.checks.static_assets, "generated")
  const apiProjects = JSON.parse(
    await readFile(new URL("../../dist/api/projects", import.meta.url), "utf8"),
  )
  assert.equal(apiProjects.projects.length, 10)
  assert.equal(apiProjects.projects[0].case_study, "/projects/#bastion")
  const security = await readFile(
    new URL("../../dist/.well-known/security.txt", import.meta.url),
    "utf8",
  )
  assert.ok(security.includes("Contact: mailto:nirjargoswami2626@gmail.com"))
  assert.match(security, /^Expires: /m)
  assert.ok(security.includes("Canonical: https://www.nirjar.me/.well-known/security.txt"))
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
  const apiHeaders = vercel.headers.find((header) => header.source === "/api/(.*)")
  assert.ok(
    apiHeaders.headers.some(
      (header) =>
        header.key === "Content-Type" && header.value === "application/json; charset=utf-8",
    ),
    "/api/(.*)",
  )
  for (const source of ["/assets/(.*)"]) {
    const cacheHeaders = vercel.headers.find((header) => header.source === source)
    assert.ok(
      cacheHeaders.headers.some(
        (header) =>
          header.key === "Cache-Control" &&
          header.value.includes("max-age=31536000") &&
          header.value.includes("immutable"),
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
  assert.match(css, /url\("\/fonts\/Stilu-Regular\.woff2\?v=1"\)/)
  assert.doesNotMatch(css, /akt\.woff2/)
  const serviceWorker = await readFile(new URL("../../dist/sw.js", import.meta.url), "utf8")
  assert.ok(serviceWorker.includes("nirjar-portfolio-v8"))
  assert.ok(serviceWorker.includes('"/assets/brand/favicon.svg?v=6"'))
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
    "assets/brand/apple-touch-icon.png",
    "assets/brand/favicons/favicon-192x192.svg",
    "assets/brand/favicons/favicon-512x512.svg",
    "assets/brand/favicons/favicon-192x192.png",
    "assets/brand/favicons/favicon-512x512.png",
    "fonts/Stilu-Regular.woff2",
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
    home.includes('<link rel="icon" href="/favicon.ico?v=6" sizes="any" type="image/x-icon">'),
  )
  assert.ok(
    home.includes(
      '<link rel="preload" href="/fonts/Stilu-Regular.woff2?v=1" as="font" type="font/woff2" crossorigin>',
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

test("host, legacy URLs and trailing slashes redirect permanently", () => {
  const hostRedirect = vercel.redirects.find((redirect) =>
    redirect.has?.some(
      (condition) => condition.type === "host" && condition.value === "^nirjar\\.me$",
    ),
  )
  assert.ok(hostRedirect)
  assert.equal(hostRedirect.source, "/:path*")
  assert.equal(hostRedirect.destination, "https://www.nirjar.me/:path*")
  assert.equal(hostRedirect.permanent, true)
  const blogRedirect = vercel.redirects.find(
    (redirect) =>
      redirect.source === "/:path*" &&
      redirect.has?.some(
        (condition) => condition.type === "host" && condition.value === "^blog\\.nirjar\\.me$",
      ),
  )
  assert.ok(blogRedirect)
  assert.equal(blogRedirect.destination, "https://www.nirjar.me/")

  const redirectFor = (source) =>
    vercel.redirects.find((redirect) => redirect.source === source && !redirect.has)
  for (const [source, destination] of [
    ["/projects", "/projects/"],
    ["/resume", "/resume/"],
    ["/notes/:slug", "/notes/:slug/"],
    ["/sitemap", "/sitemap.xml"],
    ["/articles", "/"],
    ["/articles/a-100ms-rust-site-verifier", "/projects/#parapet"],
    ["/articles/how-vaultlock-reliably-fetches-brand-logos", "/projects/#vaultlock"],
    [
      "/articles/coding-is-taught-wrong-and-ai-exposed-it",
      "/notes/teaching-how-to-code-is-broken/",
    ],
    ["/articles/making-technical-debt-visible-with-sonarqube", "/"],
    ["/articles/why-i-switched-to-zed", "/"],
    ["/legal", "/"],
    ["/works", "/projects/"],
    ["/works/trace", "/projects/#trace"],
    ["/works/kost", "/projects/#kost"],
    ["/works/bastion", "/projects/#bastion"],
    ["/works/hookdrop", "/projects/#hookdrop"],
    ["/projects/kost/", "/projects/#kost"],
    ["/projects/parapet/", "/projects/#parapet"],
  ]) {
    const redirect = redirectFor(source)
    assert.ok(redirect, source)
    assert.equal(redirect.destination, destination, source)
    assert.equal(redirect.permanent, true, source)
  }
  const postgresSlug = "allow-remote-postgresql-without-opening-it-to-the-world"
  assert.ok(
    !vercel.redirects.some(
      (redirect) =>
        redirect.source.includes(postgresSlug) ||
        redirect.destination.includes(postgresSlug) ||
        redirect.source.startsWith("/articles/:"),
    ),
  )
})

test("installable icons, touch icon, manifest and lazy below-fold image are consistent", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("../../dist/site.webmanifest", import.meta.url), "utf8"),
  )
  assert.equal(manifest.theme_color, "#ffffff")
  assert.ok(home.includes('<meta name="theme-color" content="#ffffff">'))
  assert.deepEqual(
    manifest.icons.map((icon) => [icon.src, icon.sizes, icon.type]),
    [
      ["/assets/brand/favicons/favicon-192x192.png?v=6", "192x192", "image/png"],
      ["/assets/brand/favicons/favicon-512x512.png?v=6", "512x512", "image/png"],
    ],
  )
  assert.match(
    home,
    /<link rel="apple-touch-icon" href="\/assets\/brand\/apple-touch-icon\.png\?v=6" sizes="180x180" type="image\/png">/,
  )
  const png = await readFile(
    new URL("../../dist/assets/brand/apple-touch-icon.png", import.meta.url),
  )
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const toolsImg = [...home.matchAll(/<img\b[^>]*>/g)]
    .map((match) => match[0])
    .find((tag) => tag.includes("/_astro/tools."))
  assert.ok(toolsImg)
  assert.ok(toolsImg.includes('loading="lazy"'))
  assert.ok(!toolsImg.includes('loading="eager"'))
  await access(new URL("../../SECURITY.md", import.meta.url))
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
  assert.ok(asSiteText(html).includes("https://www.nirjar.me/x"))
  assert.ok(!asSiteText(html).includes("hidden"))
  assert.ok(!asSiteText(html).includes("Footer text"))
  const markdown = asMarkdown(html)
  assert.ok(markdown.includes("# Hello"))
  assert.ok(markdown.includes("[link](https://www.nirjar.me/x)"))
  assert.equal(escapeXml("a & <b>"), "a &amp; &lt;b&gt;")
})
