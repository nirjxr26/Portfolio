import { access, readFile, readdir, stat } from "node:fs/promises"
import { createHash } from "node:crypto"
import {
  diffHashes,
  extractListedHashes,
  hashInlineScript,
  replaceCspHashesInText,
} from "../../../tools/verify/csp-sync.mjs"
import { asMarkdown, asSiteText, escapeXml } from "../../../tools/astro/site-files.mjs"

const home = await readFile(new URL("../../../dist/index.html", import.meta.url), "utf8")
const projects = await readFile(
  new URL("../../../dist/projects/index.html", import.meta.url),
  "utf8",
)
const note = await readFile(
  new URL("../../../dist/notes/pretty-is-not-the-same-as-clear/index.html", import.meta.url),
  "utf8",
)
const gamesNote = await readFile(
  new URL("../../../dist/notes/games-ive-played/index.html", import.meta.url),
  "utf8",
)
const shiftsNote = await readFile(
  new URL("../../../dist/notes/eight-shifts-to-watch-in-2027/index.html", import.meta.url),
  "utf8",
)
const teachingNote = await readFile(
  new URL("../../../dist/notes/teaching-how-to-code-is-broken/index.html", import.meta.url),
  "utf8",
)
const sitemap = await readFile(new URL("../../../dist/sitemap.xml", import.meta.url), "utf8")
const robots = await readFile(new URL("../../../dist/robots.txt", import.meta.url), "utf8")
const llms = await readFile(new URL("../../../dist/llms.txt", import.meta.url), "utf8")
const indexMd = await readFile(new URL("../../../dist/index.md", import.meta.url), "utf8")
const notFound = await readFile(new URL("../../../dist/404.html", import.meta.url), "utf8")
const resumePage = await readFile(
  new URL("../../../dist/resume/index.html", import.meta.url),
  "utf8",
)
const humans = await readFile(new URL("../../../dist/humans.txt", import.meta.url), "utf8")
const rss = await readFile(new URL("../../../dist/rss.xml", import.meta.url), "utf8")
const feedJson = JSON.parse(
  await readFile(new URL("../../../dist/feed.json", import.meta.url), "utf8"),
)
const vercel = JSON.parse(await readFile(new URL("../../../vercel.json", import.meta.url), "utf8"))
const cssFiles = [
  "tokens.css",
  "base.css",
  "page.css",
  "components/block.css",
  "components/breadcrumbs.css",
  "components/logo-text.css",
  "components/project-list.css",
  "components/sidebar.css",
  "components/social-links.css",
  "components/text-link.css",
  "components/timeline.css",
  "pages/error.css",
  "pages/notes-list.css",
  "pages/notes.css",
  "pages/resume.css",
]
const css = (
  await Promise.all(
    cssFiles.map((file) =>
      readFile(new URL(`../../../src/styles/${file}`, import.meta.url), "utf8"),
    ),
  )
).join("\n")

export {
  home,
  projects,
  note,
  gamesNote,
  shiftsNote,
  teachingNote,
  sitemap,
  robots,
  llms,
  indexMd,
  notFound,
  resumePage,
  humans,
  rss,
  feedJson,
  vercel,
  cssFiles,
  css,
  access,
  readFile,
  readdir,
  stat,
  createHash,
  diffHashes,
  extractListedHashes,
  hashInlineScript,
  replaceCspHashesInText,
  asMarkdown,
  asSiteText,
  escapeXml,
}
