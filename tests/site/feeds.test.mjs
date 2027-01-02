import test from "node:test"
import assert from "node:assert/strict"
import { home, projects, note, sitemap, notFound, rss, feedJson, css } from "./support/site.mjs"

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
  assert.ok(rss.includes("<link>https://www.nirjar.me/notes/eight-shifts-to-watch-in-2027/</link>"))
  assert.ok(
    rss.includes("<link>https://www.nirjar.me/notes/pretty-is-not-the-same-as-clear/</link>"),
  )
  assert.ok(rss.includes("<pubDate>Thu, 03 Dec 2026 00:00:00 GMT</pubDate>"))
  assert.ok(rss.includes("<lastBuildDate>Fri, 01 Jan 2027 00:00:00 GMT</lastBuildDate>"))
  assert.ok(
    rss.includes(
      '<atom:link href="https://www.nirjar.me/rss.xml" rel="self" type="application/rss+xml" />',
    ),
  )
  assert.equal(feedJson.version, "https://jsonfeed.org/version/1.1")
  assert.equal(feedJson.feed_url, "https://www.nirjar.me/feed.json")
  assert.equal(feedJson.items.length, 4)
  assert.equal(feedJson.items[0].url, "https://www.nirjar.me/notes/eight-shifts-to-watch-in-2027/")
  assert.equal(feedJson.items[0].date_published, "2027-01-01T00:00:00Z")
  assert.equal(feedJson.items[1].url, "https://www.nirjar.me/notes/games-ive-played/")
  assert.equal(feedJson.items[1].date_published, "2026-12-19T00:00:00Z")
  assert.equal(feedJson.items[2].url, "https://www.nirjar.me/notes/teaching-how-to-code-is-broken/")
  assert.equal(feedJson.items[2].date_published, "2026-12-13T00:00:00Z")
  assert.equal(
    feedJson.items[3].url,
    "https://www.nirjar.me/notes/pretty-is-not-the-same-as-clear/",
  )
  assert.equal(feedJson.items[3].date_published, "2026-12-03T00:00:00Z")
  assert.equal(feedJson.items[3].date_modified, "2026-12-06T00:00:00Z")
  assert.doesNotMatch(sitemap, /<loc>https:\/\/www\.nirjar\.me\/(rss\.xml|feed\.json)<\/loc>/)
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
  assert.ok(home.includes('class="sidebar-home"'))
  assert.ok(home.includes('aria-label="Home"'))
  assert.doesNotMatch(css, /\.footer-links/)
  assert.match(
    css,
    /\.page-intro,\s*\.block p,\s*\.block ul,\s*\.block ol,\s*\.timeline-degree \{[^}]*font-family: var\(--font-body\);[^}]*font-size: var\(--font-size-body\);/,
  )
  assert.match(css, /\.sidebar-home \{[^}]*width: 2\.75rem;[^}]*height: 2\.75rem;/)
  assert.match(css, /\.social-links a \{[^}]*width: 2\.75rem;[^}]*height: 2\.75rem;/)
  assert.match(css, /@media \(max-width: 800px\) \{[\s\S]*?width: 1\.125rem/)
  assert.match(css, /\.sidebar a:focus-visible \{[^}]*outline-color: #fff;/)
  assert.match(css, /\.sidebar \{[^}]*padding: 0\.25rem 0\.5rem;/)
})
