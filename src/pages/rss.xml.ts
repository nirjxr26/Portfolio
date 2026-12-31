import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "../data/site"
import { formatRssDate } from "../lib/date"
import { getLatestNoteModifiedDate, getNoteUrl, getSortedNotes } from "../lib/notes-feed"
import { escapeXml } from "../lib/xml"

export async function GET() {
  const items = getSortedNotes().map((note) => {
    const url = escapeXml(getNoteUrl(note))
    const category = note.category ? `\n      <category>${escapeXml(note.category)}</category>` : ""
    return `    <item>
      <title>${escapeXml(note.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapeXml(note.description)}</description>${category}
      <pubDate>${formatRssDate(note.publishedDate)}</pubDate>
    </item>`
  })
  const lastModified = getLatestNoteModifiedDate()
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(absoluteUrl("/"))}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en</language>
${lastModified ? `    <lastBuildDate>${formatRssDate(lastModified)}</lastBuildDate>\n` : ""}    <generator>nirjar.me prerender</generator>
    <atom:link href="${escapeXml(absoluteUrl("/rss.xml"))}" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>
`
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  })
}
