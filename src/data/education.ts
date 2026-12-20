export type EducationDetail = string | { label: string; href: string }

export interface EducationEntry {
  degree: string
  detail?: EducationDetail[]
  meta?: string
  metaHref?: string
  start: string
  end: string
  cgpa?: string
}

export const education: EducationEntry[] = [
  {
    degree: "Master of Science in Cybersecurity",
    detail: [
      "where I am currently learning cyber law, ",
      { label: "GRC", href: "https://aws.amazon.com/what-is/grc/" },
      ", scripting and penetration testing.",
    ],
    meta: "Gujarat Law Society University",
    metaHref: "https://www.glsuniversity.ac.in/",
    start: "2026",
    end: "2028",
  },
  {
    degree: "Bachelor of Computer Applications",
    detail: [
      "where I learnt the fundamentals of computer science and achieved an overall CGPA of 9/10.",
    ],
    meta: "Charotar Science and Technology University",
    metaHref: "https://www.charusat.ac.in/",
    start: "2023",
    end: "2026",
  },
]
