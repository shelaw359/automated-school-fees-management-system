/* EduFees service worker.
 *
 * - Keeps the app's own static files (scripts, styles, icons) so it opens fast and can be installed.
 * - Shows a friendly page when the device is offline.
 * - NEVER touches the API. The API lives on another address, and fee data, receipts and parent
 *   details are always fetched live and are not stored by this file.
 *
 * To roll out a change to the cached files, bump VERSION.
 */
const VERSION = 'v1'
const STATIC_CACHE = `edufees-static-${VERSION}`
const OFFLINE_URL = '/offline.html'
const PRECACHE_URLS = [
  OFFLINE_URL,
  '/favicon.svg',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('edufees-') && key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') {
    return
  }

  const url = new URL(request.url)
  // The API is on a different address, so it is never handled here.
  if (url.origin !== self.location.origin) {
    return
  }

  // Pages: always ask the network first, and show the offline page if it is not reachable.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)))
    return
  }

  // Built files (their names change whenever their content changes) and the app icons.
  if (url.pathname.startsWith('/assets/') || PRECACHE_URLS.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
  }
})