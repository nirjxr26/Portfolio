import { spawn, spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { createServer as createNetServer } from "node:net"
import { dirname, extname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const distDir = join(rootDir, "dist")

const MIME = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".otf": "font/otf",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".pdf": "application/pdf",
  ".md": "text/markdown",
}

const PAGES = [
  "/",
  "/projects/",
  "/projects/bastion/",
  "/projects/trace/",
  "/projects/hookdrop/",
  "/projects/kost/",
  "/projects/parapet/",
  "/notes/pretty-is-not-the-same-as-clear/",
  "/notes/teaching-how-to-code-is-broken/",
  "/notes/games-ive-played/",
  "/resume/",
  "/404.html",
  "/500.html",
]
const WIDTHS = [1280, 850, 390, 360, 320]

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "google-chrome",
    "google-chrome-stable",
    "chromium",
    "chromium-browser",
    "chrome",
  ]
  for (const candidate of candidates) {
    if (!candidate) continue
    if (candidate.includes("/") || candidate.includes("\\")) {
      if (existsSync(candidate)) return candidate
    } else {
      const probe = spawnSync(candidate, ["--version"], { stdio: "ignore" })
      if (!probe.error && probe.status === 0) return candidate
    }
  }
  return null
}

function freePort() {
  return new Promise((resolvePort, rejectPort) => {
    const probe = createNetServer()
    probe.on("error", rejectPort)
    probe.listen(0, "127.0.0.1", () => {
      const port = probe.address().port
      probe.close(() => resolvePort(port))
    })
  })
}

async function main() {
  if (!existsSync(distDir)) {
    console.error("dist/ not found. Run npm run build first.")
    return 1
  }
  const chromePath = findChrome()
  if (!chromePath) {
    console.error("Chrome/Chromium not found. Install Chrome or set CHROME_PATH.")
    return 1
  }
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname)
      if (path.endsWith("/")) path += "index.html"
      const data = await readFile(join(distDir, path))
      res.writeHead(200, { "Content-Type": MIME[extname(path)] || "application/octet-stream" })
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end("not found")
    }
  })
  await new Promise((done) => server.listen(0, "127.0.0.1", done))
  const sitePort = server.address().port
  const debugPort = await freePort()
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--remote-debugging-port=" + debugPort,
      "--remote-debugging-address=127.0.0.1",
      "about:blank",
    ],
    { stdio: "ignore" },
  )
  let ws = null
  let failures = 0
  try {
    let targets = null
    for (let attempt = 0; attempt < 40 && !targets; attempt += 1) {
      try {
        const response = await fetch("http://127.0.0.1:" + debugPort + "/json/list")
        if (response.ok) targets = await response.json()
      } catch {
        targets = null
      }
      if (!targets) await new Promise((done) => setTimeout(done, 500))
    }
    if (!targets) throw new Error("Chrome DevTools endpoint did not come up")
    const page = targets.find((target) => target.type === "page")
    ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((resolveOpen, rejectOpen) => {
      ws.onopen = resolveOpen
      ws.onerror = rejectOpen
    })
    let seq = 0
    const pending = new Map()
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data)
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message)
        pending.delete(message.id)
      }
    }
    function send(method, params = {}) {
      seq += 1
      const id = seq
      return new Promise((done) => {
        pending.set(id, done)
        ws.send(JSON.stringify({ id, method, params }))
      })
    }
    await send("Page.enable")
    await send("Emulation.enable")
    const expression =
      "JSON.stringify({ iw: innerWidth, docSW: document.documentElement.scrollWidth })"
    for (const width of WIDTHS) {
      await send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 844,
        deviceScaleFactor: 1,
        mobile: width <= 800,
      })
      for (const path of PAGES) {
        await send("Page.navigate", { url: "http://127.0.0.1:" + sitePort + path })
        await new Promise((done) => setTimeout(done, 900))
        const evaluated = await send("Runtime.evaluate", { expression, returnByValue: true })
        const result = JSON.parse(evaluated.result?.result?.value ?? "{}")
        const ok = result.docSW <= result.iw
        if (!ok) failures += 1
        console.log(
          (ok ? "PASS" : "FAIL") +
            " " +
            width +
            "px " +
            path +
            " docSW=" +
            result.docSW +
            " iw=" +
            result.iw,
        )
      }
    }
    if (!failures) {
      console.log(
        "Overflow check passed: no horizontal scroll at " +
          WIDTHS.length +
          " widths x " +
          PAGES.length +
          " pages.",
      )
    }
    return failures ? 1 : 0
  } finally {
    if (ws) ws.close()
    chrome.kill()
    server.close()
  }
}

process.exit(await main())
