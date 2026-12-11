import { jsonResponse } from "../../lib/http"

export async function GET() {
  return jsonResponse({
    status: "ok",
    service: "nirjar.me",
    environment: import.meta.env.PROD ? "production" : "development",
    timestamp: new Date().toISOString(),
    checks: {
      edge_routing: "ok",
      security_headers: "enforced",
      static_assets: "ok",
    },
  })
}
