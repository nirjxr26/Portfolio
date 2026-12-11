import notesData from "./notes.json"

export interface Note {
  slug: string
  title: string
  description: string
  published: string
  modified: string
  category: string
}

export const notes: Note[] = notesData

export const noteHref = (note: Note) => `/notes/${note.slug}`
