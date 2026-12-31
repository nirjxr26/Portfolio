import notesData from "./notes.json"

export interface Note {
  slug: string
  title: string
  description: string
  publishedDate: string
  modifiedDate: string
  category: string
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const validateNotes = (data: Note[]): Note[] => {
  const slugs = new Set<string>()
  for (const note of data) {
    if (slugs.has(note.slug)) throw new Error(`Duplicate note slug: ${note.slug}`)
    slugs.add(note.slug)
    if (!note.title || !note.description) {
      throw new Error(`Note "${note.slug}" needs a title and a description.`)
    }
    for (const field of ["publishedDate", "modifiedDate"] as const) {
      if (!ISO_DATE.test(note[field]) || Number.isNaN(Date.parse(note[field]))) {
        throw new Error(`Note "${note.slug}" has an invalid ${field} date: ${note[field]}`)
      }
    }
    if (note.modifiedDate < note.publishedDate) {
      throw new Error(`Note "${note.slug}" was modified before it was published.`)
    }
  }
  return data
}

export const notes: Note[] = validateNotes(notesData)

export const getNoteHref = (note: Note) => `/notes/${note.slug}/`
