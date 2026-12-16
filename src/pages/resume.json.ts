import { education } from "../data/education"
import { projects } from "../data/projects"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SOCIAL_LINKS } from "../data/site"
import { jsonResponse } from "../lib/http"
import { latestModified } from "../lib/notes-feed"

export async function GET() {
  const lastModified = latestModified()
  return jsonResponse({
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    meta: {
      canonical: SITE_URL + "/resume.json",
      version: "v1.0.0",
      ...(lastModified ? { lastModified } : {}),
    },
    basics: {
      name: SITE_NAME,
      summary: SITE_DESCRIPTION,
      email: SOCIAL_LINKS.email.replace(/^mailto:/, ""),
      url: SITE_URL + "/",
      location: { city: "Ahmedabad", region: "Gujarat", countryCode: "IN" },
      profiles: [
        { network: "GitHub", url: SOCIAL_LINKS.github },
        { network: "LinkedIn", url: SOCIAL_LINKS.linkedin },
        { network: "X", url: SOCIAL_LINKS.x },
      ],
    },
    education: education.map((entry) => {
      const [startDate, endDate] = (entry.period ?? "").split(/[\u2013-]/)
      return {
        ...(entry.meta ? { institution: entry.meta } : {}),
        ...(entry.metaHref ? { url: entry.metaHref } : {}),
        summary: entry.detail ? `${entry.degree}, ${entry.detail}` : entry.degree,
        ...(entry.cgpa ? { score: entry.cgpa } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }
    }),
    projects: projects.map((project) => ({
      name: project.title,
      description: project.description,
      url: project.href,
    })),
  })
}
