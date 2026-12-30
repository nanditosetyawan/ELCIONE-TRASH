// ============================================================================
// SECTION: ENTRYPOINT APLIKASI VUE (PRELOADER CACHE + SPLIT MOBILE VS DESKTOP)
// ============================================================================
import { createApp, nextTick, type App as VueApp, type Component } from 'vue'
import { MOBILE_MEDIA_QUERY, isMobileViewportMatch } from './mobile/utils/mobileViewport'
import { preloadSiteAssets } from './preloader/cachePreloader'
import { createStartupLoadingScreen, type LoadingScreenHandle } from './preloader/loadingScreen'

type AppMode = 'mobile' | 'desktop'

const STYLE_NODE_SELECTOR = 'style, link[rel="stylesheet"]'
const ROOT_INLINE_VARS = [
  '--ref-w',
  '--ref-h',
  '--vw',
  '--vh',
  '--u',
  '--stage-w',
  '--stage-h',
  '--surface-light',
  '--surface-dark',
  '--lamp-fx',
  '--lamp-fy',
  '--lamp-fr',
  '--mob-vw',
  '--mob-svh',
  '--mob-lvh',
  '--mu',
  '--mu-y',
  '--paper-backprint-url'
]

let activeApp: VueApp | null = null
let activeMode: AppMode | null = null
let catCursorUnmount: (() => void) | null = null
let switchSeq = 0
let pendingTargetMobile: boolean | null = null
let isSwitching = false
let initialBootDone = false
let startupLoader: LoadingScreenHandle | null = null

const getHeadStyleNodes = (): Array<HTMLStyleElement | HTMLLinkElement> =>
  Array.from(document.head.querySelectorAll<HTMLStyleElement | HTMLLinkElement>(STYLE_NODE_SELECTOR))

const syncViewportMeta = (mode: AppMode) => {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'viewport'
    document.head.appendChild(meta)
  }
  meta.content =
    mode === 'mobile'
      ? 'width=device-width,initial-scale=1,viewport-fit=cover'
      : 'width=device-width,initial-scale=1'
}

const toggleModeStyles = (targetMode: AppMode) => {
  for (const node of getHeadStyleNodes()) {
    const nodeMode = node.getAttribute('data-elcione-mode')
    if (!nodeMode) continue
    node.disabled = nodeMode !== targetMode
  }
}

const resetRootInlineStyles = () => {
  document.body.removeAttribute('style')
  const docStyle = document.documentElement.style
  docStyle.overflow = ''
  docStyle.overscrollBehavior = ''
  for (const varName of ROOT_INLINE_VARS) {
    docStyle.removeProperty(varName)
  }
}

const killLeftoverScrollTriggers = async () => {
  try {
    const { ScrollTrigger } = await import('gsap/ScrollTrigger')
    ScrollTrigger.getAll().forEach((st) => st.kill())
  } catch {
    // Abaikan jika ScrollTrigger belum pernah dimuat pada mode awal
  }
}

const mountMode = async (targetMobile: boolean) => {
  const targetMode: AppMode = targetMobile ? 'mobile' : 'desktop'
  if (activeMode === targetMode && activeApp) return

  const seq = ++switchSeq
  const isInitialMount = activeApp === null && activeMode === null

  if (activeApp) {
    catCursorUnmount?.()
    activeApp.unmount()
    activeApp = null
  }
  activeMode = null

  if (!isInitialMount) {
    await killLeftoverScrollTriggers()
    if (seq !== switchSeq) return
    resetRootInlineStyles()
    window.scrollTo(0, 0)
  }

  syncViewportMeta(targetMode)
  toggleModeStyles(targetMode)

  const beforeStyles = new Set<Element>(getHeadStyleNodes())

  const loader = targetMobile
    ? () => import('./mobile/MobileApp.vue')
    : () => import('./App.vue')

  let preloadFastFromCache = false
  let mod: { default: unknown }

  if (!initialBootDone) {
    initialBootDone = true
    const [loadedMod, preloadResult] = await Promise.all([
      loader(),
      preloadSiteAssets({
        isMobile: targetMobile,
        onProgress: (p) => startupLoader?.update(p)
      })
    ])
    mod = loadedMod
    preloadFastFromCache = preloadResult.allFromCache
  } else {
    mod = await loader()
  }

  if (seq !== switchSeq) return

  const app = createApp(mod.default as Component)
  app.mount('#app')
  await nextTick()

  if (seq !== switchSeq) {
    app.unmount()
    return
  }

  activeApp = app
  activeMode = targetMode

  for (const node of getHeadStyleNodes()) {
    if (!beforeStyles.has(node) && !node.hasAttribute('data-elcione-preloader')) {
      node.setAttribute('data-elcione-mode', targetMode)
    }
  }
  toggleModeStyles(targetMode)

  if (startupLoader) {
    const activeLoader = startupLoader
    startupLoader = null
    // Biarkan 1 frame layout selesai, lepas tirai loading, lalu refresh ScrollTrigger agar lebar scrollbar akurat
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
    await activeLoader.finish({ fastFromCache: preloadFastFromCache })
    if (seq !== switchSeq) return
    try {
      const { ScrollTrigger } = await import('gsap/ScrollTrigger')
      ScrollTrigger.refresh()
    } catch {
      // Abaikan bila ScrollTrigger belum tersedia
    }
  }

  if (targetMode === 'desktop') {
    const catMod = await import('./cat-cursor')
    if (seq !== switchSeq) return
    catCursorUnmount = catMod.unmountCatCursor
    catMod.mountCatCursor()
  } else {
    catCursorUnmount?.()
  }
}

const drainModeSwitch = async () => {
  isSwitching = true
  try {
    while (pendingTargetMobile !== null) {
      const nextMobile = pendingTargetMobile
      pendingTargetMobile = null
      await mountMode(nextMobile)
    }
  } finally {
    isSwitching = false
  }
}

const requestModeSwitch = (targetMobile: boolean) => {
  pendingTargetMobile = targetMobile
  if (isSwitching) return
  void drainModeSwitch()
}

if (typeof window !== 'undefined') {
  startupLoader = createStartupLoadingScreen()

  const mql = window.matchMedia(MOBILE_MEDIA_QUERY)
  const onViewportModeChange = (e: MediaQueryListEvent) => {
    requestModeSwitch(e.matches)
  }

  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', onViewportModeChange)
  } else {
    const legacyMql = mql as MediaQueryList & {
      addListener?: (listener: (e: MediaQueryListEvent) => void) => void
    }
    legacyMql.addListener?.(onViewportModeChange)
  }

  requestModeSwitch(isMobileViewportMatch())
}
