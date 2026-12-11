import { createHash } from "node:crypto"
import { readdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const HASH_PATTERN = /'sha256-([^']+)'/g
const SCRIPT_PATTERN = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g

export function hashInlineScript(content) {
  return createHash("sha256").update(content).digest("base64")
}

export function extractHashesFromHtml(html) {
  return [...html.matchAll(SCRIPT_PATTERN)].map((match) => hashInlineScript(match[1]))
}

export function extractListedHashes(cspValue) {
  return [...cspValue.matchAll(HASH_PATTERN)].map((match) => match[1])
}

export function findCspValue(vercelConfig) {
  for (const entry of vercelConfig.headers ?? []) {
    for (const header of entry.headers ?? []) {
      if (header.key?.toLowerCase() === "content-security-policy") return header.value
    }
  }
  throw new Error("No Content-Security-Policy header found in vercel.json")
}

export function diffHashes(computed, listed) {
  const listedSet = new Set(listed)
  const computedSet = new Set(computed)
  return {
    missing: [...computedSet].filter((hash) => !listedSet.has(hash)),
    stale: [...listedSet].filter((hash) => !computedSet.has(hash)),
  }
}

export function replaceCspHashesInText(text, hashes) {
  const replacement = hashes.map((hash) => "'sha256-" + hash + "'").join(" ")
  return text.replace(/'sha256-[^']+'(?:\s+'sha256-[^']+')*/g, replacement)
}

export function uniqueInOrder(values) {
  return [...new Set(values)]
}

export async function collectPageHashes(distDir) {
  const files = []
  async function walk(dir, prefix) {
    const entries = await readdir(dir, { withFileTypes: true })
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      const rel = prefix ? prefix + "/" + entry.name : entry.name
      if (entry.isDirectory()) await walk(join(dir, entry.name), rel)
      else if (entry.name.endsWith(".html")) files.push(rel)
    }
  }
  await walk(distDir, "")
  const byFile = {}
  for (const rel of files.sort()) {
    const html = await readFile(join(distDir, rel), "utf8")
    const hashes = extractHashesFromHtml(html)
    if (hashes.length) byFile[rel] = hashes
  }
  return byFile
}

async function main() {
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
  const distDir = join(rootDir, "dist")
  const vercelPath = join(rootDir, "vercel.json")
  let byFile
  try {
    byFile = await collectPageHashes(distDir)
  } catch {
    console.error("dist/ not found. Run npm run build first.")
    return 1
  }
  const computed = uniqueInOrder(Object.values(byFile).flat())
  if (!computed.length) {
    console.error("No JSON-LD inline scripts found in dist/.")
    return 1
  }
  const vercelText = await readFile(vercelPath, "utf8")
  const listed = extractListedHashes(findCspValue(JSON.parse(vercelText)))
  const { missing, stale } = diffHashes(computed, listed)
  if (!missing.length && !stale.length) {
    console.log(
      "CSP hashes in sync: " +
        computed.length +
        " inline script(s) across " +
        Object.keys(byFile).length +
        " page(s).",
    )
    return 0
  }
  if (!process.argv.includes("--write")) {
    console.error("CSP hashes out of sync with built JSON-LD scripts.")
    for (const hash of missing) console.error("  missing from vercel.json: sha256-" + hash)
    for (const hash of stale) console.error("  stale in vercel.json:     sha256-" + hash)
    console.error("Run npm run sync:csp to update vercel.json.")
    return 1
  }
  const updated = replaceCspHashesInText(vercelText, computed)
  if (updated === vercelText) {
    console.error("CSP sha256 token run not found in vercel.json; refusing to guess.")
    return 1
  }
  await writeFile(vercelPath, updated)
  console.log(
    "Updated vercel.json CSP hashes: +" +
      missing.length +
      " missing, -" +
      stale.length +
      " stale (" +
      computed.length +
      " total).",
  )
  return 0
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) process.exit(await main())
