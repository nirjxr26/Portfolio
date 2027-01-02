import test from "node:test"
import assert from "node:assert/strict"
import {
  home,
  projects,
  note,
  gamesNote,
  shiftsNote,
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

test("keyboard users get a skip link before the page content", () => {
  for (const page of [home, projects, note, notFound]) {
    const skipLink = page.indexOf('class="skip-link"')
    const layout = page.indexOf('class="layout"')
    assert.ok(skipLink >= 0 && skipLink < layout)
    assert.ok(page.includes('href="#main-content"'))
    assert.match(page, /<main id="main-content" tabindex="-1"/)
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
  assert.doesNotMatch(notFound, /<aside\b/)
  assert.ok(home.includes('class="social-links"'))
  assert.ok(projects.includes('class="social-links"'))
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
  assert.match(indexMd.replace(/<[^>]+>/g, ""), /local-first TUI forensic tool/)
  assert.match(projects.replace(/<[^>]+>/g, ""), /local-first TUI forensic tool/)
  assert.doesNotMatch(home, /Every choice has a price/)
  assert.match(humans, /Stack: Astro, TypeScript, CSS/)
})

test("resume PDF is built, shown inline on the resume page, and linked from the site footer", async () => {
  await access(new URL("../../dist/resume.pdf", import.meta.url))
  assert.ok(home.includes('href="/resume/"'))
  assert.ok(projects.includes('href="/resume/"'))
  assert.ok(resumePage.includes('src="/resume.pdf"'))
  assert.ok(resumePage.includes('href="/resume.pdf"'))
  assert.ok(resumePage.includes('href="/resume.pdf" download'))
  assert.match(resumePage, />\s*Open PDF\s*<\/a>/)
  assert.match(resumePage, />\s*Download PDF\s*<\/a>/)
  assert.ok(resumePage.includes("resume-bar"))
  assert.ok(resumePage.includes("resume-frame"))
  assert.doesNotMatch(resumePage, /page-title|footer-bar|breadcrumbs/)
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
    "../../dist/fonts/TX-02-Data.woff2",
    "../../dist/assets/education/charusat.png",
    "../../dist/assets/education/charusat.webp",
    "../../dist/assets/education/gls.webp",
  ]) {
    await assert.rejects(access(new URL(file, import.meta.url)))
  }
})

test("home links to the standalone published note page", async () => {
  assert.match(home, /<h2>Notes<\/h2>/)
  assert.ok(home.includes('href="/notes/eight-shifts-to-watch-in-2027/"'))
  assert.ok(home.includes("Eight shifts to watch in 2027"))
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
  assert.doesNotMatch(gamesNote, /<h3>|Survival Horror|Total:/)
  assert.doesNotMatch(gamesNote, /<figcaption>/)
  assert.equal((gamesNote.match(/<table class="games-table">/g) || []).length, 14)
  const groupHeaders = [...gamesNote.matchAll(/<th scope="col">([^<]+)<\/th>/g)].map((match) =>
    match[1].trim(),
  )
  assert.equal(groupHeaders.length, 14)
  assert.ok(groupHeaders.includes("Rockstar"))
  assert.ok(groupHeaders.includes("Far Cry"))
  assert.ok(groupHeaders.includes("Forza Horizon"))
  assert.ok(groupHeaders.includes("Other"))
  assert.ok(groupHeaders.some((header) => header.startsWith("Assassin")))
  assert.ok(!gamesNote.includes('<th scope="col">Games I'))
  assert.equal((gamesNote.match(/scope="row"/g) || []).length, 0)
  assert.equal((gamesNote.match(/<tr>/g) || []).length, 28)
  assert.equal((gamesNote.match(/class="game-names"/g) || []).length, 14)
  assert.equal((gamesNote.match(/class="games-column"/g) || []).length, 2)
  const gameLists = [...gamesNote.matchAll(/<ul class="game-names">([\s\S]*?)<\/ul>/g)]
  assert.equal(
    gameLists.reduce((count, match) => count + (match[1].match(/<li>/g) || []).length, 0),
    53,
  )
  assert.doesNotMatch(gamesNote, /game-list|game-group|GTA Online|Trilogy|GTA: Vice City/)
  const order = [
    "GTA III",
    "Vice City",
    "San Andreas",
    "GTA IV",
    "GTA V",
    "Red Dead Redemption 2",
    "Modern Warfare",
    "Modern Warfare 2",
    "Modern Warfare 3",
    "Black Ops",
    "Black Ops II",
    "Black Ops III",
    "World at War",
    "Ghosts",
    "Advanced Warfare",
    "Far Cry 3",
    "Far Cry 4",
    "Far Cry 5",
    "Just Cause 2",
    "Just Cause 3",
    "Watch Dogs",
    "Watch Dogs 2",
    "Prince of Persia",
    "The Forgotten Sands",
    "Rise of the Tomb Raider",
    "Shadow of the Tomb Raider",
    "2 (Remake)",
    "3 (Remake)",
    "4 (Remake)",
    "5",
    "6",
    "7: Biohazard",
    "Village",
    "Revelations",
    "Revelations 2",
    "Brotherhood",
    "Revelations",
    "IV: Black Flag",
    "Unity",
    "Syndicate",
    "The Last of Us Part I",
    "The Last of Us Part II",
    "Prototype",
    "Prototype 2",
    "Project I.G.I.",
    "I.G.I. 2: Covert Strike",
    "Forza Horizon 5",
    "Forza Horizon 6",
    "Ghost of Tsushima",
    "Days Gone",
    "Dying Light: The Beast",
    "Total Overdose",
    "Need for Speed: Most Wanted",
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
  const noteText = note
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,])/g, "$1")
  assert.ok(noteText.includes("I did the same thing with my old website."))
  assert.ok(noteText.includes("Astro, a framework designed for"))
  assert.ok(
    sitemap.includes("<loc>https://www.nirjar.me/notes/pretty-is-not-the-same-as-clear/</loc>"),
  )
  assert.ok(llms.includes("Pretty Is Not the Same as Clear"))
})

