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
    detail: `where I am currently learning cyber law, <a class="text-link" href="https://aws.amazon.com/what-is/grc/" target="_blank" rel="noopener noreferrer">GRC</a>, scripting and penetration testing.`,
    meta: "Gujarat Law Society University",
    metaHref: "https://www.glsuniversity.ac.in/",
    period: "2026–2028",
  },
  {
    degree: "Bachelor of Computer Applications",
    detail:
      "where I learnt the fundamentals of computer science and achieved an overall CGPA of 9/10.",
    meta: "Charotar Science and Technology University",
    metaHref: "https://www.charusat.ac.in/",
    period: "2023–2026",
  },
]
