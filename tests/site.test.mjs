import test from "node:test"
import assert from "node:assert/strict"
import { access, readFile } from "node:fs/promises"
import { createHash } from "node:crypto"

const home = await readFile(new URL("../dist/index.html", import.meta.url), "utf8")
const projects = await readFile(new URL("../dist/projects/index.html", import.meta.url), "utf8")
const sitemap = await readFile(new URL("../dist/sitemap.xml", import.meta.url), "utf8")
const robots = await readFile(new URL("../dist/robots.txt", import.meta.url), "utf8")
const llms = await readFile(new URL("../dist/llms.txt", import.meta.url), "utf8")
const humans = await readFile(new URL("../dist/humans.txt", import.meta.url), "utf8")
const vercel = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"))

test("production pages keep their main landmark and restrictive policy", () => {
  for (const page of [home, projects]) {
    assert.match(page, /<main\b/)
    assert.match(page, /http-equiv="Content-Security-Policy"/)
    const scripts = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    assert.equal(scripts.length, 1)
    assert.match(scripts[0][1], /type="application\/ld\+json"/)
    const hash = createHash("sha256").update(scripts[0][2]).digest("base64")
    assert.ok(page.includes(`script-src 'sha256-${hash}'`))
    const headerCSP = vercel.headers[0].headers.find((header) => header.key === "Content-Security-Policy").value
    assert.ok(headerCSP.includes(`script-src 'sha256-${hash}'`))
    assert.doesNotMatch(page, /<style\b|\sstyle=/i)
    const schema = JSON.parse(scripts[0][2])
    assert.equal(schema["@context"], "https://schema.org")
    assert.ok(schema["@graph"].some((item) => item["@type"] === "Person" && item.name === "Nirjar Goswami"))
    assert.ok(schema["@graph"].some((item) => item["@type"] === "WebSite" && item.url === "https://nirjar.me/"))
  }
})

test("featured project links resolve to distinct project entries", () => {
  for (const name of ["bastion", "trace"]) {
    assert.ok(home.includes(`/projects#${name}`))
    assert.ok(projects.includes(`id="${name}"`))
  }
})

test("project source links have distinct accessible labels", () => {
  for (const name of ["Bastion", "Trace", "HookDrop", "Kost", "Canopy", "VaultLock", "SmartFlow", "DeployLens", "BlamLess"]) {
    assert.ok(projects.includes(`aria-label="View ${name} source code"`))
  }
})

test("SEO metadata and crawler files identify both pages", () => {
  for (const [page, url] of [[home, "https://nirjar.me/"], [projects, "https://nirjar.me/projects/"]]) {
    assert.ok(page.includes(`<link rel="canonical" href="${url}">`))
    assert.match(page, /<meta name="description" content="[^"]+"/)
    assert.match(page, /<meta property="og:title" content="[^"]+"/)
    assert.ok(page.includes(`<meta property="og:url" content="${url}">`))
    assert.ok(sitemap.includes(`<loc>${url}</loc>`))
  }
  assert.match(robots, /Sitemap: https:\/\/nirjar\.me\/sitemap\.xml/)
})

test("crawler rules, humans.txt and llms.txt reflect the built site", () => {
  assert.match(home, /content="Based in Ahmedabad, Gujarat, India, mostly working on DevOps, cloud and cybersecurity\."/)
  assert.match(robots, /User-agent: \*\s+Allow: \//)
  for (const agent of ["GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Google-Extended", "Applebot-Extended", "Meta-ExternalAgent", "Bytespider"]) {
    assert.ok(robots.includes(`User-agent: ${agent}\n`))
  }
  assert.match(robots, /User-agent: Bytespider\s+Disallow: \//)
  assert.match(llms, /Based in Ahmedabad/)
  assert.match(llms, /HOOKDROP/)
  assert.match(llms, /https:\/\/github\.com\/nirjxr26\/HookDrop/)
  assert.match(humans, /Stack: Astro, TypeScript, CSS/)
})

test("resume PDF is built and linked from the side rail and home footer", async () => {
  await access(new URL("../dist/resume.pdf", import.meta.url))
  assert.ok(home.includes('aria-label="Resume"'))
  assert.ok(home.includes('href="/resume.pdf"'))
  assert.ok(projects.includes('aria-label="Resume"'))
})

test("education entries link to official university websites", () => {
  for (const url of ["https://www.glsuniversity.ac.in/", "https://www.charusat.ac.in/"]) {
    assert.ok(home.includes(`href="${url}"`))
    assert.ok(home.includes(`data-url="${url}"`))
  }
})

test("all text and rail links include hover URL previews", () => {
  assert.ok(home.includes('data-url="https://mlflow.org"'))
  assert.ok(home.includes('data-url="/projects#bastion"'))
  assert.ok(home.includes('data-url="https://github.com/nirjxr26"'))
  assert.ok(home.includes('data-url="/resume.pdf"'))
  assert.ok(projects.includes('data-url="https://github.com/nirjxr26/Bastion"'))
  assert.ok(projects.includes('data-url="/"'))
})
