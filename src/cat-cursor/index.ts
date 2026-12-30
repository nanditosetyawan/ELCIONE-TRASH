// ============================================================================
// SECTION: CONTROLLER KURSOR KUCING DESKTOP (MEMAKAI cat.js APA ADANYA)
// ============================================================================
import catScriptUrl from './cat.js?url'

interface CatMouseInput {
  p: { x: number; y: number }
  left: boolean
  right: boolean
  other: boolean
  leftClicks: number
  rightClicks: number
  otherClicks: number
  scroll: number
  busy: boolean
  typed: boolean
  volume: number | null
}

export interface CatStyleDef {
  id: string
  name: string
  fur: string
  fur2: string
  eye: string
  animal?: string
  accent?: string
  word?: string
  power?: string
  accessory?: string
  [key: string]: unknown
}

export type CatToyPref = 'any' | 'yarn' | 'mouse' | 'feather' | 'fish' | 'none'

export interface CatCursorSettings {
  enabled: boolean
  showDot: boolean
  styleId: string
  size: number
  volume: number
  allowSleep: boolean
  toy: CatToyPref
}

interface CatRigUniforms {
  headC: [number, number, number, number]
  headF: [number, number, number, number]
  headL: [number, number, number, number]
  headU: [number, number, number, number]
  p2: [number, number, number, number]
}

declare class Follower {
  anim: {
    act: string
    t: number
    time: number
    heading: number
    spin: number
    toyShow: number
  }
  pos: { x: number; y: number }
  size: number
  scrollIdle: number
  cue: string | null
  allowSleep: boolean
  toy: string
  step(dt: number, mouse: CatMouseInput): void
}

declare class CatRenderer {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext | null
  lastRig?: { prims: unknown[]; u: CatRigUniforms }
  constructor(canvas: HTMLCanvasElement)
  draw(follower: Follower): void
}

declare class Effects {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D | null
  bits: unknown[]
  constructor(canvas: HTMLCanvasElement)
  draw(follower: Follower, dt: number): void
}

declare class CatSounds {
  base: string
  players: Record<string, HTMLAudioElement>
  volume: number
  constructor(base?: string)
  name(act: string): string | null
  play(act: string): void
}

declare const CAT_STYLES: CatStyleDef[]
declare let STYLE: CatStyleDef

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)'
const ACTIVE_HTML_CLASS = 'elcione-cat-cursor-active'
const STYLE_ELEMENT_ID = 'elcione-cat-cursor-style'
const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]'
const SETTINGS_STORAGE_KEY = 'elcione.catCursor.settings.v2'
const BASE_CAT_SCALE = 0.9
const DEFAULT_CAT_SIZE_PCT = 78
const DEFAULT_CAT_SIZE = Math.round(BASE_CAT_SCALE * DEFAULT_CAT_SIZE_PCT * 10) / 1000 // 0.702 (78%)
const MIN_CAT_SIZE = 0.45 // 50%
const MAX_CAT_SIZE = 1.35 // 150%
const POINTER_DOT_BOX = 16
const POINTER_DOT_HALF = POINTER_DOT_BOX / 2
const POINTER_DOT_INTERNAL = 64

export const DEFAULT_CAT_CURSOR_SETTINGS: Readonly<CatCursorSettings> = {
  enabled: true,
  showDot: true,
  styleId: 'midnight',
  size: DEFAULT_CAT_SIZE,
  volume: 0.7,
  allowSleep: true,
  toy: 'any'
}

const VALID_TOYS = new Set<CatToyPref>(['any', 'yarn', 'mouse', 'feather', 'fish', 'none'])

const clampNum = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

const readStoredSettings = (): CatCursorSettings => {
  const base: CatCursorSettings = { ...DEFAULT_CAT_CURSOR_SETTINGS }
  if (typeof window === 'undefined') return base
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<CatCursorSettings>
    if (typeof parsed.enabled === 'boolean') base.enabled = parsed.enabled
    if (typeof parsed.showDot === 'boolean') base.showDot = parsed.showDot
    if (typeof parsed.styleId === 'string' && parsed.styleId.trim()) base.styleId = parsed.styleId
    if (typeof parsed.size === 'number' && Number.isFinite(parsed.size)) {
      base.size = clampNum(Math.round(parsed.size * 1000) / 1000, MIN_CAT_SIZE, MAX_CAT_SIZE)
    }
    if (typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)) {
      base.volume = clampNum(Math.round(parsed.volume * 100) / 100, 0, 1)
    }
    base.allowSleep = true
    if (typeof parsed.toy === 'string' && VALID_TOYS.has(parsed.toy as CatToyPref)) {
      base.toy = parsed.toy as CatToyPref
    }
  } catch {
    // Abaikan jika storage diblokir atau rusak
  }
  return base
}

