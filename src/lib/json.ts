export const createJsonResponse = (
  data: unknown,
  contentType = "application/json; charset=utf-8",
) =>
  new Response(JSON.stringify(data, null, 2) + "\n", {
    headers: { "Content-Type": contentType },
  })
