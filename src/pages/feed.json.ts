import { noteUrl, sortedNotes } from "../lib/notes-feed"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "../data/site"
import { jsonResponse } from "../lib/json"

export async function GET() {
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: SITE_NAME,
    home_page_url: SITE_URL + "/",
    feed_url: SITE_URL + "/feed.json",
    description: SITE_DESCRIPTION,
    language: "en",
    favicon: SITE_URL + "/favicon.ico?v=6",
    authors: [{ name: SITE_NAME, url: SITE_URL + "/" }],
    items: sortedNotes().map((note) => {
      const url = noteUrl(note)
      return {
        id: url,
        url,
        title: note.title,
        content_text: note.description,
        summary: note.description,
        ...(note.category ? { tags: [note.category] } : {}),
        date_published: note.publishedDate + "T00:00:00Z",
        date_modified: note.modifiedDate + "T00:00:00Z",
        authors: [{ name: SITE_NAME, url: SITE_URL + "/" }],
      }
    }),
  }
  return jsonResponse(feed, "application/feed+json; charset=utf-8")
}
