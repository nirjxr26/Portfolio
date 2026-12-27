import test from "node:test"
import assert from "node:assert/strict"
import {
  home,
  projects,
  note,
  gamesNote,
  sitemap,
  robots,
  llms,
  indexMd,
  notFound,
  resumePage,
  humans,
  vercel,
  access,
  readFile,
  readdir,
  createHash,
} from "./support/site.mjs"

test("production pages keep their main landmark and restrictive policy", () => {
  for (const [page, schemaType] of [
    [home, "ProfilePage"],
    [projects, "CollectionPage"],
    [note, "BlogPosting"],
    [notFound, "WebPage"],
  ]) {
    assert.match(page, /<main\b/)
    assert.ok(page.includes('class="page-body"'))
    assert.match(page, /http-equiv="Content-Security-Policy"/)
    const scripts = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    const ldScripts = scripts.filter((script) => /type="application\/ld\+json"/.test(script[1]))
    assert.equal(ldScripts.length, 1)
    const hash = createHash("sha256").update(ldScripts[0][2]).digest("base64")
    assert.ok(page.includes(`script-src 'self' 'sha256-${hash}'`))
    const headerCSP = vercel.headers[0].headers.find(
      (header) => header.key === "Content-Security-Policy",
    ).value
    assert.ok(headerCSP.includes(`'sha256-${hash}'`))
    assert.doesNotMatch(page, /<style\b|\sstyle=/i)
    const schema = JSON.parse(ldScripts[0][2])
    assert.equal(schema["@context"], "https://schema.org")
    assert.ok(
      schema["@graph"].some((item) => item["@type"] === "Person" && item.name === "Nirjar Goswami"),
    )
    assert.ok(
      schema["@graph"].some(
        (item) => item["@type"] === "WebSite" && item.url === "https://www.nirjar.me/",
      ),
    )
    assert.ok(schema["@graph"].some((item) => item["@type"] === schemaType))
  }
})

test("featured project links resolve to distinct project entries", () => {
  for (const name of ["Bastion", "Trace"]) {
    assert.ok(home.includes(`/projects/#${name.toLowerCase()}`))
    assert.ok(projects.includes(`id="${name.toLowerCase()}"`))
  }
  const anchorLinks = [...home.matchAll(/href="\/projects\/#([^"]+)"/g)].map((match) => match[1])
  assert.ok(anchorLinks.length >= 2)
  for (const anchor of new Set(anchorLinks)) {
    assert.ok(projects.includes(`id="${anchor}"`), anchor)
  }
})

test("project source links have distinct accessible labels", () => {
  for (const name of [
    "Bastion",
    "Trace",
    "HookDrop",
    "Kost",
    "Canopy",
    "VaultLock",
    "SmartFlow",
    "DeployLens",
    "BlamLess",
    "Parapet",
  ]) {
    assert.ok(projects.includes(`aria-label="View source code: ${name}"`))
  }
})

test("SEO metadata and crawler files identify both pages", () => {
  for (const [page, url] of [
    [home, "https://www.nirjar.me/"],
    [projects, "https://www.nirjar.me/projects/"],
    [note, "https://www.nirjar.me/notes/pretty-is-not-the-same-as-clear/"],
  ]) {
    assert.ok(page.includes(`<link rel="canonical" href="${url}">`))
    assert.match(page, /<meta name="description" content="[^"]+"/)
    assert.match(page, /<meta property="og:title" content="[^"]+"/)
    assert.ok(page.includes(`<meta property="og:url" content="${url}">`))
    assert.doesNotMatch(page, /og:image|twitter:image/)
    assert.ok(sitemap.includes(`<loc>${url}</loc>`))
  }
  assert.match(robots, /Sitemap: https:\/\/www\.nirjar\.me\/sitemap\.xml/)
  assert.doesNotMatch(sitemap, /404|index\.md|robots\.txt/)
  assert.match(notFound, /<h1 class="page-title">404<\/h1>/)
  assert.ok(notFound.includes('href="/projects/"'))
  assert.doesNotMatch(notFound, /<aside class="rail"/)
  assert.ok(home.includes("socials"))
  assert.ok(projects.includes("socials"))
  assert.match(notFound, /class="layout"/)
  assert.doesNotMatch(notFound, /layout-single/)
  assert.match(notFound, /class="page-error"/)
})

