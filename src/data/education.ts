export type DetailPart = string | { label: string; href: string }

export interface EducationEntry {
  degree: string
  detail?: DetailPart[]
  school?: string
  schoolUrl?: string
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
    school: "Gujarat Law Society University",
    schoolUrl: "https://www.glsuniversity.ac.in/",
    start: "2026",
    end: "2028",
  },
  {
    degree: "Bachelor of Computer Applications",
    detail: [
      "where I learnt the fundamentals of computer science and achieved an overall CGPA of 9/10.",
    ],
    school: "Charotar Science and Technology University",
    schoolUrl: "https://www.charusat.ac.in/",
    start: "2023",
    end: "2026",
  },
]