const persistSettings = (s: CatCursorSettings) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(s))
  } catch {
    // Abaikan jika storage penuh/diblokir
  }
}

let currentSettings: CatCursorSettings = readStoredSettings()
const settingsListeners = new Set<(s: CatCursorSettings) => void>()
let applySettingsToRuntime: (() => void) | null = null

const notifySettingsListeners = () => {
  const snapshot: CatCursorSettings = { ...currentSettings }
  for (const listener of settingsListeners) {
    listener(snapshot)
  }
}

export const getCatCursorSettings = (): CatCursorSettings => ({ ...currentSettings })

export const subscribeCatCursorSettings = (
  listener: (s: CatCursorSettings) => void
): (() => void) => {
  settingsListeners.add(listener)
  listener({ ...currentSettings })
  return () => {
    settingsListeners.delete(listener)
  }
}

export const updateCatCursorSettings = (patch: Partial<CatCursorSettings>): CatCursorSettings => {
  const next: CatCursorSettings = { ...currentSettings }
  if (typeof patch.enabled === 'boolean') next.enabled = patch.enabled
  if (typeof patch.showDot === 'boolean') next.showDot = patch.showDot
  if (typeof patch.styleId === 'string' && patch.styleId.trim()) next.styleId = patch.styleId
  if (typeof patch.size === 'number' && Number.isFinite(patch.size)) {
    next.size = clampNum(Math.round(patch.size * 1000) / 1000, MIN_CAT_SIZE, MAX_CAT_SIZE)
  }
  if (typeof patch.volume === 'number' && Number.isFinite(patch.volume)) {
    next.volume = clampNum(Math.round(patch.volume * 100) / 100, 0, 1)
  }
  next.allowSleep = true
  if (typeof patch.toy === 'string' && VALID_TOYS.has(patch.toy as CatToyPref)) {
    next.toy = patch.toy as CatToyPref
  }
  currentSettings = next
  persistSettings(next)
  applySettingsToRuntime?.()
  notifySettingsListeners()
  return { ...next }
}

export const resetCatCursorSettings = (): CatCursorSettings =>
  updateCatCursorSettings({ ...DEFAULT_CAT_CURSOR_SETTINGS })

const soundModules = import.meta.glob<string>('./sounds/*.wav', {
  eager: true,
  import: 'default'
})

const SOUND_URLS: Record<string, string> = {}
for (const [path, url] of Object.entries(soundModules)) {
  const match = path.match(/\/([^/]+)\.wav$/i)
  if (match?.[1]) {
    SOUND_URLS[match[1]] = url
  }
}

export const getCatCursorAssetUrls = (): string[] => [catScriptUrl, ...Object.values(SOUND_URLS)]

const FX_ACTIVE_ACTS = new Set([
  'leftPaw',
  'rightPaw',
  'bothPaws',
  'sleep',
  'meow',
  'purr',
  'fall',
  'loading'
])

// Aksi sementara di mana bola pointer disembunyikan lalu muncul lagi setelah selesai
const DOT_TEMP_HIDE_ACTS = new Set(['roll', 'fall', 'purr'])

// Aksi diam/otonom di mana bola pointer disembunyikan sampai user benar-benar menggerakkan mouse
const DOT_IDLE_HIDE_ACTS = new Set(['sit', 'stretch', 'play', 'sleep'])

// Sembunyikan bola pointer lebih cepat (4.5 detik) sebelum kucing mulai duduk (6s) / main (11s) / tidur
const DOT_IDLE_HIDE_SEC = 4.5

let catScriptPromise: Promise<void> | null = null
let desiredMounted = false
let pointerMql: MediaQueryList | null = null
let onPointerMqlChange: ((e: MediaQueryListEvent) => void) | null = null
let activeCleanup: (() => void) | null = null

const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && Boolean(target.closest(EDITABLE_SELECTOR))

const loadCatScriptOnce = (): Promise<void> => {
  if (typeof Follower === 'function' && typeof CatRenderer === 'function') {
    return Promise.resolve()
  }
  if (catScriptPromise) return catScriptPromise

  catScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = catScriptUrl
    script.async = false
    script.setAttribute('data-cat-cursor-script', 'true')
    script.onload = () => resolve()
    script.onerror = () => {
      catScriptPromise = null
      reject(new Error('Gagal memuat cat.js'))
    }
    document.head.appendChild(script)
  })

  return catScriptPromise
}

