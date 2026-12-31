import { education } from "../data/education"
import { projects } from "../data/projects"
import { SITE_DESCRIPTION, SITE_NAME, SOCIAL_LINKS, absoluteUrl } from "../data/site"
import { createJsonResponse } from "../lib/json"
import { getLatestNoteModifiedDate } from "../lib/notes-feed"

export async function GET() {
  const lastModified = getLatestNoteModifiedDate()
  return createJsonResponse({
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    meta: {
      canonical: absoluteUrl("/resume.json"),
      version: "v1.0.0",
      ...(lastModified ? { lastModified } : {}),
    },
    basics: {
      name: SITE_NAME,
      summary: SITE_DESCRIPTION,
      email: SOCIAL_LINKS.email.replace(/^mailto:/, ""),
      url: absoluteUrl("/"),
      location: { city: "Ahmedabad", region: "Gujarat", countryCode: "IN" },
      profiles: [
        { network: "GitHub", url: SOCIAL_LINKS.github },
        { network: "LinkedIn", url: SOCIAL_LINKS.linkedin },
        { network: "X", url: SOCIAL_LINKS.x },
      ],
    },
    education: education.map((entry) => ({
      ...(entry.school ? { institution: entry.school } : {}),
      ...(entry.schoolUrl ? { url: entry.schoolUrl } : {}),
      summary: entry.degree,
      ...(entry.cgpa ? { score: entry.cgpa } : {}),
      startDate: entry.start,
      endDate: entry.end,
    })),
    projects: projects.map((project) => ({
      name: project.title,
      description: project.summary,
      url: project.repo,
    })),
  })
}
