import { notes, noteHref } from "../data/notes"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "../data/site"

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export async function GET() {
  const sorted = [...notes].sort((a, b) => b.published.localeCompare(a.published))
  const lastBuild = sorted
    .map((note) => note.modified)
    .sort()
    .at(-1)
  const items = sorted.map((note) => {
    const url = new URL(noteHref(note) + "/", SITE_URL).href
    const pubDate = new Date(note.published + "T00:00:00Z").toUTCString()
    return [
      "    <item>",
      "      <title>" + escapeXml(note.title) + "</title>",
      "      <link>" + escapeXml(url) + "</link>",
      "      <guid isPermaLink=\"true\">" + escapeXml(url) + "</guid>",
      "      <description>" + escapeXml(note.description) + "</description>",
      ...(note.category
        ? ["      <category>" + escapeXml(note.category) + "</category>"]
        : []),
      "      <pubDate>" + pubDate + "</pubDate>",
      "    </item>",
    ].join("\n")
  })
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>" + escapeXml(SITE_NAME) + "</title>",
    "    <link>" + escapeXml(SITE_URL + "/") + "</link>",
    "    <description>" + escapeXml(SITE_DESCRIPTION) + "</description>",
    "    <language>en</language>",
    ...(lastBuild
      ? ["    <lastBuildDate>" + new Date(lastBuild + "T00:00:00Z").toUTCString() + "</lastBuildDate>"]
      : []),
    "    <generator>nirjar.me prerender</generator>",
    '    <atom:link href="' + escapeXml(SITE_URL + "/rss.xml") + '" rel="self" type="application/rss+xml" />',
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n")
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  })
}
