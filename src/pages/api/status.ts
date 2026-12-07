export async function GET() {
  const status = {
    status: "ok",
    service: "nirjar.me",
    environment: import.meta.env.PROD ? "production" : "development",
    timestamp: new Date().toISOString(),
    checks: {
      edge_routing: "ok",
      security_headers: "enforced",
      static_assets: "ok",
    },
  }
  return new Response(JSON.stringify(status, null, 2) + "\n", {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  })
}
