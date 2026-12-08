// Service Worker for nirjar.me - Offline Reading & Performance
const CACHE_NAME = "nirjar-portfolio-v3"

const PRECACHE_ASSETS = [
  "/",
  "/site.webmanifest",
  "/assets/brand/favicon.svg",
]

self.addEventListener("install", (event) => {
  self.skipWaiting()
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
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
    ]),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event

  if (request.method !== "GET") return

  const url = new URL(request.url)

  // Skip external analytics, edge APIs, and non-same-origin calls
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return

  // Cache-First for static hashed assets, fonts, and images
  if (
    url.pathname.startsWith("/_assets/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/assets/")
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        const networkResponse = await fetch(request)
        const noStore = (networkResponse?.headers.get("cache-control") || "").includes("no-store")
        if (networkResponse?.status === 200 && networkResponse.type === "basic" && !noStore) {
          const clone = networkResponse.clone()
          const cache = await caches.open(CACHE_NAME)
          await cache.put(request, clone)
        }
        return networkResponse
      })(),
    )
    return
  }

  // HTML navigation & articles: Stale-While-Revalidate with offline fallback
  if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html")) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request)
          const contentType = networkResponse?.headers.get("content-type") || ""
          const noStore = (networkResponse?.headers.get("cache-control") || "").includes("no-store")
          if (
            networkResponse?.status === 200 &&
            networkResponse.type === "basic" &&
            contentType.includes("text/html") &&
            !noStore
          ) {
            const clone = networkResponse.clone()
            const cache = await caches.open(CACHE_NAME)
            await cache.put(request, clone)
          }
          return networkResponse
        } catch {
          const cached = await caches.match(request)
          return cached || caches.match("/")
        }
      })(),
    )
    return
  }

  // Generic assets: Network first, fallback to cache
  event.respondWith(
    (async () => {
      try {
        const networkResponse = await fetch(request)
        const noStore = (networkResponse?.headers.get("cache-control") || "").includes("no-store")
        if (networkResponse?.status === 200 && networkResponse.type === "basic" && !noStore) {
          const clone = networkResponse.clone()
          const cache = await caches.open(CACHE_NAME)
          await cache.put(request, clone)
        }
        return networkResponse
      } catch {
        return caches.match(request)
      }
    })(),
  )
})
