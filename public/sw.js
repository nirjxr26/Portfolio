// Service Worker for nirjar.me - Offline Reading & Performance
const CACHE_NAME = "nirjar-portfolio-v8"
const IS_LOCAL = ["localhost", "127.0.0.1", "[::1]"].includes(self.location.hostname)

const PRECACHE_ASSETS = ["/", "/site.webmanifest", "/assets/brand/favicon.svg?v=6"]

const cacheResponse = async (request, response) => {
  const noStore = (response?.headers.get("cache-control") || "").includes("no-store")
  if (response?.status === 200 && response.type === "basic" && !noStore) {
    const cache = await caches.open(CACHE_NAME)
    await cache.put(request, response.clone())
  }
  return response
}

const networkFirst = async (request) => cacheResponse(request, await fetch(request))

self.addEventListener("install", (event) => {
  self.skipWaiting()
  if (IS_LOCAL) return
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      try {
        await cache.addAll(PRECACHE_ASSETS)
      } catch {
        // Tolerant to individual route failure during pre-caching
      }
    })(),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      const keys = await caches.keys()
      if (IS_LOCAL) {
        await self.registration.unregister()
        await Promise.all(keys.map((key) => caches.delete(key)))
        return
      }
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    })(),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (IS_LOCAL || request.method !== "GET") return

  const url = new URL(request.url)
  // Skip external analytics, edge APIs and non-same-origin calls.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return

  // Cache-first only for hashed bundles and versioned fonts.
  if (url.pathname.startsWith("/_astro/") || url.pathname.startsWith("/fonts/")) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request)
        return cached || networkFirst(request)
      })(),
    )
    return
  }

  // HTML navigation: network-first, with the cached page or home as offline fallback.
  if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html")) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request)
          const type = response?.headers.get("content-type") || ""
          return type.includes("text/html") ? cacheResponse(request, response) : response
        } catch {
          return (await caches.match(request)) || caches.match("/")
        }
      })(),
    )
    return
  }

  // Other assets: show the cached copy immediately, refresh it in the background.
  const network = fetch(request)
    .then((response) => cacheResponse(request, response))
    .catch(() => undefined)
  event.waitUntil(network)
  event.respondWith(
    (async () => (await caches.match(request)) || (await network) || Response.error())(),
  )
})
