export interface EducationEntry {
  degree: string
  detail: string
  meta?: string
  metaHref?: string
  period?: string
}

export const education: EducationEntry[] = [
  {
    degree: "Master of Science in Cybersecurity",
    detail:
      "where I am currently learning cyber law and enforcement, scripting, penetration testing and incident response.",
    meta: "Gujarat Law Society University (GLSU)",
    metaHref: "https://www.glsuniversity.ac.in/",
    period: "2026–2028",
  },
  {
    degree: "Bachelor of Computer Applications",
    detail: "where I learnt computer science fundamentals.",
    meta: "Charotar Science and Technology University (CHARUSAT)",
    metaHref: "https://www.charusat.ac.in/",
    period: "2023–2026",
  },
]