test("eight shifts note publishes the article with its sources", () => {
  assert.ok(shiftsNote.includes('<h1 class="note-title">Eight shifts to watch in 2027</h1>'))
  assert.ok(!shiftsNote.includes("Nirjar Goswami, January 2027"))
  assert.ok(shiftsNote.includes('datetime="2027-01-01"'))
  const shiftsText = shiftsNote.replace(/<[^>]+>/g, "").replace(/\s+/g, " ")
  assert.ok(
    shiftsText.includes(
      "I study computer science, so I did not expect to spend time on interest rates and birth rates.",
    ),
  )
  assert.ok(
    shiftsText.includes(
      "These are the eight shifts I am watching, some already here and some only starting.",
    ),
  )
  for (const heading of [
    "Money costs more",
    "Degrees are being judged on return",
    "Families are getting smaller and later",
    "Weight loss is turning to muscle care",
    "Smart glasses are challenging the phone",
    "AI is making proof of authorship matter",
    "Digital payments need an offline backup",
    "Globalisation is turning selective",
    "What I take from it",
  ]) {
    assert.ok(
      [...shiftsNote.matchAll(/<h3>([\s\S]*?)<\/h3>/g)].some(
        (match) =>
          match[1]
            .replace(/<[^>]+>/g, "")
            .replace(/\s+/g, " ")
            .trim() === heading,
      ),
      heading,
    )
  }
  for (const url of [
    "https://www.business-standard.com/s/2gBUiTS",
    "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2282525",
    "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2288850",
    "https://doi.org/10.1016/S2213-8587(23)00119-5",
    "https://www.nature.com/articles/s41366-026-02118-y",
    "https://www.counterpointresearch.com/research_portal/global-smart-glasses-model-shipments-tracker-h1-2026-update/",
    "https://www.nationthailand.com/news/world/40075038",
    "https://www.wionews.com/world/digital-banking-under-attack-global-central-banks-urge-households-to-keep-emergency-cash-amid-cyber-threats-1798031774290",
    "https://www.npci.org.in/product/upi/product-statistics",
  ]) {
    assert.ok(shiftsNote.includes(`href="${url}"`), url)
  }
  assert.doesNotMatch(
    shiftsText,
    /\b(?:United States|USA|American|Pew|Federal Reserve|Trump|European Central Bank)\b/i,
  )
  for (const evidence of [
    "4.50 crore students were in higher education in 2023-24",
    "total fertility rate is 2.0",
    "11.4% of adults",
    "UPI processed 25.85 billion transactions in December 2026",
  ]) {
    assert.ok(shiftsText.includes(evidence), evidence)
  }
  assert.ok(
    shiftsText.includes("A backup you have never restored is not necessarily a reliable backup."),
  )
  assert.ok(
    sitemap.includes("<loc>https://www.nirjar.me/notes/eight-shifts-to-watch-in-2027/</loc>"),
  )
  assert.ok(llms.includes("Eight shifts to watch in 2027"))
})

test("content pages show breadcrumbs above the shared footer separator", () => {
  for (const page of [home, projects, note]) {
    const breadcrumbs = page.indexOf('class="breadcrumbs"')
    const footerBar = page.indexOf('class="footer-bar"')
    assert.ok(breadcrumbs >= 0)
    assert.ok(footerBar > breadcrumbs)
    assert.ok(page.includes('aria-label="Breadcrumb"'))
    assert.ok(page.includes('<span class="breadcrumbs-name">Navigation</span>'))
    assert.match(page, /<span class="breadcrumbs-prefix" aria-hidden="true">\s*~ \/[^<]*<\/span>/)
  }
  assert.doesNotMatch(note, /href="\/notes"/)
  assert.doesNotMatch(notFound, /breadcrumbs|footer-bar/)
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
  assert.equal(pages.length, 9)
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
