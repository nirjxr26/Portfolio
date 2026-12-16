export interface EducationEntry {
  degree: string
  detail?: string
  meta?: string
  metaHref?: string
  period?: string
  cgpa?: string
}

export const education: EducationEntry[] = [
  {
    degree: "Master of Science in Cybersecurity",
    meta: "Gujarat Law Society University (GLSU)",
    metaHref: "https://www.glsuniversity.ac.in/",
    period: "2026–2028",
  },
  {
    degree: "Bachelor of Computer Applications",
    detail:
      "where I learnt the fundamentals of computer science and achieved an overall CGPA of 9/10.",
    meta: "Charotar Science and Technology University (CHARUSAT)",
    metaHref: "https://www.charusat.ac.in/",
    period: "2023–2026",
  },
]