export const getCatCursorStyles = async (): Promise<CatStyleDef[]> => {
  try {
    await loadCatScriptOnce()
    if (typeof CAT_STYLES !== 'undefined' && Array.isArray(CAT_STYLES)) {
      return CAT_STYLES.map((c) => ({ ...c }))
    }
  } catch {
    // Kembalikan array kosong bila script gagal dimuat
  }
  return []
}

const ensureCursorStyleTag = () => {
  if (document.getElementById(STYLE_ELEMENT_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ELEMENT_ID
  style.setAttribute('data-cat-cursor-style', 'true')
  style.textContent = `
@media ${FINE_POINTER_QUERY} {
  html.${ACTIVE_HTML_CLASS},
  html.${ACTIVE_HTML_CLASS} *,
  html.${ACTIVE_HTML_CLASS} *::before,
  html.${ACTIVE_HTML_CLASS} *::after {
    cursor: none !important;
  }
}
#elcione-cat-cursor-canvas {
  position: fixed;
  left: 0;
  top: 0;
  width: 216px;
  height: 198px;
  pointer-events: none;
  z-index: 9999;
  contain: strict;
  backface-visibility: hidden;
  will-change: transform;
}
#elcione-cat-cursor-fx {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 10000;
  contain: strict;
}
#elcione-cat-cursor-dot {
  position: fixed;
  left: 0;
  top: 0;
  width: ${POINTER_DOT_BOX}px;
  height: ${POINTER_DOT_BOX}px;
  display: block;
  pointer-events: none;
  z-index: 10001;
  opacity: 1;
  transition: opacity 0.18s ease;
  will-change: transform, opacity;
}
@media (pointer: coarse), (hover: none) {
  #elcione-cat-cursor-canvas,
  #elcione-cat-cursor-fx,
  #elcione-cat-cursor-dot {
    display: none !important;
  }
}
`
  document.head.appendChild(style)
}

const removeCursorStyleTag = () => {
  document.getElementById(STYLE_ELEMENT_ID)?.remove()
}

const hash2d = (x: number, y: number): number => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return s - Math.floor(s)
}

const paintPointerSphere = (canvas: HTMLCanvasElement) => {
  const size = POINTER_DOT_INTERNAL
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const cx = size / 2
  const cy = size / 2
  const r = 21

  ctx.clearRect(0, 0, size, size)

  // 1. Bayangan jatuh halus (directional contact shadow)
  const drop = ctx.createRadialGradient(cx + 2.6, cy + 4.2, r * 0.2, cx + 2.6, cy + 4.2, r * 1.24)
  drop.addColorStop(0, 'rgba(6, 22, 11, 0.42)')
  drop.addColorStop(0.62, 'rgba(6, 22, 11, 0.16)')
  drop.addColorStop(1, 'rgba(6, 22, 11, 0)')
  ctx.fillStyle = drop
  ctx.beginPath()
  ctx.arc(cx + 2.6, cy + 4.2, r * 1.24, 0, Math.PI * 2)
  ctx.fill()

  // 2. Shading 3D bola hijau (basis #35d461 Our Member dengan gradasi highlight -> terminator -> core shadow)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.clip()

  const baseGrad = ctx.createRadialGradient(
    cx - r * 0.34,
    cy - r * 0.36,
    r * 0.06,
    cx + r * 0.1,
    cy + r * 0.12,
    r * 1.2
  )
  baseGrad.addColorStop(0, '#c2ffd2')
  baseGrad.addColorStop(0.18, '#5fe885')
  baseGrad.addColorStop(0.44, '#35d461')
  baseGrad.addColorStop(0.72, '#178a3b')
  baseGrad.addColorStop(0.91, '#0b491f')
  baseGrad.addColorStop(1, '#062f14')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, size, size)

  // 3. Tekstur micro-grain / noise permukaan bola (deterministik 2-oktaf mengikuti lengkung normal bola)
  const imgData = ctx.getImageData(0, 0, size, size)
  const data = imgData.data
  for (let py = 0; py < size; py++) {
    const ny = (py - cy) / r
    for (let px = 0; px < size; px++) {
      const nx = (px - cx) / r
      const r2 = nx * nx + ny * ny
      if (r2 >= 0.96) continue
      const idx = (py * size + px) * 4
      if (data[idx + 3] < 20) continue

      const nz = Math.sqrt(1 - r2)
      const fine = hash2d(px, py) - 0.5
      const med = hash2d(Math.floor(px * 0.5), Math.floor(py * 0.5)) - 0.5
      const microPore = hash2d(px + 19, py + 47) > 0.86 ? -0.35 : 0
      const strength = 0.65 + 0.45 * (1 - nz * 0.6)
      const delta = (fine * 30 + med * 20 + microPore * 22) * strength

      data[idx] = Math.max(0, Math.min(255, data[idx] + delta * 0.72))
      data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] + delta * 1.05))
      data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] + delta * 0.78))
    }
  }
  ctx.putImageData(imgData, 0, 0)

  // 4. Pantulan cahaya reflektor bawah-kanan (bounce rim light) & kedalaman tepi lengkung
  const bounceGrad = ctx.createRadialGradient(
    cx + r * 0.48,
    cy + r * 0.5,
    r * 0.04,
    cx + r * 0.34,
    cy + r * 0.36,
    r * 0.76
  )
  bounceGrad.addColorStop(0, 'rgba(165, 255, 196, 0.54)')
  bounceGrad.addColorStop(0.45, 'rgba(53, 212, 97, 0.2)')
  bounceGrad.addColorStop(1, 'rgba(53, 212, 97, 0)')
  ctx.fillStyle = bounceGrad
  ctx.fillRect(0, 0, size, size)

  const rimShadow = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r)
  rimShadow.addColorStop(0, 'rgba(4, 24, 10, 0)')
  rimShadow.addColorStop(0.75, 'rgba(4, 24, 10, 0.14)')
  rimShadow.addColorStop(1, 'rgba(4, 24, 10, 0.42)')
  ctx.fillStyle = rimShadow
  ctx.fillRect(0, 0, size, size)

  // 5. Cahaya reflektor specular utama & catchlight sekunder di sisi kiri-atas
  const specGlow = ctx.createRadialGradient(
    cx - r * 0.34,
    cy - r * 0.36,
    0,
    cx - r * 0.34,
    cy - r * 0.36,
    r * 0.56
  )
  specGlow.addColorStop(0, 'rgba(255, 255, 255, 0.72)')
  specGlow.addColorStop(0.45, 'rgba(218, 255, 228, 0.22)')
  specGlow.addColorStop(1, 'rgba(218, 255, 228, 0)')
  ctx.fillStyle = specGlow
  ctx.fillRect(0, 0, size, size)

  ctx.save()
  ctx.translate(cx - r * 0.36, cy - r * 0.39)
  ctx.rotate(-0.62)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 0.29, r * 0.15, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.fillStyle = 'rgba(255, 255, 255, 0.76)'
  ctx.beginPath()
  ctx.arc(cx - r * 0.14, cy - r * 0.52, r * 0.068, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

  // 6. Ring putih tipis keliling bola + kontras halus luar agar tetap tajam di latar terang & gelap
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(cx, cy, r + 3.4, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)'
  ctx.lineWidth = 3.8
  ctx.beginPath()
  ctx.arc(cx, cy, r + 1.2, 0, Math.PI * 2)
  ctx.stroke()
}

