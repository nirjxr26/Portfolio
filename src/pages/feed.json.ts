import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "../data/site"
import { createJsonResponse } from "../lib/json"
import { getNoteUrl, getSortedNotes } from "../lib/notes-feed"

export async function GET() {
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: SITE_NAME,
    home_page_url: absoluteUrl("/"),
    feed_url: absoluteUrl("/feed.json"),
    description: SITE_DESCRIPTION,
    language: "en",
    favicon: absoluteUrl("/favicon.ico?v=6"),
    authors: [{ name: SITE_NAME, url: absoluteUrl("/") }],
    items: getSortedNotes().map((note) => {
      const url = getNoteUrl(note)
      return {
        id: url,
        url,
        title: note.title,
        content_text: note.description,
        summary: note.description,
        ...(note.category ? { tags: [note.category] } : {}),
        date_published: note.publishedDate + "T00:00:00Z",
        date_modified: note.modifiedDate + "T00:00:00Z",
        authors: [{ name: SITE_NAME, url: absoluteUrl("/") }],
      }
    }),
  }
  return createJsonResponse(feed, "application/feed+json; charset=utf-8")
}
