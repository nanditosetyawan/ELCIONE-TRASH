// ============================================================================
// SECTION: PRELOADER ASET NON-VIDEO & VERIFIKASI CACHE BROWSER NYATA
// ============================================================================
import { ambienceSources } from '../ambience/sounds'
import { tracks, loadTrackCovers } from '../music/tracks'

export const ELCIONE_ASSET_CACHE = 'elcione-assets-v1'

export interface PreloadAssetItem {
  url: string
  kind: 'image' | 'font' | 'audio' | 'script'
}

export interface PreloadProgress {
  loaded: number
  total: number
  percent: number
  fromCache: number
  fromNetwork: number
  allFromCache: boolean
}

export interface PreloadResult extends PreloadProgress {
  durationMs: number
  cacheApiAvailable: boolean
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(\?.*)?$/i

const toAbsoluteUrl = (path: string): string => {
  try {
    return new URL(path, window.location.origin).href
  } catch {
    return path
  }
}

const buildStaticAssetManifest = (): PreloadAssetItem[] => {
  const base = import.meta.env.BASE_URL
  const items: PreloadAssetItem[] = [
    // Font utama proyek
    { url: `${base}BagelFatOne-Regular.ttf`, kind: 'font' },
    { url: `${base}fonts/kalam-400-latin.woff2`, kind: 'font' },
    { url: `${base}fonts/kalam-400-latin-ext.woff2`, kind: 'font' },

    // SVG & ikon halaman
    { url: `${base}kincir-merah.svg`, kind: 'image' },
    { url: `${base}kincir-biru.svg`, kind: 'image' },
    { url: `${base}photo-paper-backprint.svg`, kind: 'image' },
    { url: `${base}favicon.png`, kind: 'image' },

    // 4 foto Hero
    { url: `${base}photos/01-hero/hero-01.jpg`, kind: 'image' },
    { url: `${base}photos/01-hero/hero-02.jpg`, kind: 'image' },
    { url: `${base}photos/01-hero/hero-03.jpg`, kind: 'image' },
    { url: `${base}photos/01-hero/hero-04.jpg`, kind: 'image' },

    // 4 foto Intro ("Hey everyone.")
    { url: `${base}photos/02-intro/intro-01.jpg`, kind: 'image' },
    { url: `${base}photos/02-intro/intro-02.jpg`, kind: 'image' },
    { url: `${base}photos/02-intro/intro-03.jpg`, kind: 'image' },
    { url: `${base}photos/02-intro/intro-04.jpg`, kind: 'image' },

    // 7 foto See All
    { url: `${base}photos/03-see-all/see-all-01.jpg`, kind: 'image' },
    { url: `${base}photos/03-see-all/see-all-02.jpg`, kind: 'image' },
    { url: `${base}photos/03-see-all/see-all-03.jpg`, kind: 'image' },
    { url: `${base}photos/03-see-all/see-all-04.jpg`, kind: 'image' },
    { url: `${base}photos/03-see-all/see-all-05.jpg`, kind: 'image' },
    { url: `${base}photos/03-see-all/see-all-06.jpg`, kind: 'image' },
    { url: `${base}photos/03-see-all/see-all-07.jpg`, kind: 'image' },

    // 6 foto Kartu Galeri Horizontal
    { url: `${base}photos/04-gallery-cards/card-01.jpg`, kind: 'image' },
    { url: `${base}photos/04-gallery-cards/card-02.jpg`, kind: 'image' },
    { url: `${base}photos/04-gallery-cards/card-03.jpg`, kind: 'image' },
    { url: `${base}photos/04-gallery-cards/card-04.jpg`, kind: 'image' },
    { url: `${base}photos/04-gallery-cards/card-05.jpg`, kind: 'image' },
    { url: `${base}photos/04-gallery-cards/card-06.jpg`, kind: 'image' }
  ]

  // Audio ambience
  for (const src of ambienceSources) {
    if (src && !VIDEO_EXT_RE.test(src)) {
      items.push({ url: src, kind: 'audio' })
    }
  }

  // Track musik navbar (video tetap TIDAK masuk preloader — manual by click play)
  for (const track of tracks) {
    if (track.src && !VIDEO_EXT_RE.test(track.src)) {
      items.push({ url: track.src, kind: 'audio' })
    }
  }

  return items
}

export const registerAssetServiceWorker = (): void => {
  if (typeof window === 'undefined' || !import.meta.env.PROD) return
  if (!('serviceWorker' in navigator)) return
  const base = import.meta.env.BASE_URL
  navigator.serviceWorker
    .register(`${base}sw.js`, { scope: base })
    .catch(() => {
      // Abaikan jika browser/mode privat menolak Service Worker; CacheStorage & HTTP cache tetap jalan
    })
}

const fetchWithTimeout = async (url: string, timeoutMs: number): Promise<Response> => {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, {
      cache: 'default',
      credentials: 'same-origin',
      signal: controller.signal
    })
  } finally {
    window.clearTimeout(timer)
  }
}

const warmImageDecode = (url: string, timeoutMs = 6000): Promise<void> =>
  new Promise((resolve) => {
    const img = new Image()
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      resolve()
    }
    const timer = window.setTimeout(done, timeoutMs)
    img.decoding = 'async'
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done)
      } else {
        done()
      }
    }
    img.onerror = done
    img.src = url
    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done)
      } else {
        done()
      }
    }
  })

