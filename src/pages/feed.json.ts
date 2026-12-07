import { notes, noteHref } from "../data/notes"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "../data/site"

export async function GET() {
  const sorted = [...notes].sort((a, b) => b.published.localeCompare(a.published))
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: SITE_NAME,
    home_page_url: SITE_URL + "/",
    feed_url: SITE_URL + "/feed.json",
    description: SITE_DESCRIPTION,
    language: "en",
    favicon: SITE_URL + "/assets/brand/favicon.svg",
    authors: [{ name: SITE_NAME, url: SITE_URL + "/" }],
    items: sorted.map((note) => {
      const url = new URL(noteHref(note) + "/", SITE_URL).href
      return {
        id: url,
        url,
        title: note.title,
        content_text: note.description,
        summary: note.description,
        ...(note.category ? { tags: [note.category] } : {}),
        date_published: note.published + "T00:00:00Z",
        date_modified: note.modified + "T00:00:00Z",
        authors: [{ name: SITE_NAME, url: SITE_URL + "/" }],
      }
    }),
  }
  return new Response(JSON.stringify(feed, null, 2) + "\n", {
    headers: { "Content-Type": "application/feed+json; charset=utf-8" },
  })
}
