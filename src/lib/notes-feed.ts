import { getNoteHref, notes, type Note } from "../data/notes"
import { absoluteUrl } from "../data/site"

export const getSortedNotes = (): Note[] =>
  [...notes].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))

export const getNoteUrl = (note: Note): string => absoluteUrl(getNoteHref(note))

export const getLatestNoteModifiedDate = (): string | undefined =>
  notes
    .map((note) => note.modifiedDate)
    .sort()
    .at(-1)