const warmImageFromCachedBlob = async (cachedRes: Response): Promise<void> => {
  try {
    const blob = await cachedRes.clone().blob()
    const objUrl = URL.createObjectURL(blob)
    try {
      await warmImageDecode(objUrl, 2500)
    } finally {
      URL.revokeObjectURL(objUrl)
    }
  } catch {
    // Abaikan jika decode gagal
  }
}

const waitFontsReadySafely = async (timeoutMs = 4500): Promise<void> => {
  if (typeof document === 'undefined' || !document.fonts) return
  try {
    // Picu pemuatan font utama agar sudah siap sebelum ScrollTrigger menghitung geometri teks
    await Promise.race([
      Promise.allSettled([
        document.fonts.load('400 32px "Bagel Fat One"'),
        document.fonts.load('400 16px "Space Mono"'),
        document.fonts.load('400 20px "Kalam"'),
        document.fonts.ready
      ]),
      new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs))
    ])
  } catch {
    // Abaikan error font API pada browser lama
  }
}

const openRealAssetCache = async (): Promise<Cache | null> => {
  if (typeof window === 'undefined' || !('caches' in window)) return null
  try {
    return await window.caches.open(ELCIONE_ASSET_CACHE)
  } catch {
    return null
  }
}

export const preloadSiteAssets = async (options: {
  isMobile: boolean
  onProgress?: (p: PreloadProgress) => void
}): Promise<PreloadResult> => {
  const startedAt = performance.now()
  registerAssetServiceWorker()

  const items = buildStaticAssetManifest()

  // Khusus desktop bermouse: preload juga cat.js dan 11 file wav kursor kucing
  if (!options.isMobile) {
    try {
      const catMod = await import('../cat-cursor')
      for (const url of catMod.getCatCursorAssetUrls()) {
        if (!url || VIDEO_EXT_RE.test(url)) continue
        items.push({
          url,
          kind: url.toLowerCase().endsWith('.js') ? 'script' : 'audio'
        })
      }
    } catch {
      // Abaikan bila modul desktop cursor tidak tersedia
    }
  }

  // Deduplikasi URL absolut (dan pastikan tidak ada satu pun file video masuk manifest)
  const seen = new Set<string>()
  const uniqueItems: PreloadAssetItem[] = []
  for (const item of items) {
    const abs = toAbsoluteUrl(item.url)
    if (seen.has(abs) || VIDEO_EXT_RE.test(abs)) continue
    seen.add(abs)
    uniqueItems.push({ url: abs, kind: item.kind })
  }

  // Selalu cek keberadaan nyata di Browser CacheStorage (TIDAK pernah memakai flag localStorage!)
  const cache = await openRealAssetCache()
  const cacheApiAvailable = cache !== null
  const swControlsPage = Boolean(
    typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.controller
  )

  const total = uniqueItems.length + 1 // +1 langkah untuk readiness font dokumen
  let loaded = 0
  let fromCache = 0
  let fromNetwork = 0

  const emitProgress = () => {
    const percent = Math.min(100, Math.round((loaded / Math.max(1, total)) * 100))
    options.onProgress?.({
      loaded,
      total,
      percent,
      fromCache,
      fromNetwork,
      allFromCache: fromNetwork === 0 && fromCache > 0
    })
  }
  emitProgress()

  const processItem = async (item: PreloadAssetItem) => {
    try {
      const cachedRes = cache ? await cache.match(item.url) : undefined
      if (cachedRes && cachedRes.ok && cachedRes.status === 200) {
        fromCache++
        if (item.kind === 'image') {
          if (swControlsPage) {
            await warmImageDecode(item.url, 3000)
          } else {
            await warmImageFromCachedBlob(cachedRes)
          }
        }
        return
      }

      // Tidak ditemukan di cache (kunjungan pertama atau user baru hapus cache) -> ambil segar dari jaringan
      fromNetwork++
      const res = await fetchWithTimeout(item.url, 8000)
      if (res.ok && res.status === 200) {
        if (cache) {
          try {
            await cache.put(item.url, res.clone())
          } catch {
            // Abaikan bila kuota cache penuh
          }
        }
        if (item.kind === 'image') {
          await warmImageDecode(item.url, 4000)
        }
      }
    } catch {
      // Tetap lanjutkan aset lain agar 1 kegagalan jaringan tidak mengunci halaman loading
    } finally {
      loaded++
      emitProgress()
    }
  }

  // Jalankan antrean paralel terbatas (concurrency 6) agar ringan di semua browser
  const concurrency = 6
  let cursor = 0
  const workers = Array.from({ length: Math.min(concurrency, uniqueItems.length) }, async () => {
    while (cursor < uniqueItems.length) {
      const idx = cursor++
      await processItem(uniqueItems[idx])
    }
  })

  // Batas waktu aman total agar progres tidak pernah macet di 67%-69% pada koneksi lambat
  await Promise.race([
    Promise.all(workers),
    new Promise<void>((resolve) => window.setTimeout(resolve, 12000))
  ])
  await waitFontsReadySafely()
  loaded = total
  emitProgress()

  // Ekstrak cover album ID3 dari file musik yang kini sudah tersedia di cache
  loadTrackCovers()

  return {
    loaded,
    total,
    percent: 100,
    fromCache,
    fromNetwork,
    allFromCache: fromNetwork === 0 && fromCache > 0,
    durationMs: Math.round(performance.now() - startedAt),
    cacheApiAvailable
  }
}