const drawForeheadLoadingSpinner = (
  ctx: CanvasRenderingContext2D | null,
  follower: Follower,
  renderer: CatRenderer,
  isBusy: boolean
) => {
  if (!ctx) return
  if (follower.anim.act !== 'loading' && !isBusy) return
  const u = renderer.lastRig?.u
  if (!u) return

  const spinnerPhase = u.p2[1] >= 0 ? u.p2[1] : (follower.anim.time * 0.9) % 1
  const k = follower.size
  const [hx, hy, , headR] = u.headC
  const [fx, fy] = u.headF
  const [ux, uy] = u.headU
  const rigX = hx + (fx * 0.44 + ux * 0.42) * headR
  const rigY = hy + (fy * 0.44 + uy * 0.42) * headR
  const sx = follower.pos.x + (rigX - 120) * k
  const sy = follower.pos.y - (rigY - 58) * k
  const radius = 5.4 * k
  const startAngle = spinnerPhase * Math.PI * 2 - Math.PI / 2

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineWidth = 2.1 * k
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'
  ctx.beginPath()
  ctx.arc(sx, sy, radius, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#' + (STYLE.accent || 'E5B437')
  ctx.beginPath()
  ctx.arc(sx, sy, radius, startAngle, startAngle + Math.PI * 1.15)
  ctx.stroke()
  ctx.restore()
}

const stopActiveRuntime = () => {
  applySettingsToRuntime = null
  if (activeCleanup) {
    activeCleanup()
    activeCleanup = null
  }
}

const startRuntime = async () => {
  if (activeCleanup || !desiredMounted) return
  if (!window.matchMedia(FINE_POINTER_QUERY).matches) return

  try {
    await loadCatScriptOnce()
  } catch {
    return
  }

  if (!desiredMounted || activeCleanup || !window.matchMedia(FINE_POINTER_QUERY).matches) {
    return
  }

  ensureCursorStyleTag()

  const catCanvas = document.createElement('canvas')
  catCanvas.id = 'elcione-cat-cursor-canvas'
  catCanvas.width = 432
  catCanvas.height = 396
  catCanvas.setAttribute('aria-hidden', 'true')

  const fxCanvas = document.createElement('canvas')
  fxCanvas.id = 'elcione-cat-cursor-fx'
  fxCanvas.setAttribute('aria-hidden', 'true')

  const dotEl = document.createElement('canvas')
  dotEl.id = 'elcione-cat-cursor-dot'
  dotEl.setAttribute('aria-hidden', 'true')
  paintPointerSphere(dotEl)

  document.body.appendChild(catCanvas)
  document.body.appendChild(fxCanvas)
  document.body.appendChild(dotEl)

  // Optimasi GPU tanpa menyentuh cat.js:
  // 1) Arahkan write style.left/top tiap frame di CatRenderer.draw menjadi GPU transform translate3d (0 reflow)
  const rawCatStyle = catCanvas.style
  let pendingCatX = 0
  let lastCatX = Number.NaN
  let lastCatY = Number.NaN
  const catStyleProxy = new Proxy(rawCatStyle, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
    set(target, prop, value) {
      if (prop === 'left') {
        pendingCatX = Number.parseFloat(String(value)) || 0
        return true
      }
      if (prop === 'top') {
        const nextY = Number.parseFloat(String(value)) || 0
        if (
          Number.isNaN(lastCatX) ||
          Math.abs(pendingCatX - lastCatX) >= 0.05 ||
          Math.abs(nextY - lastCatY) >= 0.05
        ) {
          lastCatX = pendingCatX
          lastCatY = nextY
          target.transform = `translate3d(${pendingCatX.toFixed(2)}px, ${nextY.toFixed(2)}px, 0)`
        }
        return true
      }
      return Reflect.set(target, prop, value, target)
    }
  })
  Object.defineProperty(catCanvas, 'style', {
    configurable: true,
    get: () => catStyleProxy
  })

  // 2) Matikan MSAA/depth/stencil tak terpakai pada shader SDF analitik WebGL2 (~4x hemat bandwidth framebuffer)
  const origGetContext = catCanvas.getContext.bind(catCanvas)
  ;(catCanvas as HTMLCanvasElement & { getContext: typeof catCanvas.getContext }).getContext = ((
    contextId: string,
    options?: Record<string, unknown>
  ) => {
    if (contextId === 'webgl2') {
      return origGetContext('webgl2', {
        ...(options ?? {}),
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance'
      })
    }
    return origGetContext(contextId as '2d', options as CanvasRenderingContext2DSettings)
  }) as typeof catCanvas.getContext

  let renderer: CatRenderer
  try {
    renderer = new CatRenderer(catCanvas)
    if (!renderer.gl) {
      catCanvas.remove()
      fxCanvas.remove()
      dotEl.remove()
      return
    }
  } catch {
    catCanvas.remove()
    fxCanvas.remove()
    dotEl.remove()
    return
  }

  const initX = window.innerWidth / 2
  const initY = window.innerHeight / 2

  let lastDotX = Number.NaN
  let lastDotY = Number.NaN
  const setDotPos = (x: number, y: number) => {
    if (x === lastDotX && y === lastDotY) return
    lastDotX = x
    lastDotY = y
    dotEl.style.transform = `translate3d(${x - POINTER_DOT_HALF}px, ${y - POINTER_DOT_HALF}px, 0)`
  }
  setDotPos(initX, initY)

  const follower = new Follower()
  follower.pos = { x: initX, y: initY }
  const effects = new Effects(fxCanvas)
  const sounds = new CatSounds('')
  let fxHasPixels = false
  let fxVisible = false
  fxCanvas.style.visibility = 'hidden'

  const fitFx = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    if (fxCanvas.width !== w) fxCanvas.width = w
    if (fxCanvas.height !== h) fxCanvas.height = h
  }
  fitFx()

  const mouse: CatMouseInput = {
    p: { x: initX, y: initY },
    left: false,
    right: false,
    other: false,
    leftClicks: 0,
    rightClicks: 0,
    otherClicks: 0,
    scroll: 0,
    busy: false,
    typed: false,
    volume: null
  }

  let hasUserInteracted = false
  let suspendedByTouch = false
  let rafId = 0
  let last = performance.now()
  let destroyed = false

  // ==========================================================================
  // PELACAK LOADING HALAMAN & FOTO (OTOMATIS MEMICU SPINNER DI DAHI KUCING)
  // ==========================================================================
  let pageLoading = document.readyState !== 'complete'
  let fontsLoading = Boolean(document.fonts && document.fonts.status === 'loading')
  const activeLoadingImages = new Set<HTMLImageElement>()
  const observedLazyImages = new WeakSet<HTMLImageElement>()

  const isImgPending = (img: HTMLImageElement): boolean =>
    img.isConnected && Boolean(img.getAttribute('src')) && !img.complete

  const isNearViewport = (el: Element): boolean => {
    const r = el.getBoundingClientRect()
    return r.bottom >= -150 && r.top <= window.innerHeight + 150 && r.right >= -150 && r.left <= window.innerWidth + 150
  }

  const onWindowLoad = () => {
    pageLoading = false
  }
  if (pageLoading) {
    window.addEventListener('load', onWindowLoad, { once: true })
  }

  if (fontsLoading && document.fonts) {
    document.fonts.ready.then(() => {
      fontsLoading = false
    })
  }

  const lazyImgObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const img = entry.target as HTMLImageElement
              if (entry.isIntersecting && isImgPending(img)) {
                activeLoadingImages.add(img)
              } else {
                activeLoadingImages.delete(img)
              }
            }
          },
          { rootMargin: '150px 0px' }
        )
      : null

  const trackImage = (img: HTMLImageElement) => {
    if (!isImgPending(img)) {
      activeLoadingImages.delete(img)
      return
    }
    if (img.loading === 'lazy') {
      if (lazyImgObserver && !observedLazyImages.has(img)) {
        observedLazyImages.add(img)
        lazyImgObserver.observe(img)
      }
      if (isNearViewport(img)) {
        activeLoadingImages.add(img)
      }
    } else {
      activeLoadingImages.add(img)
    }
  }

  const scanImagesIn = (root: ParentNode) => {
    if (root instanceof HTMLImageElement) {
      trackImage(root)
      return
    }
    root.querySelectorAll('img').forEach((img) => trackImage(img))
  }
  scanImagesIn(document)

  const onImageSettled = (e: Event) => {
    if (e.target instanceof HTMLImageElement) {
      activeLoadingImages.delete(e.target)
    }
  }
  document.addEventListener('load', onImageSettled, true)
  document.addEventListener('error', onImageSettled, true)

  const imgMutationObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes' && m.target instanceof HTMLImageElement) {
        trackImage(m.target)
        continue
      }
      for (const added of m.addedNodes) {
        if (added instanceof Element) {
          scanImagesIn(added)
        }
      }
    }
  })
  imgMutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src']
  })

  const refreshBusyFlag = () => {
    if (pageLoading && document.readyState === 'complete') {
      pageLoading = false
    }
    if (fontsLoading && document.fonts && document.fonts.status === 'loaded') {
      fontsLoading = false
    }
    if (activeLoadingImages.size > 0) {
      for (const img of activeLoadingImages) {
        if (!isImgPending(img)) {
          activeLoadingImages.delete(img)
        }
      }
    }
    mouse.busy = pageLoading || fontsLoading || activeLoadingImages.size > 0
  }

  let dotIdleSec = 0
  let dotHiddenByIdle = false
  let dotHiddenByAction = false
  let dotOpacityShown: boolean | null = null
  let idleWakeAnchorX = initX
  let idleWakeAnchorY = initY

  const syncDotOpacity = () => {
    const show = !dotHiddenByAction && !dotHiddenByIdle
    if (dotOpacityShown === show) return
    dotOpacityShown = show
    dotEl.style.opacity = show ? '1' : '0'
  }

  const notePointerActivity = (x: number, y: number, forceWake = false) => {
    const movedDist = Math.hypot(x - idleWakeAnchorX, y - idleWakeAnchorY)
    if (forceWake || movedDist > 2) {
      idleWakeAnchorX = x
      idleWakeAnchorY = y
      dotIdleSec = 0
      if (dotHiddenByIdle) {
        dotHiddenByIdle = false
        syncDotOpacity()
      }
    }
  }

  const isCursorLive = () => currentSettings.enabled && !suspendedByTouch

  const applyVisibility = () => {
    const live = isCursorLive()
    rawCatStyle.display = live ? 'block' : 'none'
    fxCanvas.style.display = live ? 'block' : 'none'
    dotEl.style.display = live && currentSettings.showDot ? 'block' : 'none'
    syncDotOpacity()
    document.documentElement.classList.toggle(ACTIVE_HTML_CLASS, live)
  }

  const syncCanvasDimensionsForScale = (scale: number) => {
    const cssW = 240 * scale
    const cssH = 220 * scale
    const backingW = Math.max(64, Math.round(cssW * 2))
    const backingH = Math.max(64, Math.round(cssH * 2))
    if (catCanvas.width !== backingW) catCanvas.width = backingW
    if (catCanvas.height !== backingH) catCanvas.height = backingH
    rawCatStyle.width = `${cssW.toFixed(2)}px`
    rawCatStyle.height = `${cssH.toFixed(2)}px`
    lastCatX = Number.NaN
    lastCatY = Number.NaN
  }

  const syncSettingsToEngine = () => {
    if (Array.isArray(CAT_STYLES) && CAT_STYLES.length > 0) {
      const found = CAT_STYLES.find((c) => c.id === currentSettings.styleId) ?? CAT_STYLES[0]
      if (found) STYLE = found
    }
    follower.size = currentSettings.size
    syncCanvasDimensionsForScale(currentSettings.size)
    follower.allowSleep = true
    follower.toy = currentSettings.toy
    sounds.volume = currentSettings.volume
    applyVisibility()
  }

  applySettingsToRuntime = syncSettingsToEngine
  syncSettingsToEngine()

  const markInteracted = () => {
    hasUserInteracted = true
  }

  const playCueSafely = (cue: string) => {
    if (!hasUserInteracted || currentSettings.volume <= 0.001) return
    const soundName = sounds.name(cue)
    if (!soundName) return
    const url = SOUND_URLS[soundName]
    if (!url) return
    if (!sounds.players[soundName]) {
      const audio = new Audio(url)
      audio.preload = 'auto'
      sounds.players[soundName] = audio
    }
    try {
      sounds.play(cue)
    } catch {
      // Abaikan jika browser memblokir pemutaran audio
    }
  }

  const onMouseMove = (e: MouseEvent) => {
    if (e.clientX === lastDotX && e.clientY === lastDotY) return
    mouse.p = { x: e.clientX, y: e.clientY }
    if (isCursorLive()) {
      setDotPos(e.clientX, e.clientY)
      notePointerActivity(e.clientX, e.clientY)
    }
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      if (!suspendedByTouch) {
        suspendedByTouch = true
        mouse.left = false
        mouse.right = false
        mouse.other = false
        applyVisibility()
      }
      return
    }
    markInteracted()
    if (suspendedByTouch) {
      suspendedByTouch = false
      setDotPos(e.clientX, e.clientY)
      notePointerActivity(e.clientX, e.clientY, true)
      applyVisibility()
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      if (suspendedByTouch) {
        suspendedByTouch = false
        applyVisibility()
      }
      mouse.p = { x: e.clientX, y: e.clientY }
      if (isCursorLive()) {
        setDotPos(e.clientX, e.clientY)
        notePointerActivity(e.clientX, e.clientY)
      }
    }
  }

  const onMouseDown = (e: MouseEvent) => {
    if (!isCursorLive()) return
    markInteracted()
    mouse.p = { x: e.clientX, y: e.clientY }
    setDotPos(e.clientX, e.clientY)
    notePointerActivity(e.clientX, e.clientY, true)
    if (e.button === 0) {
      mouse.left = true
      mouse.leftClicks++
    } else if (e.button === 2) {
      mouse.right = true
      mouse.rightClicks++
    } else if (e.button === 1) {
      mouse.other = true
      mouse.otherClicks++
      if (!isEditableTarget(e.target) && !(e.target instanceof Element && e.target.closest('a'))) {
        e.preventDefault()
      }
    }
  }

  const onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) mouse.left = false
    else if (e.button === 2) mouse.right = false
    else if (e.button === 1) mouse.other = false
  }

  const onContextMenu = (e: MouseEvent) => {
    if (!isCursorLive() || isEditableTarget(e.target)) return
    e.preventDefault()
  }

  const onWheel = (e: WheelEvent) => {
    if (!isCursorLive()) return
    mouse.scroll += e.deltaY / 40
  }

  // Setiap ketikan tombol keyboard apa saja (termasuk di kolom pencarian lagu) memicu meow
  const onKeyDown = (e: KeyboardEvent) => {
    if (!isCursorLive()) return
    markInteracted()
    mouse.typed = true
    if (e.repeat) return
    mouse.volume = 0.7
  }

  const onBlur = () => {
    mouse.left = false
    mouse.right = false
    mouse.other = false
  }

  const scheduleNextFrame = () => {
    if (destroyed || document.hidden) return
    rafId = window.requestAnimationFrame(frame)
  }

  const frame = (now: number) => {
    rafId = 0
    if (destroyed || document.hidden) return

    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
    last = now

    if (isCursorLive()) {
      refreshBusyFlag()

      // Lepas status roll setelah berhenti scroll > 0.32s tanpa mengubah cat.js
      if (follower.anim.act === 'roll' && follower.scrollIdle >= 0.32 && mouse.scroll === 0) {
        follower.anim.act = 'idle'
      }

      follower.step(dt, mouse)
      if (follower.cue) {
        playCueSafely(follower.cue)
      }

      const activeAct = follower.anim.act
      const tempHide = DOT_TEMP_HIDE_ACTS.has(activeAct)
      if (dotHiddenByAction !== tempHide) {
        dotHiddenByAction = tempHide
      }
      if (!tempHide) {
        dotIdleSec += dt
        if (
          !dotHiddenByIdle &&
          (dotIdleSec >= DOT_IDLE_HIDE_SEC || DOT_IDLE_HIDE_ACTS.has(activeAct))
        ) {
          dotHiddenByIdle = true
          idleWakeAnchorX = mouse.p.x
          idleWakeAnchorY = mouse.p.y
        }
      }
      syncDotOpacity()

      const hasPower = Boolean(STYLE.power && STYLE.power !== 'none')
      const needsFx =
        FX_ACTIVE_ACTS.has(activeAct) ||
        mouse.busy ||
        follower.anim.toyShow > 0.02 ||
        effects.bits.length > 0 ||
        (hasPower && (activeAct === 'run' || Boolean(follower.cue)))

      mouse.leftClicks = 0
      mouse.rightClicks = 0
      mouse.otherClicks = 0
      mouse.scroll = 0
      mouse.typed = false
      mouse.volume = null

      renderer.draw(follower)
      if (needsFx) {
        if (!fxVisible) {
          fxVisible = true
          fxCanvas.style.visibility = 'visible'
        }
        effects.draw(follower, dt)
        drawForeheadLoadingSpinner(effects.ctx, follower, renderer, mouse.busy)
        fxHasPixels = true
      } else if (fxHasPixels) {
        effects.ctx?.clearRect(0, 0, fxCanvas.width, fxCanvas.height)
        fxHasPixels = false
        if (fxVisible) {
          fxVisible = false
          fxCanvas.style.visibility = 'hidden'
        }
      }
    }

    scheduleNextFrame()
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
      onBlur()
    } else if (!destroyed && !rafId) {
      last = performance.now()
      scheduleNextFrame()
    }
  }

  window.addEventListener('resize', fitFx, { passive: true })
  window.addEventListener('mousemove', onMouseMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('mousedown', onMouseDown)
  window.addEventListener('mouseup', onMouseUp, { passive: true })
  window.addEventListener('contextmenu', onContextMenu)
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('blur', onBlur)
  document.addEventListener('visibilitychange', onVisibilityChange)

  last = performance.now()
  scheduleNextFrame()

  activeCleanup = () => {
    destroyed = true
    applySettingsToRuntime = null
    if (rafId) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
    window.removeEventListener('load', onWindowLoad)
    window.removeEventListener('resize', fitFx)
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('mousedown', onMouseDown)
    window.removeEventListener('mouseup', onMouseUp)
    window.removeEventListener('contextmenu', onContextMenu)
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('blur', onBlur)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    document.removeEventListener('load', onImageSettled, true)
    document.removeEventListener('error', onImageSettled, true)
    lazyImgObserver?.disconnect()
    imgMutationObserver.disconnect()
    activeLoadingImages.clear()

    for (const audio of Object.values(sounds.players)) {
      try {
        audio.pause()
      } catch {
        // Abaikan error saat menghentikan audio
      }
    }

    document.documentElement.classList.remove(ACTIVE_HTML_CLASS)
    catCanvas.remove()
    fxCanvas.remove()
    dotEl.remove()
  }
}

