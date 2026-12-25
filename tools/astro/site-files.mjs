import { readdir, readFile, writeFile } from "node:fs/promises"
import siteData from "../../src/data/site.json" with { type: "json" }
import notesData from "../../src/data/notes.json" with { type: "json" }
import { convert } from "html-to-text"
import { escapeXml } from "../../src/lib/xml.ts"

export { escapeXml }

export const SITE_URL = siteData.url

const HOME_DESCRIPTION = siteData.homeDescription
const CONTACT_LINES = [
  "- Website: " + SITE_URL,
  "- GitHub: " + siteData.socials.github,
  "- LinkedIn: " + siteData.socials.linkedin,
  "- X (Twitter): " + siteData.socials.x,
  "- Instagram: " + siteData.socials.instagram,
  "- Email: " + siteData.socials.email.replace(/^mailto:/, ""),
  "- Resume: " + SITE_URL + siteData.resume,
  "- RSS feed: " + SITE_URL + "/rss.xml",
]

const projectRoot = new URL("../../", import.meta.url)
const textSelectors = [
  { selector: "a", options: { baseUrl: SITE_URL } },
  { selector: "img", format: "skip" },
]
export const asSiteText = (html) =>
  convert(html, {
    baseElements: { selectors: [".page-body"], returnDomByDefault: false },
    selectors: textSelectors,
    wordwrap: false,
  })
const markdownLink = (elem, walk, builder) => {
  const href = elem.attribs?.href ?? ""
  const url = href.startsWith("/") ? `${SITE_URL}${href}` : href
  builder.addInline("[")
  walk(elem.children, builder)
  builder.addInline(`](${url})`)
}
const markdownHeading = (level) => (elem, walk, builder) => {
  builder.openBlock({ leadingLineBreaks: 2, trailingLineBreaks: 1 })
  builder.addInline(`${"#".repeat(level)} `)
  walk(elem.children, builder)
  builder.closeBlock({ trailingLineBreaks: 1 })
}
export const asMarkdown = (html) =>
  convert(html, {
    baseElements: { selectors: [".page-body"], returnDomByDefault: false },
    formatters: {
      markdownLink,
      markdownH1: markdownHeading(1),
      markdownH2: markdownHeading(2),
    },
    selectors: [
      { selector: "a", format: "markdownLink" },
      { selector: "img", format: "skip" },
      { selector: "h1", format: "markdownH1" },
      { selector: "h2", format: "markdownH2" },
    ],
    wordwrap: false,
  })
    .replace(/\[ +/g, "[")
    .replace(/ +\](?=\()/g, "]")
    .replace(/ +([.,])/g, "$1")

const latestModified = () =>
  notesData
    .map((note) => note.modifiedDate)
    .sort()
    .at(-1) ?? new Date().toISOString().slice(0, 10)

const buildSitemap = (paths) => {
  const modified = latestModified()
  const noteLastModified = Object.fromEntries(
    notesData.map((note) => ["/notes/" + note.slug + "/", note.modifiedDate]),
  )
  const pageSitemapMeta = {
    "/": { changefreq: "weekly", priority: "1.0" },
    "/projects/": { changefreq: "monthly", priority: "0.9" },
  }
  const entries = [
    ...paths.map((path) => ({
      loc: new URL(path, SITE_URL).href,
      lastmod: noteLastModified[path] ?? modified,
      ...(pageSitemapMeta[path] ?? { changefreq: "monthly", priority: "0.8" }),
    })),
    { loc: SITE_URL + "/feed.json", lastmod: modified, changefreq: "weekly", priority: "0.6" },
    { loc: SITE_URL + "/rss.xml", lastmod: modified, changefreq: "weekly", priority: "0.6" },
    { loc: SITE_URL + "/resume.json", lastmod: modified, changefreq: "monthly", priority: "0.6" },
    { loc: SITE_URL + "/api/status", lastmod: modified, changefreq: "hourly", priority: "0.5" },
    { loc: SITE_URL + "/api/projects", lastmod: modified, changefreq: "weekly", priority: "0.6" },
  ]
  const entry = (item) =>
    "  <url>\n" +
    "    <loc>" +
    escapeXml(item.loc) +
    "</loc>\n" +
    "    <lastmod>" +
    item.lastmod +
    "</lastmod>\n" +
    "    <changefreq>" +
    item.changefreq +
    "</changefreq>\n" +
    "    <priority>" +
    item.priority +
    "</priority>\n" +
    "  </url>"
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.map(entry).join("\n") +
    "\n</urlset>\n"
  )
}

