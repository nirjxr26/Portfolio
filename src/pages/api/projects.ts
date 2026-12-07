import { projects } from "../../data/projects"

export async function GET() {
  const data = {
    projects: projects.map((project) => ({
      name: project.title,
      summary: project.description,
      repo: project.href,
      case_study: "/projects#" + project.title.toLowerCase(),
    })),
  }
  return new Response(JSON.stringify(data, null, 2) + "\n", {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  })
}
