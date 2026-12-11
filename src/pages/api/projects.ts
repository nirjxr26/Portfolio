import { projectAnchor, projects } from "../../data/projects"
import { jsonResponse } from "../../lib/http"

export async function GET() {
  return jsonResponse({
    projects: projects.map((project) => ({
      name: project.title,
      summary: project.description,
      repo: project.href,
      case_study: "/projects#" + projectAnchor(project),
    })),
  })
}
