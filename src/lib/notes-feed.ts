import { notes, noteHref, type Note } from "../data/notes"
import { SITE_URL } from "../data/site"

export const sortedNotes = (): Note[] =>
  [...notes].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))

export const noteUrl = (note: Note): string => new URL(noteHref(note) + "/", SITE_URL).href

export const latestModified = (): string | undefined =>
  notes
    .map((note) => note.modifiedDate)
    .sort()
    .at(-1)
