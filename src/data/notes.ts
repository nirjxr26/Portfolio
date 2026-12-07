export interface Note {
  slug: string
  title: string
  description: string
  published: string
  modified: string
  category: string
}

export const notes: Note[] = [
  {
    slug: "pretty-is-not-the-same-as-clear",
    title: "Pretty Is Not the Same as Clear",
    description: "A note on why clarity matters more than visual appeal in website or portfolio.",
    published: "2026-12-03",
    modified: "2026-12-06",
    category: "Design",
  },
]

export const noteHref = (note: Note) => `/notes/${note.slug}`