export function siteFilesIntegration() {
  return {
    name: "site-files",
    hooks: {
      "astro:build:done": async ({ dir, pages }) => {
        const paths = [...new Set(pages.map(({ pathname }) => `/${pathname.replace(/^\//, "")}`))]
          .filter(
            (path) => !/\/(404|500)(\/|\.html)?$/.test(path) && !/\.(html|md|txt|xml)$/.test(path),
          )
          .map((path) => (path.endsWith("/") ? path : `${path}/`))
          .sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)))
        const pageFiles = paths.map((path) =>
          path === "/" ? "index.html" : `${path.slice(1)}index.html`,
        )
        const contents = await Promise.all(
          pageFiles.map(async (page) => asSiteText(await readFile(new URL(page, dir), "utf8"))),
        )
        const homeHtml = await readFile(new URL("index.html", dir), "utf8")
        const indexMarkdown = `---
title: "Nirjar Goswami"
description: "${HOME_DESCRIPTION}"
canonical: "${SITE_URL}/"
llms: "${SITE_URL}/llms.txt"
rss: "${SITE_URL}/rss.xml"
---

${asMarkdown(homeHtml).trim()}
`
        const sitemap = buildSitemap(paths)

        const llmsHeader = [
          "# Nirjar Goswami",
          "",
          "> " + HOME_DESCRIPTION,
          "> Raw structured Markdown view available on site: " + SITE_URL + "/index.md",
          "",
          ...CONTACT_LINES,
          "",
          "",
        ].join("\n")
        await Promise.all([
          writeFile(new URL("llms.txt", dir), llmsHeader + contents.join("\n\n---\n\n") + "\n"),
          writeFile(new URL("index.md", dir), indexMarkdown),
          writeFile(new URL("sitemap.xml", dir), sitemap),
        ])
      },
    },
  }
}

const listPagePaths = async (dir = new URL("src/pages/", projectRoot), prefix = "") => {
  const paths = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      paths.push(
        ...(await listPagePaths(new URL(entry.name + "/", dir), prefix + entry.name + "/")),
      )
    } else if (entry.name.endsWith(".astro")) {
      const name = entry.name.slice(0, -".astro".length)
      if (name === "404" || name === "500") continue
      paths.push("/" + prefix + (name === "index" ? "" : name + "/"))
    }
  }
  return paths
}

export function siteFilesDevPlugin() {
  return {
    name: "site-files-dev",
    apply: "serve",
    configureServer(server) {
      const serve = (contentType, generate) => async (request, response, next) => {
        if (request.method !== "GET" && request.method !== "HEAD") return next()
        try {
          const contents = await generate()
          response.setHeader("Content-Type", contentType)
          response.end(request.method === "HEAD" ? undefined : contents)
        } catch (error) {
          next(error)
        }
      }
      for (const [path, file] of Object.entries({
        "/llms.txt": "llms.txt",
        "/index.md": "index.md",
      })) {
        server.middlewares.use(
          path,
          serve(
            path.endsWith(".md") ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8",
            () => readFile(new URL(`dist/${file}`, projectRoot), "utf8"),
          ),
        )
      }
      server.middlewares.use(
        "/sitemap.xml",
        serve("application/xml; charset=utf-8", async () => buildSitemap(await listPagePaths())),
      )
    },
  }
}