export const mountCatCursor = (): void => {
  if (typeof window === 'undefined') return
  desiredMounted = true

  if (!pointerMql) {
    pointerMql = window.matchMedia(FINE_POINTER_QUERY)
    onPointerMqlChange = (e: MediaQueryListEvent) => {
      if (!desiredMounted) return
      if (e.matches) {
        void startRuntime()
      } else {
        stopActiveRuntime()
      }
    }
    if (typeof pointerMql.addEventListener === 'function') {
      pointerMql.addEventListener('change', onPointerMqlChange)
    } else {
      const legacy = pointerMql as MediaQueryList & {
        addListener?: (listener: (e: MediaQueryListEvent) => void) => void
      }
      legacy.addListener?.(onPointerMqlChange)
    }
  }

  if (pointerMql.matches) {
    void startRuntime()
  }
}

export const unmountCatCursor = (): void => {
  desiredMounted = false
  stopActiveRuntime()
  if (pointerMql && onPointerMqlChange) {
    if (typeof pointerMql.removeEventListener === 'function') {
      pointerMql.removeEventListener('change', onPointerMqlChange)
    } else {
      const legacy = pointerMql as MediaQueryList & {
        removeListener?: (listener: (e: MediaQueryListEvent) => void) => void
      }
      legacy.removeListener?.(onPointerMqlChange)
    }
    pointerMql = null
    onPointerMqlChange = null
  }
  removeCursorStyleTag()
}
