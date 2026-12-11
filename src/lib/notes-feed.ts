import { notes, noteHref, type Note } from "../data/notes"
import { SITE_URL } from "../data/site"

export const sortedNotes = (): Note[] =>
  [...notes].sort((a, b) => b.published.localeCompare(a.published))

export const noteUrl = (note: Note): string => new URL(noteHref(note) + "/", SITE_URL).href

export const latestModified = (): string | undefined =>
  notes
    .map((note) => note.modified)
    .sort()
    .at(-1)