test("crawler rules, humans.txt and llms.txt reflect the built site", () => {
  assert.match(
    home,
    /content="Based in Ahmedabad, Gujarat, India, mostly working on DevOps, cloud and cybersecurity\."/,
  )
  assert.match(robots, /User-agent: \*\s+Allow: \//)
  for (const agent of [
    "GPTBot",
    "ClaudeBot",
    "anthropic-ai",
    "CCBot",
    "Google-Extended",
    "Applebot-Extended",
    "Meta-ExternalAgent",
    "Bytespider",
  ]) {
    assert.ok(robots.includes(`User-agent: ${agent}\n`))
  }
  assert.match(robots, /User-agent: Bytespider\s+Disallow: \//)
  assert.match(llms, /Based in Ahmedabad/)
  assert.match(llms, /HOOKDROP/)
  assert.match(llms, /https:\/\/github\.com\/nirjxr26\/HookDrop/)
  assert.match(indexMd, /^---\ntitle: "Nirjar Goswami"/m)
  assert.match(indexMd, /## Tools/)
  assert.doesNotMatch(indexMd, /\[Resume\]\(https:\/\/nirjar\.me\/resume\)/)
  assert.match(indexMd, /local-first TUI forensic tool/)
  assert.match(projects, /local-first TUI forensic tool/)
  assert.doesNotMatch(home, /Every choice has a price/)
  assert.match(humans, /Stack: Astro, TypeScript, CSS/)
})

test("resume PDF is built, shown inline on the resume page, and linked from the site footer", async () => {
  await access(new URL("../../dist/resume.pdf", import.meta.url))
  assert.ok(home.includes('href="/resume/"'))
  assert.ok(projects.includes('href="/resume/"'))
  assert.ok(resumePage.includes('src="/resume.pdf"'))
  assert.ok(resumePage.includes('href="/resume.pdf"'))
  assert.ok(resumePage.includes("resume-frame"))
  assert.doesNotMatch(resumePage, /page-title|foot-bar|breadcrumbs/)
})

test("education entries link to official university websites", () => {
  for (const url of ["https://www.glsuniversity.ac.in/", "https://www.charusat.ac.in/"]) {
    assert.ok(home.includes(`href="${url}"`))
  }
})

test("unused fonts and education logos are not deployed", async () => {
  for (const file of [
    "../../dist/fonts/Teko-Bold.ttf",
    "../../dist/fonts/Teko-SemiBold.ttf",
    "../../dist/fonts/f-m100.woff2",
    "../../dist/assets/education/charusat.png",
    "../../dist/assets/education/charusat.webp",
    "../../dist/assets/education/gls.webp",
  ]) {
    await assert.rejects(access(new URL(file, import.meta.url)))
  }
})

test("home links to the standalone published note page", async () => {
  assert.match(home, /<h2>Notes<\/h2>/)
  assert.ok(home.includes('href="/notes/pretty-is-not-the-same-as-clear/"'))
  assert.ok(home.includes("Pretty Is Not the Same as Clear"))
  assert.ok(home.includes('href="/notes/games-ive-played/"'))
  assert.ok(home.includes("games I've played"))
  // Games lives in Misc above Notes, not in the Notes list itself.
  assert.ok(home.indexOf("<h2>Misc</h2>") < home.indexOf("<h2>Notes</h2>"))
  assert.doesNotMatch(
    home.slice(home.indexOf('class="notes-list"')),
    /href="\/notes\/games-ive-played"/,
  )
  assert.ok(gamesNote.includes('<h1 class="note-title">Games I&#39;ve Played</h1>'))
  assert.doesNotMatch(gamesNote, /<h3>|Open-World Action|Survival Horror|Racing|Total:/)
  assert.doesNotMatch(gamesNote, /<figcaption>/)
  assert.equal((gamesNote.match(/class="games"/g) || []).length, 1)
  assert.equal((gamesNote.match(/class="game-row"/g) || []).length, 15)
  const order = [
    "GTA III",
    "GTA: Vice City",
    "GTA: San Andreas",
    "GTA IV",
    "GTA Online",
    "Red Dead Redemption 2",
    "GTA: The Trilogy - The Definitive Edition",
    "GTA V (Enhanced)",
    "COD 4: Modern Warfare",
    "COD: World at War",
    "COD: Modern Warfare 2",
    "COD: Black Ops",
    "COD: Modern Warfare 3",
    "COD: Black Ops II",
    "COD: Ghosts",
    "COD: Advanced Warfare",
    "COD: Black Ops III",
    "Resident Evil 5",
    "Resident Evil: Revelations",
    "Resident Evil 6",
    "Resident Evil: Revelations 2",
    "Resident Evil 7: Biohazard",
    "Resident Evil 2 (Remake)",
    "Resident Evil 3: Nemesis (Remake)",
    "Resident Evil Village",
    "Resident Evil 4 (Remake)",
    "Rise of the Tomb Raider",
    "Shadow of the Tomb Raider",
    "Far Cry 3",
    "Far Cry 4",
    "Far Cry 5",
    "The Last of Us Part II",
    "The Last of Us Part I",
    "Need for Speed: Most Wanted",
    "Forza Horizon 5",
    "Forza Horizon 6",
    "Prince of Persia",
    "Prince of Persia: The Forgotten Sands",
    "Watch Dogs",
    "Watch Dogs 2",
    "Just Cause 2",
    "Just Cause 3",
    "Days Gone",
    "Ghost of Tsushima",
    "Dying Light: The Beast",
    "Prototype",
    "Prototype 2",
    "Total Overdose",
    "Project I.G.I.",
    "Project I.G.I. 2: Covert Strike",
    "Assassin's Creed: Brotherhood",
    "Assassin's Creed: Revelations",
    "Assassin's Creed IV: Black Flag",
    "Assassin's Creed Unity",
    "Assassin's Creed Syndicate",
  ]
  let cursor = 0
  for (const title of order) {
    const renderedTitle = title.replaceAll("'", "&#39;")
    const index = gamesNote.indexOf(renderedTitle, cursor)
    assert.ok(index >= cursor, title)
    cursor = index
  }
  assert.doesNotMatch(gamesNote, /<img\b|srcset=|loading=|decoding=/)
  await assert.rejects(access(new URL("../../dist/assets/notes/games/", import.meta.url)))
  assert.doesNotMatch(home, /I'd rather build something that answers their questions first/)
  assert.doesNotMatch(note, /<h1 class="page-title">Notes<\/h1>/)
  assert.ok(note.includes('<h1 class="note-title">Pretty Is Not the Same as Clear</h1>'))
  assert.ok(note.includes('datetime="2026-12-03"'))
  assert.ok(note.includes('href="https://nirjxr26.github.io/Portfolio/"'))
  assert.doesNotMatch(note, /old-homepage|This is what my old one looked like/)
  assert.ok(
    note.replace(/\s+/g, " ").includes("rather build something that answers their questions first"),
  )
  assert.ok(
    sitemap.includes("<loc>https://www.nirjar.me/notes/pretty-is-not-the-same-as-clear/</loc>"),
  )
  assert.ok(llms.includes("Pretty Is Not the Same as Clear"))
})

test("content pages show breadcrumbs above the shared footer separator", () => {
  for (const page of [home, projects, note]) {
    const breadcrumbs = page.indexOf('class="crumbs"')
    const footerBar = page.indexOf('class="foot-bar"')
    assert.ok(breadcrumbs >= 0)
    assert.ok(footerBar > breadcrumbs)
    assert.ok(page.includes('aria-label="Breadcrumb"'))
    assert.ok(page.includes('<span class="crumbs-name">Navigation</span>'))
    assert.match(page, /<span class="crumbs-prefix" aria-hidden="true">\s*~ \/[^<]*<\/span>/)
  }
  assert.doesNotMatch(note, /href="\/notes"/)
  assert.doesNotMatch(notFound, /breadcrumbs|foot-bar/)
})

test("pages expose robots meta, with noindex on the 404 page", () => {
  for (const page of [home, projects, note, resumePage]) {
    assert.match(
      page,
      /<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">/,
    )
  }
  assert.match(notFound, /<meta name="robots" content="noindex, nofollow">/)
})

test("content pages emit BreadcrumbList schema matching visible breadcrumbs", () => {
  const cases = [
    [home, [["Home", "https://www.nirjar.me/"]]],
    [
      projects,
      [
        ["Home", "https://www.nirjar.me/"],
        ["Projects", "https://www.nirjar.me/projects/"],
      ],
    ],
    [
      note,
      [
        ["Home", "https://www.nirjar.me/"],
        [
          "Pretty Is Not the Same as Clear",
          "https://www.nirjar.me/notes/pretty-is-not-the-same-as-clear/",
        ],
      ],
    ],
  ]
  for (const [page, expected] of cases) {
    const schema = JSON.parse(
      page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
    )
    const list = schema["@graph"].find((item) => item["@type"] === "BreadcrumbList")
    assert.ok(list)
    assert.deepEqual(
      list.itemListElement.map((item) => [item.name, item.item]),
      expected,
    )
    assert.deepEqual(
      list.itemListElement.map((item) => item.position),
      expected.map((_, index) => index + 1),
    )
  }
  const notFoundSchema = JSON.parse(
    notFound.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  )
  assert.ok(!notFoundSchema["@graph"].some((item) => item["@type"] === "BreadcrumbList"))
})

test("note BlogPosting schema includes dateModified", () => {
  const schema = JSON.parse(
    note.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  )
  const posting = schema["@graph"].find((item) => item["@type"] === "BlogPosting")
  assert.equal(posting.datePublished, "2026-12-03")
  assert.equal(posting.dateModified, "2026-12-06")
})

test("home external links and error canonical", () => {
  assert.match(home, /href="https:\/\/mlflow\.org"[^>]*target="_blank"/)
  assert.ok(notFound.includes('<link rel="canonical" href="https://www.nirjar.me/">'))
})

test("every built page keeps one h1 and accessible images and links", async () => {
  const pages = []
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const child = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir)
      if (entry.isDirectory()) await walk(child)
      else if (entry.name.endsWith(".html"))
        pages.push([child.pathname, await readFile(child, "utf8")])
    }
  }
  await walk(new URL("../../dist/", import.meta.url))
  assert.equal(pages.length, 8)
  for (const [path, page] of pages) {
    const headings = (page.match(/<h1\b/g) || []).length
    assert.equal(headings, 1, path)
    for (const img of page.matchAll(/<img\b[^>]*>/g)) {
      assert.match(img[0], /\salt="[^"]*"/, path)
    }
    for (const anchor of page.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
      const text = anchor[1]
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim()
      assert.ok(
        text || /\baria-label="[^"]+"/.test(anchor[0]),
        path + ": " + anchor[0].slice(0, 80),
      )
    }
  }
})
