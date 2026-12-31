import { getProjectAnchor, projects } from "../../data/projects"
import { createJsonResponse } from "../../lib/json"

export async function GET() {
  return createJsonResponse({
    projects: projects.map((project) => ({
      name: project.title,
      summary: project.summary,
      repo: project.repo,
      case_study: "/projects/#" + getProjectAnchor(project),
    })),
  })
}
