import { createJsonResponse } from "../../lib/json"

export async function GET() {
  return createJsonResponse({
    status: "ok",
    service: "nirjar.me",
    kind: "build-info",
    snapshot: true,
    environment: import.meta.env.PROD ? "production" : "development",
    generated_at: new Date().toISOString(),
    note: "Build-time snapshot. Checks describe build configuration, not live probes.",
    checks: {
      build: "ok",
      security_headers: "configured",
      static_assets: "generated",
    },
  })
}
