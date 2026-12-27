import { projectAnchor, projects } from "../../data/projects"
import { jsonResponse } from "../../lib/json"

export async function GET() {
  return jsonResponse({
    projects: projects.map((project) => ({
      name: project.title,
      summary: project.summary,
      repo: project.repo,
      case_study: "/projects/#" + projectAnchor(project),
    })),
  })
}
