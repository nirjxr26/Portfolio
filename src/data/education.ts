export interface EducationEntry {
  degree: string
  isCurrent?: boolean
  school?: string
  schoolUrl?: string
  start: string
  end: string
  cgpa?: string
}

export const education: EducationEntry[] = [
  {
    degree: "Master of Science in Cybersecurity",
    isCurrent: true,
    school: "Gujarat Law Society University",
    schoolUrl: "https://www.glsuniversity.ac.in/",
    start: "2026",
    end: "2028",
  },
  {
    degree: "Bachelor of Computer Applications",
    school: "Charotar University of Science and Technology",
    schoolUrl: "https://www.charusat.ac.in/",
    start: "2023",
    end: "2026",
  },
]
