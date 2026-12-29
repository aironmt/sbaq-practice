// Makes the app work offline. The browser runs this file separately from the app.
// The build fills in the two placeholders: see scripts/offline-plugin.ts.
const VERSION = '__VERSION__'
const FILES = __FILES__

const PREFIX = 'sbaq-practice-'
const CACHE = PREFIX + VERSION

// Save every file of the new version. If any download fails, the old version stays in use.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

// Remove older versions, leaving alone anything that isn't ours.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

// Use the saved copy first, so the app opens quickly with or without a connection.
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const wanted = request.mode === 'navigate' ? 'index.html' : request
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(wanted))
      .then((saved) => saved ?? fetch(request)),
  )
})
