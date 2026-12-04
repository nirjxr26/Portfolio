import { defineConfig } from "astro/config"
import { readFile, writeFile } from "node:fs/promises"
import { convert } from "html-to-text"

const site = "https://nirjar.me"
const asSiteText = (html) => convert(html, {
  baseElements: { selectors: ["main"], returnDomByDefault: false },
  selectors: [
    { selector: "a", options: { baseUrl: site } },
    { selector: "img", format: "skip" },
  ],
  wordwrap: false,
})

export default defineConfig({
  site,
  compressHTML: true,
  integrations: [{
    name: "site-text",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const pages = ["index.html", "projects/index.html"]
        const contents = await Promise.all(pages.map(async (page) =>
          asSiteText(await readFile(new URL(page, dir), "utf8")),
        ))
        await writeFile(new URL("llms.txt", dir), contents.join("\n\n---\n\n") + "\n")
      },
    },
  }],
  vite: {
    plugins: [{
      name: "site-text-dev",
      apply: "serve",
      configureServer(server) {
        server.middlewares.use("/llms.txt", async (request, response, next) => {
          if (request.method !== "GET" && request.method !== "HEAD") return next()
          try {
            const contents = await readFile(new URL("./dist/llms.txt", import.meta.url), "utf8")
            response.setHeader("Content-Type", "text/plain; charset=utf-8")
            response.end(request.method === "HEAD" ? undefined : contents)
          } catch (error) {
            next(error)
          }
        })
      },
    }],
  },
  build: {
    inlineStylesheets: "never",
  },
})
