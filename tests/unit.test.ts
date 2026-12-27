import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { notes } from "../src/data/notes.ts"
import { latestModified, noteUrl, sortedNotes } from "../src/lib/notes-feed.ts"
import { createStructuredData, structuredDataHash } from "../src/lib/structured-data.ts"

describe("structured data", () => {
  it("builds a graph with person, website and page nodes", () => {
    const json = createStructuredData("https://www.nirjar.me/", {
      title: "Example | Nirjar Goswami",
      description: "Example description.",
      url: "https://www.nirjar.me/example/",
      type: "WebPage",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "Example" }],
    })
    const parsed = JSON.parse(json)
    assert.equal(parsed["@context"], "https://schema.org")
    const types = parsed["@graph"].map((node: { [key: string]: unknown }) => node["@type"])
    assert.deepEqual(types, ["Person", "WebSite", "WebPage", "BreadcrumbList"])
  })

  it("includes dateModified on BlogPosting only when provided", () => {
    const base = {
      title: "T",
      description: "D",
      url: "https://www.nirjar.me/x/",
      type: "BlogPosting",
    }
    const withDate = JSON.parse(
      createStructuredData("https://www.nirjar.me/", { ...base, dateModified: "2026-01-02" }),
    )
    const posting = withDate["@graph"].find(
      (node: { [key: string]: unknown }) => node["@type"] === "BlogPosting",
    )
    assert.equal(posting.dateModified, "2026-01-02")
    const withoutDate = JSON.parse(createStructuredData("https://www.nirjar.me/", base))
    const plain = withoutDate["@graph"].find(
      (node: { [key: string]: unknown }) => node["@type"] === "BlogPosting",
    )
    assert.equal("dateModified" in plain, false)
  })

  it("hash is stable and content-sensitive", () => {
    const a = structuredDataHash("{}")
    assert.equal(a, structuredDataHash("{}"))
    assert.notEqual(a, structuredDataHash("{ }"))
    assert.match(a, /^[A-Za-z0-9+/]{43}=$/)
  })
})

describe("notes feed helpers", () => {
  it("sorts notes newest first without mutating source order", () => {
    const sorted = sortedNotes()
    assert.equal(sorted.length, notes.length)
    for (let i = 1; i < sorted.length; i++) {
      assert.ok(sorted[i - 1].publishedDate >= sorted[i].publishedDate)
    }
  })

  it("builds absolute note URLs and latest modified date", () => {
    assert.equal(noteUrl(notes[0]), "https://www.nirjar.me/notes/" + notes[0].slug + "/")
    assert.equal(latestModified(), "2026-12-19")
  })
})
