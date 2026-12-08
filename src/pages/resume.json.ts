import { education } from "../data/education"
import { notes } from "../data/notes"
import { projects } from "../data/projects"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SOCIAL_LINKS } from "../data/site"

export async function GET() {
  const lastModified = notes
    .map((note) => note.modified)
    .sort()
    .at(-1)
  const resume = {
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
        summary: entry.text,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }
    }),
    projects: projects.map((project) => ({
      name: project.title,
      description: project.description,
      url: project.href,
    })),
  }
  return new Response(JSON.stringify(resume, null, 2) + "\n", {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  })
}
