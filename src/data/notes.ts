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
  {
    slug: "parapet-checking-a-site-without-a-browser",
    title: "Parapet: Checking a Site Without a Browser",
    description:
      "A small Rust binary that checks the built site for dead anchors, stale sitemap and llms.txt URLs, and CSP hash drift — no browser needed.",
    published: "2026-11-12",
    modified: "2026-12-03",
    category: "Engineering",
  },
]

export const noteHref = (note: Note) => `/notes/${note.slug}`
