// ============================================================================
// ELCIONE ASSET SERVICE WORKER (REAL BROWSER CACHE, EXCLUDES ALL VIDEOS)
// ============================================================================
const CACHE_NAME = 'elcione-assets-v1'
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(\?.*)?$/i
const IMMUTABLE_ASSET_RE = /\/assets\/.+-[A-Za-z0-9_-]{6,}\.[a-z0-9]+$/i
const CACHEABLE_EXT_RE = /\.(jpg|jpeg|png|webp|gif|svg|ttf|woff2|woff|mp3|wav|ogg|m4a|js|css)(\?.*)?$/i

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('elcione-assets-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

const shouldCacheResponse = (res) =>
  Boolean(res && res.ok && res.status === 200 && res.type === 'basic')

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Video selalu manual by click play — jangan pernah dicegat atau di-cache preloader SW
  if (VIDEO_EXT_RE.test(url.pathname)) return

  // Abaikan Range request (206 Partial Content untuk audio streaming & ID3 cover)
  if (req.headers.has('range')) return

  // Abaikan endpoint dev server
  if (
    url.pathname.includes('/@vite') ||
    url.pathname.includes('/@fs') ||
    url.pathname.includes('/node_modules/')
  ) {
    return
  }

  // Navigasi HTML: Network-First agar deploy terbaru selalu diambil, fallback ke cache bila offline
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then((netRes) => {
          if (shouldCacheResponse(netRes)) {
            const copy = netRes.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {})
          }
          return netRes
        })
        .catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(req)))
    )
    return
  }

  if (!CACHEABLE_EXT_RE.test(url.pathname)) return

  // Aset Vite ber-hash (immutable): Cache-First murni
  if (IMMUTABLE_ASSET_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req)
        if (cached && cached.ok && cached.status === 200) return cached
        const netRes = await fetch(req)
        if (shouldCacheResponse(netRes)) {
          cache.put(req, netRes.clone()).catch(() => {})
        }
        return netRes
      })
    )
    return
  }

  // Aset statis tak ber-hash (photos, fonts, svg): Cache-First cepat + validasi latar halus
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req)
      if (cached && cached.ok && cached.status === 200) {
        return cached
      }
      const netRes = await fetch(req)
      if (shouldCacheResponse(netRes)) {
        cache.put(req, netRes.clone()).catch(() => {})
      }
      return netRes
    })
  )
})
