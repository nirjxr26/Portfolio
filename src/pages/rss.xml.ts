import { latestModified, noteUrl, sortedNotes } from "../lib/notes-feed"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "../data/site"
import { escapeXml } from "../lib/xml"

export async function GET() {
  const items = sortedNotes().map((note) => {
    const url = escapeXml(noteUrl(note))
    const category = note.category ? `\n      <category>${escapeXml(note.category)}</category>` : ""
    return `    <item>
      <title>${escapeXml(note.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapeXml(note.description)}</description>${category}
      <pubDate>${new Date(note.publishedDate + "T00:00:00Z").toUTCString()}</pubDate>
    </item>`
  })
  const lastBuild = latestModified()
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(SITE_URL + "/")}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en</language>
${lastBuild ? `    <lastBuildDate>${new Date(lastBuild + "T00:00:00Z").toUTCString()}</lastBuildDate>\n` : ""}    <generator>nirjar.me prerender</generator>
    <atom:link href="${escapeXml(SITE_URL + "/rss.xml")}" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>
`
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  })
}
