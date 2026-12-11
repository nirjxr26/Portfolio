export const jsonResponse = (data: unknown): Response =>
  new Response(JSON.stringify(data, null, 2) + "\n", {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  })
