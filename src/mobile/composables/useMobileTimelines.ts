// ============================================================================
// SECTION: IMPORT LIBRARY GSAP, PLUGIN, & DATA MODULAR MOBILE
// ============================================================================
import { reactive, ref, type Ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { storyLeadLetters, storyFinalS } from '../../stories/letters'
import { storyClusters, type PiguraBuiltData } from '../../stories/pigura'
import { storyCaptions } from '../../stories/captions'
import { bab4VideoList } from '../../videos/list'
import { videoTitleLetters } from '../../videos/letters'
import {
  memberTitleLetters,
  memberUnifiedThreadFullD,
  memberStreamFlowKeyframes,
  memberLeadGlyphs,
  memberDrawPathExtendedD,
  memberDrawOrigEndPct,
  memberDrawDiagEndPct,
  memberDrawLeftTopPct,
  memberDrawTrunkTopPct
} from '../../member/data'
import {
  createThankYouFireworks,
  type FireworksDebugState
} from '../../thankyou/fireworks'

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MorphSVGPlugin, MotionPathPlugin)
ScrollTrigger.config({ ignoreMobileResize: true })

// ============================================================================
// SECTION: TIPE & KONTRAK CONTROLLER TIMELINE MOBILE
// ============================================================================
export interface MobileViewportHandle {
  getVw: () => number
  getSvh: () => number
  getLvh: () => number
  getMu: () => number
  getMuY: () => number
  isLandscape: () => boolean
  remeasure: () => void
  cleanup: () => void
}

export interface MobileStoryClusterItem {
  clusterId: number
  cx: number
  cy: number
  piguras: PiguraBuiltData[]
}

export interface MobileIntroPhotoSpec {
  id: string
  src: string
  tilt: number
}

export interface MobileVideoState {
  isPlaying: boolean
  currentTime: number
  duration: number
  controlsVisible: boolean
  isScrubbing: boolean
}

export interface UseMobileTimelinesOptions {
  rootEl: Ref<HTMLElement | null>
  thankYouFireworksEl: Ref<HTMLCanvasElement | null>
  introStackPhotos: readonly MobileIntroPhotoSpec[]
  storyClusterList: readonly MobileStoryClusterItem[]
  videoStates: Record<string, MobileVideoState>
  fullscreenVideoId: Ref<string | null>
  getVideoEl: (id: string) => HTMLVideoElement | undefined
  clearVideoIdleTimer: (id: string) => void
}

export interface UseMobileTimelinesReturn {
  isStoryLampOn: Ref<boolean>
  flippedCardIds: Record<string, boolean>
  initTimelines: (viewport: MobileViewportHandle) => void
  onStableViewportChange: () => void
  cleanupTimelines: () => void
  pullStoryLamp: (event: MouseEvent) => void
  onBab3CardPointerDown: (id: string, event: PointerEvent) => void
  onBab3CardPointerUp: (id: string, event: PointerEvent) => void
  onBab3CardClick: (id: string, event: MouseEvent) => void
  onBab3CardPointerEnter: (id: string, event: PointerEvent) => void
  onBab3CardPointerLeave: (id: string, event: PointerEvent) => void
  scrollToTop: () => void
  scrollToPictures: () => void
  scrollToStories: () => void
  scrollToMember: () => void
}

// ============================================================================
// SECTION: COMPOSABLE TIMELINE SCROLLTRIGGER MOBILE (STICKY-ONLY, NO PIN)
// ============================================================================
export function useMobileTimelines(
  options: UseMobileTimelinesOptions
): UseMobileTimelinesReturn {
  const isStoryLampOn = ref(false)
  const flippedCardIds = reactive<Record<string, boolean>>({})

  let activeViewport: MobileViewportHandle | null = null
  let ctx: gsap.Context | null = null
  let storyLampCordTl: gsap.core.Timeline | null = null
  let requestStoryBlackoutToggle:
    | ((nextOn: boolean, clientX?: number, clientY?: number) => void)
    | null = null
  let cleanups: Array<() => void> = []

  // Handler flip kartu 3D Bab 3 (tap/keyboard toggle vs mouse hover aman di perangkat hybrid)
  const cardFlipControllers = new Map<
    string,
    {
      setTapFlipped: (next: boolean) => void
      setHoverPreview: (active: boolean) => void
    }
  >()
  const cardPointerStart = new Map<
    string,
    { pointerId: number; x: number; y: number; pointerType: string }
  >()
  const cardLastPointerToggleTs = new Map<string, number>()
  let flipAnchorScrollY: number | null = null

  const unflipAllBab3Cards = () => {
    for (const id of Object.keys(flippedCardIds)) {
      if (flippedCardIds[id]) {
        flippedCardIds[id] = false
        cardFlipControllers.get(id)?.setTapFlipped(false)
      }
    }
    flipAnchorScrollY = null
  }

  const getScrollBehavior = (): ScrollBehavior =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'

  const scrollToElementTop = (selector: string) => {
    const root = options.rootEl.value
    const target =
      (root?.querySelector(selector) as HTMLElement | null) ??
      (document.querySelector(selector) as HTMLElement | null)
    if (!target) return
    const top = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY))
    window.scrollTo({ top, behavior: getScrollBehavior() })
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: getScrollBehavior() })
  }

  const scrollToPictures = () => scrollToElementTop('#bab2')
  const scrollToStories = () => scrollToElementTop('#stories')
  const scrollToMember = () => scrollToElementTop('#bab5')

  const toggleBab3CardTap = (id: string) => {
    const next = !flippedCardIds[id]
    flippedCardIds[id] = next
    cardFlipControllers.get(id)?.setTapFlipped(next)
    if (next) {
      flipAnchorScrollY = window.scrollY
    } else if (!Object.values(flippedCardIds).some(Boolean)) {
      flipAnchorScrollY = null
    }
  }

  const onBab3CardPointerDown = (id: string, event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    cardPointerStart.set(id, {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      pointerType: event.pointerType
    })
  }

  const onBab3CardPointerUp = (id: string, event: PointerEvent) => {
    const start = cardPointerStart.get(id)
    if (!start || start.pointerId !== event.pointerId) return
    cardPointerStart.delete(id)
    const dist = Math.hypot(event.clientX - start.x, event.clientY - start.y)
    if (dist < 10) {
      cardLastPointerToggleTs.set(id, performance.now())
      toggleBab3CardTap(id)
    }
  }

  const onBab3CardClick = (id: string, event: MouseEvent) => {
    const lastTs = cardLastPointerToggleTs.get(id) ?? -Infinity
    // Hindari double-toggle jika baru saja dipicu pointerup, namun izinkan aktivasi keyboard/a11y
    if (event.detail !== 0 && performance.now() - lastTs < 450) return
    toggleBab3CardTap(id)
  }

  const onBab3CardPointerEnter = (id: string, event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || flippedCardIds[id]) return
    cardFlipControllers.get(id)?.setHoverPreview(true)
  }

  const onBab3CardPointerLeave = (id: string, event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || flippedCardIds[id]) return
    cardFlipControllers.get(id)?.setHoverPreview(false)
  }

  const pullStoryLamp = (event: MouseEvent) => {
    const btn = event.currentTarget as HTMLElement | null
    const cordGroup = btn?.querySelector('.story-lamp-cord-group') as SVGGElement | null
    const shadeGroup = btn?.querySelector('.story-lamp-shade-group') as SVGGElement | null
    const nextState = !isStoryLampOn.value
    const cx = event.clientX > 0 ? event.clientX : undefined
    const cy = event.clientY > 0 ? event.clientY : undefined

    if (!cordGroup || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (requestStoryBlackoutToggle) {
        requestStoryBlackoutToggle(nextState, cx, cy)
      } else {
        isStoryLampOn.value = nextState
      }
      return
    }

    storyLampCordTl?.kill()
    gsap.set(cordGroup, { y: 0 })
    if (shadeGroup) gsap.set(shadeGroup, { rotation: 0, transformOrigin: '90px 88px' })

    const tl = gsap.timeline({
      onComplete: () => {
        if (storyLampCordTl === tl) storyLampCordTl = null
      }
    })
    storyLampCordTl = tl

    tl.to(cordGroup, { y: 17, duration: 0.11, ease: 'power2.in' }, 0)
    if (shadeGroup) {
      tl.to(shadeGroup, { rotation: 2.2, duration: 0.11, ease: 'power2.in' }, 0)
    }
    tl.call(
      () => {
        if (requestStoryBlackoutToggle) {
          requestStoryBlackoutToggle(nextState, cx, cy)
        } else {
          isStoryLampOn.value = nextState
        }
      },
      undefined,
      0.1
    )
    tl.to(cordGroup, { y: 0, duration: 0.28, ease: 'back.out(2.2)' }, 0.11)
    if (shadeGroup) {
      tl.to(shadeGroup, { rotation: 0, duration: 0.3, ease: 'elastic.out(1, 0.55)' }, 0.11)
    }
  }

  const cleanupTimelines = () => {
    storyLampCordTl?.kill()
    storyLampCordTl = null
    requestStoryBlackoutToggle = null
    cardFlipControllers.clear()
    cardPointerStart.clear()
    cardLastPointerToggleTs.clear()
    cleanups.splice(0).forEach((fn) => fn())
    ctx?.revert()
    ctx = null
    activeViewport = null
  }

  const initTimelines = (viewport: MobileViewportHandle) => {
    cleanupTimelines()
    activeViewport = viewport

    const root = options.rootEl.value
    if (!root) return

    const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)
    const qAll = <T extends Element>(sel: string) => Array.from(root.querySelectorAll<T>(sel))

    const getVw = () => activeViewport?.getVw() ?? (document.documentElement.clientWidth || window.innerWidth)
    const getSvh = () => activeViewport?.getSvh() ?? window.innerHeight
    const getLvh = () => activeViewport?.getLvh() ?? window.innerHeight
    const getMu = () => activeViewport?.getMu() ?? 1

    const bodyStyles = window.getComputedStyle(document.body)
    const cardShadeSample = q<HTMLElement>('.card-shade')
    const lightSectionBg = bodyStyles.backgroundColor || '#f7f2e9'
    const darkSectionBg = cardShadeSample ? window.getComputedStyle(cardShadeSample).backgroundColor : '#17140f'
    root.style.setProperty('--surface-light', lightSectionBg)
    root.style.setProperty('--surface-dark', darkSectionBg)
    document.documentElement.style.setProperty('--surface-light', lightSectionBg)
    document.documentElement.style.setProperty('--surface-dark', darkSectionBg)

    const darkBgTargets = [document.body, root, q<HTMLElement>('#smooth-wrapper')].filter(
      (el): el is HTMLElement => el !== null
    )
    const bab2BgTargets = [document.body, root, q<HTMLElement>('#smooth-wrapper'), q<HTMLElement>('#bab2')].filter(
      (el): el is HTMLElement => el !== null
    )

    let syncBab3Layout: () => void = () => {}
    let syncStoriesLayout: () => void = () => {}
    let syncKincirPlayback: () => void = () => {}
    let syncRunwayHeights: () => void = () => {}

    const handleRefreshInit = () => {
      activeViewport?.remeasure()
      syncRunwayHeights()
      syncBab3Layout()
      syncStoriesLayout()
    }
    ScrollTrigger.addEventListener('refreshInit', handleRefreshInit)
    cleanups.push(() => ScrollTrigger.removeEventListener('refreshInit', handleRefreshInit))

    ctx = gsap.context(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      // Sinkronkan tinggi runway section sticky (#stories, #bab4, #bab5) sebelum timeline dibuat
      const storiesRunwayEl = q<HTMLElement>('#stories')
      const bab4RunwayEl = q<HTMLElement>('#bab4')
      const bab5RunwayEl = q<HTMLElement>('#bab5')
      syncRunwayHeights = () => {
        const svh = getSvh()
        if (storiesRunwayEl) {
          storiesRunwayEl.style.height = `calc(${Math.round(5.8 * svh)}px + var(--mob-lvh, 100lvh))`
        }
        if (bab4RunwayEl) {
          bab4RunwayEl.style.height = `calc(${Math.round(Math.max(3.6, bab4VideoList.length * 1.0) * svh)}px + var(--mob-lvh, 100lvh))`
        }
        if (bab5RunwayEl) {
          bab5RunwayEl.style.height = `calc(${Math.round(2.65 * svh)}px + var(--mob-lvh, 100lvh))`
        }
      }
      syncRunwayHeights()

      // ======================================================================
      // SECTION 1: HERO (#hero sticky di dalam .mob-hero-intro-wrap)
      // ======================================================================
      gsap.set('#hero .hero-copy', { transformOrigin: '50% 0%', force3D: true })
      gsap.to('#hero .hero-copy', {
        opacity: 0,
        scale: 0.62,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: '#intro',
          start: 'top bottom',
          end: 'top top',
          scrub: true
        }
      })
      gsap.to('#hero .scroll', {
        opacity: 0,
        y: () => -48 * getMu(),
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: '#intro',
          start: 'top bottom',
          end: 'top 55%',
          scrub: true,
          invalidateOnRefresh: true
        }
      })
      ScrollTrigger.create({
        trigger: '#hero',
        start: 'top bottom',
        endTrigger: '#intro',
        end: 'top top',
        toggleClass: { targets: '#hero', className: 'is-in-view' }
      })

      // ======================================================================
      // SECTION 2: INTRO ("Hey everyone.") — TANPA BLUR & EXIT HANYA DI TEPI ATAS
      // ======================================================================
      gsap.set('.intro-hi-ch', { opacity: 0 })
      gsap.set('.intro-desc-ch', { opacity: 0 })

      const introInTl = gsap.timeline({
        scrollTrigger: {
          trigger: '#intro',
          start: 'top 80%',
          end: 'top 22%',
          scrub: true,
          invalidateOnRefresh: true
        }
      })

      introInTl
        .to('.intro-hi-ch', { opacity: 1, stagger: 0.036, duration: 0.04, ease: 'none' }, 0)
        .to('.intro-desc-ch', { opacity: 1, stagger: 0.004, duration: 0.03, ease: 'none' }, 0.24)

      options.introStackPhotos.forEach((p, idx) => {
        introInTl.fromTo(
          '#' + p.id,
          {
            opacity: 0,
            x: () => (reduceMotion ? 0 : (idx % 2 === 0 ? -28 : 28) * getMu()),
            y: () => (reduceMotion ? 0 : (18 + idx * 7) * getMu()),
            scale: reduceMotion ? 1 : 0.88,
            rotate: p.tilt + (idx % 2 === 0 ? -4 : 4),
            force3D: true
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            rotate: p.tilt,
            duration: 0.44,
            ease: 'power2.out',
            force3D: true
          },
          0.16 + idx * 0.13
        )
      })

      gsap.to('.intro-hi-exit', {
        x: () => (reduceMotion ? 0 : -110 * getMu()),
        y: () => (reduceMotion ? 0 : -65 * getMu()),
        opacity: 0,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: '.intro-hi-exit',
          start: 'top 12%',
          end: 'bottom top',
          scrub: true,
          invalidateOnRefresh: true
        }
      })

      gsap.to('.intro-desc-exit', {
        x: () => (reduceMotion ? 0 : -80 * getMu()),
        y: () => (reduceMotion ? 0 : -85 * getMu()),
        scale: reduceMotion ? 1 : 0.94,
        opacity: 0,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: '.intro-desc-exit',
          start: 'top 12%',
          end: 'bottom top',
          scrub: true,
          invalidateOnRefresh: true
        }
      })

      const introPhotoExits: Array<{ sel: string; x: number; y: number; rot: number }> = [
        { sel: '#ip1 .intro-stack-roll', x: -24, y: -135, rot: -14 },
        { sel: '#ip2 .intro-stack-roll', x: 110, y: -105, rot: 16 },
        { sel: '#ip3 .intro-stack-roll', x: 95, y: -88, rot: -12 },
        { sel: '#ip4 .intro-stack-roll', x: 125, y: -70, rot: 18 }
      ]
      introPhotoExits.forEach(({ sel, x, y, rot }) => {
        gsap.to(sel, {
          x: () => (reduceMotion ? 0 : x * getMu()),
          y: () => (reduceMotion ? 0 : y * getMu()),
          rotation: reduceMotion ? 0 : rot,
          opacity: 0,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: '#bab2',
            start: 'top 72%',
            end: 'top 30%',
            scrub: true,
            invalidateOnRefresh: true
          }
        })
      })

      // ======================================================================
      // SECTION 3: BAB 2 (SEE ALL + 7 FOTO KOLASE + AMBIENCE) — STICKY RUNWAY
      // ======================================================================
      ScrollTrigger.create({
        trigger: '#bab2',
        start: 'top bottom',
        end: 'bottom top',
        toggleClass: { targets: '#bab2', className: 'is-in-view' }
      })

      gsap.set('.title2-wrap', { xPercent: -50, yPercent: -50 })
      gsap.fromTo(
        '.title2-wrap',
        { opacity: 0, scale: 0.84, y: () => 28 * getMu(), force3D: true },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          ease: 'power2.out',
          force3D: true,
          scrollTrigger: {
            trigger: '#bab2',
            start: 'top 75%',
            end: 'top 15%',
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      )

      const bab2Order = [1, 2, 3, 4, 5, 6, 8]
      const bab2Tilts: Record<number, number> = { 1: 0, 2: -1, 3: 1, 4: 0, 5: 0, 6: 0, 8: 0 }
      const bab2EnterFrom: Record<number, gsap.TweenVars> = {
        1: { opacity: 0, y: () => -46 * getMu(), scale: 0.76, force3D: true },
        2: { opacity: 0, x: () => -82 * getMu(), y: () => 22 * getMu(), rotate: -6, scale: 0.86, force3D: true },
        3: { opacity: 0, x: () => 82 * getMu(), y: () => 22 * getMu(), rotate: 6, scale: 0.86, force3D: true },
        4: { opacity: 0, y: () => 78 * getMu(), scale: 0.82, force3D: true },
        5: { opacity: 0, x: () => 62 * getMu(), y: () => 36 * getMu(), scale: 0.68, rotate: 5, force3D: true },
        6: { opacity: 0, x: () => -68 * getMu(), y: () => 64 * getMu(), scale: 0.78, rotate: -4, force3D: true },
        8: { opacity: 0, scale: 0.68, y: () => 28 * getMu(), force3D: true }
      }

      const tl2 = gsap.timeline({
        scrollTrigger: {
          trigger: '#bab2',
          start: 'top top',
          end: () => '+=' + Math.round(2.5 * getSvh()),
          scrub: true,
          invalidateOnRefresh: true
        }
      })

      tl2.to({}, { duration: 0.35 })
      tl2.to('#title2', {
        opacity: 0,
        scale: 0.65,
        duration: 0.9,
        ease: 'power3.in',
        immediateRender: false,
        force3D: true
      })
      tl2.to({}, { duration: 0.25 })

      gsap.set('.bab2 .stamp .ch', { opacity: 0 })
      bab2Order.forEach((n, idx) => {
        tl2.fromTo(
          '#p' + n,
          bab2EnterFrom[n],
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            rotate: bab2Tilts[n],
            duration: 0.9,
            ease: 'power3.out',
            force3D: true
          }
        )
        if (idx === bab2Order.length - 1) {
          tl2.to(
            '.bab2 .stamp',
            {
              opacity: 1,
              duration: 0.1,
              onStart: () => {
                gsap.fromTo(
                  '.bab2 .stamp .ch',
                  { opacity: 0 },
                  { opacity: 1, stagger: 0.03, duration: 0.02, ease: 'none', overwrite: true }
                )
              },
              onReverseComplete: () => {
                gsap.set('.bab2 .stamp .ch', { opacity: 0 })
              }
            },
            '<'
          )
          tl2.fromTo(
            '.speaker-icon',
            {
              opacity: 0,
              x: () => -10 * getMu(),
              y: () => Math.min(18 * getMu(), 12),
              scale: 0.9,
              force3D: true
            },
            {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.65,
              ease: 'power2.out',
              force3D: true
            },
            '<+=0.14'
          )
        }
        tl2.to({}, { duration: 0.35 })
      })
      tl2.to({}, { duration: 0.65 })

      const bab2ExitRolls: Array<{ sel: string; x: number; y: number; rot: number }> = [
        { sel: '#p1 .ph-roll', x: -95, y: -135, rot: -26 },
        { sel: '#p2 .ph-roll', x: -165, y: -120, rot: -36 },
        { sel: '#p3 .ph-roll', x: 165, y: -125, rot: 36 },
        { sel: '#p5 .ph-roll', x: 180, y: -88, rot: 40 },
        { sel: '#p8 .ph-roll', x: 84, y: -96, rot: 22 },
        { sel: '#p6 .ph-roll', x: -155, y: -60, rot: -30 },
        { sel: '#p4 .ph-roll', x: 145, y: -52, rot: 28 },
        { sel: '.speaker-roll', x: -110, y: -38, rot: -32 },
        { sel: '.stamp-roll', x: 110, y: -38, rot: 20 }
      ]
      bab2ExitRolls.forEach(({ sel, x, y, rot }) => {
        gsap.to(sel, {
          x: () => (reduceMotion ? 0 : x * getMu()),
          y: () => (reduceMotion ? 0 : y * getMu()),
          rotation: reduceMotion ? 0 : rot,
          opacity: 0,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: '#bab3',
            start: 'top 98%',
            end: 'top 42%',
            scrub: true,
            invalidateOnRefresh: true
          }
        })
      })

      gsap.fromTo(
        bab2BgTargets,
        { backgroundColor: '#f7f2e9' },
        {
          backgroundColor: '#17140f',
          ease: 'none',
          scrollTrigger: {
            trigger: '#bab3',
            start: 'top 80%',
            end: 'top 20%',
            scrub: true
          }
        }
      )
      gsap.to(bab2BgTargets, {
        backgroundColor: '#f7f2e9',
        ease: 'none',
        immediateRender: false,
        scrollTrigger: {
          trigger: '#stories',
          start: 'top 80%',
          end: 'top 20%',
          scrub: true
        }
      })

      // ======================================================================
      // SECTION 4: BAB 3 (GALERI HORIZONTAL 3D + TAP-TO-FLIP KARTU)
      // ======================================================================
      const bab3El = q<HTMLElement>('#bab3')
      const trackEl = q<HTMLElement>('#track')
      if (bab3El && trackEl) {
        const bab3Cards = qAll<HTMLElement>('#bab3 .card')
        const card3dList = bab3Cards
          .map((card) => ({ card, el: card.querySelector('.card-3d') as HTMLElement | null }))
          .filter((item): item is { card: HTMLElement; el: HTMLElement } => item.el !== null)

        card3dList.forEach(({ el }) =>
          gsap.set(el, { transformOrigin: 'center center', transformPerspective: 1200, force3D: true })
        )

        let cardMidOffsets: number[] = []
        let bab3ScrollDist = 0
        let bab3HalfVw = getVw() * 0.5
        let bab3Span = Math.max(1, getVw() * 0.65)

        let bab3RunwayTravel = Math.round(getSvh() * 1.4)
        syncBab3Layout = () => {
          const vw = getVw()
          const svh = getSvh()
          bab3HalfVw = vw * 0.5
          bab3Span = Math.max(1, vw * 0.65)
          bab3ScrollDist = Math.max(0, trackEl.scrollWidth - vw)
          bab3RunwayTravel = Math.round(Math.max(svh * 1.4, bab3ScrollDist))
          bab3El.style.height = `calc(${bab3RunwayTravel}px + var(--mob-lvh, 100lvh))`

          const trackLeft = trackEl.offsetLeft
          cardMidOffsets = bab3Cards.map((card) => {
            const leftInTrack = card.offsetParent === trackEl ? card.offsetLeft : card.offsetLeft - trackLeft
            return leftInTrack + card.offsetWidth * 0.5
          })
        }
        syncBab3Layout()

        // Hitung rotasi 3D secara aljabar dari progress timeline (0 getBoundingClientRect saat scroll)
        const updateCards3D = (progress: number) => {
          const curTrackX = -bab3ScrollDist * progress
          for (let i = 0; i < card3dList.length; i++) {
            const center = (cardMidOffsets[i] ?? 0) + curTrackX
            const t = gsap.utils.clamp(-1, 1, (center - bab3HalfVw) / bab3Span)
            gsap.set(card3dList[i].el, {
              rotateY: 5 * t,
              scale: 1 - 0.025 * Math.abs(t),
              transformPerspective: 1200,
              force3D: true
            })
          }
        }

        gsap.to(trackEl, {
          x: () => -bab3ScrollDist,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: '#bab3',
            start: 'top top',
            end: () => '+=' + bab3RunwayTravel,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => updateCards3D(self.progress),
            onEnter: (self) => updateCards3D(self.progress),
            onEnterBack: (self) => updateCards3D(self.progress),
            onLeave: unflipAllBab3Cards,
            onLeaveBack: unflipAllBab3Cards,
            onRefresh: (self) => updateCards3D(self.progress)
          }
        })

        const onBab3ScrollUnflip = () => {
          if (flipAnchorScrollY !== null && Math.abs(window.scrollY - flipAnchorScrollY) > 12) {
            unflipAllBab3Cards()
          }
        }
        window.addEventListener('scroll', onBab3ScrollUnflip, { passive: true })
        cleanups.push(() => {
          window.removeEventListener('scroll', onBab3ScrollUnflip)
          flipAnchorScrollY = null
        })

        gsap.fromTo(
          '#bab3 .card-enter',
          { y: () => 56 * getMu(), scale: 0.94, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            stagger: 0.06,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: '#bab3',
              start: 'top 72%',
              end: 'top 20%',
              scrub: true,
              invalidateOnRefresh: true
            }
          }
        )

        const flipVariants: Array<{ dirY: number; midX: number; midZ: number }> = [
          { dirY: 1, midX: 9, midZ: 3 },
          { dirY: -1, midX: -10, midZ: -3 },
          { dirY: 1, midX: -11, midZ: -4 },
          { dirY: -1, midX: 10, midZ: 3 },
          { dirY: 1, midX: 8, midZ: -3 },
          { dirY: -1, midX: -9, midZ: 4 }
        ]

        bab3Cards.forEach((card, idx) => {
          const cardId = card.dataset.cardId
          const flipEl = card.querySelector('.card-flip') as HTMLElement | null
          const backEl = card.querySelector('.card-back') as HTMLElement | null
          const imgEl = card.querySelector('.card-front img') as HTMLImageElement | null
          const shadeEl = card.querySelector('.card-shade') as HTMLElement | null
          if (!cardId || !flipEl || !backEl || !imgEl || !shadeEl) return

          gsap.set(flipEl, {
            transformOrigin: 'center center',
            transformPerspective: 1200,
            transformStyle: 'preserve-3d',
            force3D: true
          })
          gsap.set(shadeEl, { opacity: 0, force3D: true })
          gsap.set(imgEl, { scale: 1, transformOrigin: 'center center', force3D: true })
          if (reduceMotion) gsap.set(backEl, { opacity: 0 })

          const variant = flipVariants[idx % flipVariants.length]
          const flipTl = gsap.timeline({ paused: true })

          if (reduceMotion) {
            flipTl
              .to(shadeEl, { opacity: 0.25, duration: 0.14, ease: 'power2.out' })
              .to(backEl, { opacity: 1, duration: 0.2, ease: 'power2.out' }, '+=0.02')
          } else {
            flipTl
              .to(shadeEl, { opacity: 0.3, duration: 0.11, ease: 'power2.out' }, 0)
              .to(imgEl, { scale: 1.05, duration: 0.12, ease: 'power2.out' }, 0)
              .to(flipEl, { scale: 1.03, duration: 0.12, ease: 'power2.out' }, 0)
              .to(
                flipEl,
                {
                  rotationY: 90 * variant.dirY,
                  rotationX: variant.midX,
                  rotationZ: variant.midZ,
                  scale: 1.035,
                  duration: 0.14,
                  ease: 'power2.in'
                },
                0.11
              )
              .to(
                flipEl,
                {
                  rotationY: 180 * variant.dirY,
                  rotationX: 0,
                  rotationZ: 0,
                  scale: 1,
                  duration: 0.16,
                  ease: 'power2.out'
                },
                0.25
              )
              .to(imgEl, { scale: 1, duration: 0.14, ease: 'power2.out' }, 0.25)
              .to(shadeEl, { opacity: 0, duration: 0.13, ease: 'power2.out' }, 0.25)
          }

          cardFlipControllers.set(cardId, {
            setTapFlipped: (next) => {
              if (next) flipTl.timeScale(1).play()
              else flipTl.timeScale(1.25).reverse()
            },
            setHoverPreview: (active) => {
              if (active) flipTl.timeScale(1).play()
              else flipTl.timeScale(1.35).reverse()
            }
          })

          cleanups.push(() => flipTl.kill())
        })

        const cardExitOffsets: Record<number, number> = {
          0: -165,
          1: -190,
          2: -175,
          3: -155,
          4: -175,
          5: -168
        }
        bab3Cards.forEach((card, idx) => {
          const exitEl = card.querySelector('.card-exit') as HTMLElement | null
          if (!exitEl) return
          gsap.fromTo(
            exitEl,
            { y: 0, opacity: 1 },
            {
              y: () => (reduceMotion ? 0 : (cardExitOffsets[idx] ?? -170) * getMu()),
              opacity: 0,
              ease: 'none',
              force3D: true,
              immediateRender: false,
              scrollTrigger: {
                trigger: '#stories',
                start: 'top 95%',
                end: 'top 42%',
                scrub: true,
                invalidateOnRefresh: true
              }
            }
          )
        })

        const bab3Stamp = q<HTMLElement>('#bab3 .stamp')
        if (bab3Stamp) {
          gsap.set('#bab3 .stamp .ch', { opacity: 0 })
          ScrollTrigger.create({
            trigger: '#bab3',
            start: 'top 12%',
            onEnter: () => {
              gsap.fromTo(
                '#bab3 .stamp .ch',
                { opacity: 0 },
                { opacity: 1, stagger: 0.03, duration: 0.02, ease: 'none', overwrite: true }
              )
            },
            onLeaveBack: () => {
              gsap.set('#bab3 .stamp .ch', { opacity: 0 })
            }
          })
          gsap.fromTo(
            bab3Stamp,
            { y: 0, opacity: 1 },
            {
              y: () => (reduceMotion ? 0 : -190 * getMu()),
              opacity: 0,
              ease: 'none',
              force3D: true,
              immediateRender: false,
              scrollTrigger: {
                trigger: '#stories',
                start: 'top 95%',
                end: 'top 42%',
                scrub: true,
                invalidateOnRefresh: true
              }
            }
          )
        }

        updateCards3D(0)
      }

      // ======================================================================
      // SECTION 5: OUR STORIES (PESAWAT + 23 PIGURA + KINCIR + LAMPU TOUCH)
      // ======================================================================
      const storiesEl = q<HTMLElement>('#stories')
      const storyTrackEl = q<SVGPathElement>('#storiesTrack')
      const storyTrackDashedEl = q<SVGPathElement>('#storiesTrackDashed')
      const storyTrailMaskEl = q<SVGPathElement>('#storiesTrailMaskPath')
      const storyPlaneEl = q<SVGPathElement>('#storiesPlane')
      const storyBridgeEl = q<SVGPathElement>('#storyMorphBridge')
      const storiesSWrapEl = q<SVGGElement>('#storiesSWrap')
      const sMaskPreRectEl = q<SVGRectElement>('#sMaskPreRect')
      const sBridgeMaskPathEl = q<SVGPathElement>('#sBridgeMaskPath')
      const storyIntroWrapEl = q<SVGGElement>('#storiesTitleGroup .story-intro-wrap')
      const storyExitWrapEl = q<SVGGElement>('#storiesTitleGroup .story-exit-wrap')
      const storyIntroStrokeEls = qAll<SVGGeometryElement>('#storiesTitleGroup .story-intro-stroke')
      const storyIntroFillEls = qAll<SVGGeometryElement>('#storiesTitleGroup .story-intro-fill')
      const storyExitFillEls = qAll<SVGGeometryElement>('#storiesTitleGroup .story-exit-fill')
      const storyExitLetterGroups = qAll<SVGGElement>('#storiesTitleGroup .story-exit-letter')
      const storyExitLetterEls = storyExitLetterGroups.map(
        (g) => Array.from(g.querySelectorAll('.story-exit-branch')) as SVGPathElement[]
      )
      const sEraseTopEl = q<SVGPathElement>('#sEraseTop')
      const sEraseMidEl = q<SVGPathElement>('#sEraseMid')
      const sEraseBotEl = q<SVGPathElement>('#sEraseBot')

      if (storiesEl && storyTrackEl && storyPlaneEl) {
        const centerSeedData = 'M 0,0 L 0.1,0 L 0,0 L 0,0 L 0,0 L 0,0 Z'
        const planePathData = 'M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z'
        const extendedHeadCurve =
          'M 918,272 C 880,308 825,342 759,372 C 715.95,391.25 668.3675,408.6625 618.0104,423.723'

        const sUncurlPair = MorphSVGPlugin.normalizeStrings(storyFinalS.morphOpen, extendedHeadCurve, {
          shapeIndex: 0
        })
        const planeEmergePair = MorphSVGPlugin.normalizeStrings(centerSeedData, planePathData, {
          shapeIndex: 0
        })

        const checkpoints = storyClusters.map((c) => ({ x: c.cx, y: c.cy }))
        const totalLen = storyTrackEl.getTotalLength()
        const sampleCount = 700
        const samples: Array<{ p: number; x: number; y: number }> = []
        for (let i = 0; i <= sampleCount; i++) {
          const p = i / sampleCount
          const pt = storyTrackEl.getPointAtLength(p * totalLen)
          samples.push({ p, x: pt.x, y: pt.y })
        }

        const checkpointProgress = checkpoints.map((cp, idx) => {
          const minP = idx === 0 ? 0.04 : 0
          let bestP = (idx + 1) / checkpoints.length
          let bestDist = Infinity
          samples.forEach((s) => {
            if (s.p < minP) return
            const d = (s.x - cp.x) ** 2 + (s.y - cp.y) ** 2
            if (d < bestDist) {
              bestDist = d
              bestP = s.p
            }
          })
          return bestP
        })

        const overlapTarget = { x: 618.0104, y: 423.723 }
        let pOv = 0.03024
        let bestOvDist = Infinity
        samples.forEach((s) => {
          if (s.p > checkpointProgress[0]) return
          const d = (s.x - overlapTarget.x) ** 2 + (s.y - overlapTarget.y) ** 2
          if (d < bestOvDist) {
            bestOvDist = d
            pOv = s.p
          }
        })
        const ovStep = 1 / sampleCount
        const ovLo = Math.max(0, pOv - ovStep)
        const ovHi = Math.min(checkpointProgress[0], pOv + ovStep)
        for (let i = 0; i <= 100; i++) {
          const p = ovLo + ((ovHi - ovLo) * i) / 100
          const pt = storyTrackEl.getPointAtLength(p * totalLen)
          const d = (pt.x - overlapTarget.x) ** 2 + (pt.y - overlapTarget.y) ** 2
          if (d < bestOvDist) {
            bestOvDist = d
            pOv = p
          }
        }

        const measurePathLength = (el: SVGGeometryElement | null, fallback: number): number => {
          if (!el) return fallback
          try {
            const len = el.getTotalLength()
            return Number.isFinite(len) && len > 1 ? len : fallback
          } catch {
            return fallback
          }
        }
        const bridgeTotalLen = measurePathLength(sBridgeMaskPathEl, 188.648 + pOv * totalLen)
        const bridgeHeadP = Math.max(0, Math.min(1, (bridgeTotalLen - pOv * totalLen) / bridgeTotalLen))
        const trailMaskEl = q<SVGMaskElement>('#trailDashMask')
        const trailMaskLen = measurePathLength(storyTrailMaskEl, totalLen)

        const pathRangeCache = new WeakMap<Element, string>()
        const setPathRange = (el: SVGGeometryElement | null, total: number, startP: number, endP: number) => {
          if (!el || total <= 0) return
          const clampedStart = Math.max(0, Math.min(1, startP))
          const clampedEnd = Math.max(clampedStart, Math.min(1, endP))
          const startLen = clampedStart * total
          const segLen = Math.max(0, (clampedEnd - clampedStart) * total)
          const gap = total + 20
          const segStr = segLen.toFixed(2)
          const offVal = segLen > 0 ? -startLen : -startLen + 0.001
          const offStr = offVal.toFixed(2)
          const key = `${segStr}|${offStr}`
          if (pathRangeCache.get(el) === key) return
          pathRangeCache.set(el, key)
          el.style.strokeDasharray = `${segStr}px,${gap.toFixed(2)}px`
          el.style.strokeDashoffset = `${offStr}px`
        }

        const visOpacityCache = new WeakMap<Element, boolean>()
        const setElVisOpacity = (el: Element | null, shown: boolean) => {
          if (!el || visOpacityCache.get(el) === shown) return
          visOpacityCache.set(el, shown)
          const style = (el as HTMLElement | SVGElement).style
          style.opacity = shown ? '1' : '0'
          style.visibility = shown ? 'visible' : 'hidden'
        }

        const visibilityCache = new WeakMap<Element, boolean>()
        const setElVisibility = (el: Element | null, visible: boolean) => {
          if (!el || visibilityCache.get(el) === visible) return
          visibilityCache.set(el, visible)
          ;(el as HTMLElement | SVGElement).style.visibility = visible ? 'visible' : 'hidden'
        }

        let lastMaskBboxKey = ''
        const updateTrailMaskBounds = (startP: number, endP: number) => {
          if (!trailMaskEl) return
          const clampedStart = Math.max(0, Math.min(1, startP))
          const clampedEnd = Math.max(clampedStart, Math.min(1, endP))
          const i0 = Math.max(0, Math.floor(clampedStart * sampleCount) - 1)
          const i1 = Math.min(sampleCount, Math.ceil(clampedEnd * sampleCount) + 1)
          let minX = Infinity
          let minY = Infinity
          let maxX = -Infinity
          let maxY = -Infinity
          for (let i = i0; i <= i1; i++) {
            const s = samples[i]
            if (s.x < minX) minX = s.x
            if (s.y < minY) minY = s.y
            if (s.x > maxX) maxX = s.x
            if (s.y > maxY) maxY = s.y
          }
          if (minX === Infinity) return
          const qx = Math.floor((minX - 40) / 64) * 64
          const qy = Math.floor((minY - 40) / 64) * 64
          const qx2 = Math.ceil((maxX + 40) / 64) * 64
          const qy2 = Math.ceil((maxY + 40) / 64) * 64
          const qw = Math.max(64, qx2 - qx)
          const qh = Math.max(64, qy2 - qy)
          const key = `${qx}|${qy}|${qw}|${qh}`
          if (key === lastMaskBboxKey) return
          lastMaskBboxKey = key
          trailMaskEl.setAttribute('x', String(qx))
          trailMaskEl.setAttribute('y', String(qy))
          trailMaskEl.setAttribute('width', String(qw))
          trailMaskEl.setAttribute('height', String(qh))
        }

        if (sMaskPreRectEl) gsap.set(sMaskPreRectEl, { opacity: 1 })
        setPathRange(sBridgeMaskPathEl, bridgeTotalLen, 0, 1)
        setElVisOpacity(storiesSWrapEl, true)
        if (storyIntroWrapEl) gsap.set(storyIntroWrapEl, { opacity: 1 })
        if (storyExitWrapEl) gsap.set(storyExitWrapEl, { opacity: 0 })
        gsap.set(storyIntroStrokeEls, { drawSVG: '0% 0%', opacity: 0 })
        gsap.set(storyIntroFillEls, { opacity: 0 })
        gsap.set(storyExitFillEls, { opacity: 1 })
        storyExitLetterEls.forEach((branches) => {
          gsap.set(branches, { drawSVG: '0% 100%', opacity: 1 })
        })
        if (sEraseTopEl) gsap.set(sEraseTopEl, { drawSVG: '0% 100%', opacity: 1 })
        if (sEraseMidEl) gsap.set(sEraseMidEl, { drawSVG: '0% 100%', opacity: 1 })
        if (sEraseBotEl) gsap.set(sEraseBotEl, { drawSVG: '0% 100%', opacity: 1 })
        if (storyBridgeEl) gsap.set(storyBridgeEl, { attr: { d: storyFinalS.morphOpen }, strokeWidth: 3 })
        setPathRange(storyTrackEl, totalLen, pOv, pOv)
        setElVisOpacity(storyTrackEl, false)
        setElVisOpacity(storyTrackDashedEl, false)
        setPathRange(storyTrailMaskEl, trailMaskLen, 0, 0)

        const clusterBundles = options.storyClusterList.map((cl) => {
          const wrapEl = q<SVGGElement>(`#story-cluster-${cl.clusterId}`)
          const exitGroup = wrapEl?.querySelector('.story-cluster-exit') as SVGGElement | null
          const groups = wrapEl ? (Array.from(wrapEl.querySelectorAll('.c-pigura-group')) as SVGGElement[]) : []
          const items = cl.piguras.map((pig, pi) => {
            const group = groups[pi]
            const baseEl = group?.querySelector('.c-pigura-base') as SVGPathElement | null
            const edgeEl = group?.querySelector('.c-pigura-edge') as SVGPathElement | null
            const detailEls = group ? (Array.from(group.querySelectorAll('.c-pigura-detail')) as SVGPathElement[]) : []
            const basePair = MorphSVGPlugin.normalizeStrings(planePathData, pig.rectD, {})
            const itemPairs = pig.items.map((item) =>
              MorphSVGPlugin.normalizeStrings(item.seedD, item.targetD, { shapeIndex: 0 })
            )
            return { group, baseEl, edgeEl, detailEls, pig, basePair, itemPairs }
          })
          if (exitGroup) gsap.set(exitGroup, { x: 0, y: 0, opacity: 1 })
          gsap.set(groups, { opacity: 0 })
          items.forEach(({ baseEl, edgeEl, detailEls, pig }) => {
            if (baseEl) {
              gsap.set(baseEl, {
                attr: { d: planePathData },
                stroke: '#2b2620',
                fill: '#f7f2e9',
                strokeWidth: 3.5,
                strokeOpacity: 1
              })
            }
            if (edgeEl) gsap.set(edgeEl, { opacity: 0 })
            detailEls.forEach((el, i) => gsap.set(el, { attr: { d: pig.items[i].seedD }, opacity: 0 }))
          })
          return { wrapEl, exitGroup, groups, items }
        })

        gsap.set(storyPlaneEl, {
          attr: { d: centerSeedData },
          strokeWidth: 2.5,
          opacity: 0,
          scale: 1,
          motionPath: {
            path: storyTrackEl,
            align: storyTrackEl,
            alignOrigin: [0.5, 0.5],
            autoRotate: true,
            start: pOv,
            end: pOv
          }
        })

        const storiesStageEl = q<HTMLElement>('.stories-stage')
        const storiesViewportEl = q<HTMLElement>('.stories-viewport')
        const storyBlackoutEl = q<HTMLElement>('.stories-blackout')
        const storyBlackoutBridgeEl = q<HTMLElement>('.stories-blackout-bridge')
        const storiesDecorClipEl = q<HTMLElement>('.stories-decor-clip')
        const svgEl = q<SVGSVGElement>('.stories-svg')
        const storyDecorEl = q<HTMLElement>('.stories-decor')
        const storyKincirWrapEl = q<HTMLElement>('.stories-kincir-wrap')
        const storyKincirSpinEl = q<HTMLElement>('.stories-kincir-spin')
        const storyKincirBlueWrapEl = q<HTMLElement>('.stories-kincir-blue-wrap')
        const storyKincirBlueSpinEl = q<HTMLElement>('.stories-kincir-blue-spin')
        const storyCaptionsEl = q<HTMLElement>('.stories-captions')
        const storyLampLayerEl = q<HTMLElement>('.stories-lamp-layer')
        const storyLampSlotEl = storyLampLayerEl?.querySelector('.story-lamp-slot') as HTMLElement | null
        const storyLampExitEl = storyLampLayerEl?.querySelector('.story-lamp-exit') as HTMLElement | null

        let cachedVw = getVw()
        let cachedSvh = getSvh()
        let cachedLvh = getLvh()
        let cachedStageW = 0
        let cachedStageH = 0
        let cachedDecorH = 0
        let cachedWheelSize = 0
        let cachedClipTopInStage = 0

        syncStoriesLayout = () => {
          cachedVw = getVw()
          cachedSvh = getSvh()
          cachedLvh = getLvh()
          cachedStageW = storiesViewportEl?.clientWidth || cachedVw
          cachedStageH = storiesViewportEl?.clientHeight || cachedSvh
          cachedDecorH = (cachedStageW * 3845) / 1200
          cachedWheelSize =
            storyKincirWrapEl?.offsetWidth ||
            Math.min(Math.max(0.45 * cachedStageW, 0.55 * cachedSvh), 0.5 * cachedVw)
          if (storiesViewportEl && storiesStageEl) {
            cachedClipTopInStage =
              storiesViewportEl.getBoundingClientRect().top - storiesStageEl.getBoundingClientRect().top
          } else {
            cachedClipTopInStage = 0
          }
        }
        syncStoriesLayout()

        if (svgEl) gsap.set(svgEl, { y: 0, force3D: true })
        if (storyDecorEl) gsap.set(storyDecorEl, { y: 0, force3D: true })
        if (storyKincirSpinEl) {
          gsap.set(storyKincirSpinEl, { transformOrigin: '50% 50%', rotation: 0, force3D: true })
        }
        const redSpinTween = storyKincirSpinEl
          ? gsap.to(storyKincirSpinEl, {
              rotation: -360,
              duration: 9,
              ease: 'none',
              repeat: -1,
              paused: true,
              force3D: true
            })
          : null
        if (storyKincirBlueSpinEl) {
          gsap.set(storyKincirBlueSpinEl, { transformOrigin: '50% 50%', rotation: 0, force3D: true })
        }
        const blueSpinTween = storyKincirBlueSpinEl
          ? gsap.to(storyKincirBlueSpinEl, {
              rotation: 360,
              duration: 9,
              ease: 'none',
              repeat: -1,
              paused: true,
              force3D: true
            })
          : null

        let storiesSt: ScrollTrigger | null = null
        let storiesOuterSt: ScrollTrigger | null = null
        let c7Exited = false
        let c7SettledMinT = Infinity

        // Kontrol blackout & senter tap/drag di .stories-stage (spotQuickX + spotQuickY sinkron)
        const lampSpot = { x: 0, y: 0 }
        const applyLampSpotVars = () => {
          const rx = `${Math.round(lampSpot.x)}px`
          const ry = `${Math.round(lampSpot.y)}px`
          root.style.setProperty('--lamp-fx', rx)
          root.style.setProperty('--lamp-fy', ry)
          document.documentElement.style.setProperty('--lamp-fx', rx)
          document.documentElement.style.setProperty('--lamp-fy', ry)
        }
        const spotQuickX = gsap.quickTo(lampSpot, 'x', {
          duration: reduceMotion ? 0.01 : 0.08,
          ease: 'power2.out',
          onUpdate: applyLampSpotVars
        })
        const spotQuickY = gsap.quickTo(lampSpot, 'y', {
          duration: reduceMotion ? 0.01 : 0.08,
          ease: 'power2.out',
          onUpdate: applyLampSpotVars
        })

        let isLampPointerAttached = false
        let blackoutTween: gsap.core.Tween | gsap.core.Timeline | null = null
        let blackoutBridgeTween: gsap.core.Tween | gsap.core.Timeline | null = null

        let touchMode: 'idle' | 'pending' | 'flashlight' | 'scroll' = 'idle'
        let touchStartX = 0
        let touchStartY = 0
        let touchStartTs = 0
        let holdTimer: number | null = null
        const HOLD_MS = 140

        const clearLampHoldTimer = () => {
          if (holdTimer !== null) {
            window.clearTimeout(holdTimer)
            holdTimer = null
          }
        }

        const onLampPointerAction = (e: PointerEvent) => {
          if (e.pointerType === 'touch') return
          if (!isStoryLampOn.value) return
          if ((e.target as HTMLElement | null)?.closest('.story-lamp-btn, .mobile-nav-root')) return
          spotQuickX(e.clientX)
          spotQuickY(e.clientY)
        }

        const onLampTouchStart = (e: TouchEvent) => {
          if (!isStoryLampOn.value) return
          if (e.touches.length !== 1) {
            clearLampHoldTimer()
            touchMode = 'idle'
            return
          }
          const target = e.target as HTMLElement | null
          if (target?.closest('.story-lamp-btn, .mobile-nav-root')) return
          const t = e.touches[0]
          clearLampHoldTimer()
          touchStartX = t.clientX
          touchStartY = t.clientY
          touchStartTs = performance.now()
          touchMode = 'pending'
          spotQuickX(t.clientX)
          spotQuickY(t.clientY)
          holdTimer = window.setTimeout(() => {
            holdTimer = null
            if (touchMode === 'pending') {
              touchMode = 'flashlight'
            }
          }, HOLD_MS)
        }

        const onLampTouchMove = (e: TouchEvent) => {
          if (!isStoryLampOn.value) return
          if (e.touches.length !== 1) {
            clearLampHoldTimer()
            touchMode = 'idle'
            return
          }
          const t = e.touches[0]
          if (touchMode === 'flashlight') {
            if (e.cancelable) e.preventDefault()
            spotQuickX(t.clientX)
            spotQuickY(t.clientY)
            return
          }
          if (touchMode === 'scroll') return
          if (touchMode === 'pending') {
            const dx = t.clientX - touchStartX
            const dy = t.clientY - touchStartY
            const dist = Math.hypot(dx, dy)
            const elapsed = performance.now() - touchStartTs
            if (elapsed >= HOLD_MS || (dist >= 6 && Math.abs(dx) >= Math.abs(dy) * 0.85)) {
              clearLampHoldTimer()
              touchMode = 'flashlight'
              if (e.cancelable) e.preventDefault()
              spotQuickX(t.clientX)
              spotQuickY(t.clientY)
            } else if (dist >= 6) {
              clearLampHoldTimer()
              touchMode = 'scroll'
            }
          }
        }

        const onLampTouchEnd = () => {
          clearLampHoldTimer()
          touchMode = 'idle'
        }

        const attachLampPointer = () => {
          if (isLampPointerAttached || !storiesStageEl) return
          isLampPointerAttached = true
          storiesStageEl.addEventListener('pointerdown', onLampPointerAction, { passive: true })
          storiesStageEl.addEventListener('pointermove', onLampPointerAction, { passive: true })
          storiesStageEl.addEventListener('touchstart', onLampTouchStart, { passive: true })
          storiesStageEl.addEventListener('touchmove', onLampTouchMove, { passive: false })
          storiesStageEl.addEventListener('touchend', onLampTouchEnd, { passive: true })
          storiesStageEl.addEventListener('touchcancel', onLampTouchEnd, { passive: true })
        }
        const detachLampPointer = () => {
          clearLampHoldTimer()
          touchMode = 'idle'
          if (!isLampPointerAttached || !storiesStageEl) return
          isLampPointerAttached = false
          storiesStageEl.removeEventListener('pointerdown', onLampPointerAction)
          storiesStageEl.removeEventListener('pointermove', onLampPointerAction)
          storiesStageEl.removeEventListener('touchstart', onLampTouchStart)
          storiesStageEl.removeEventListener('touchmove', onLampTouchMove)
          storiesStageEl.removeEventListener('touchend', onLampTouchEnd)
          storiesStageEl.removeEventListener('touchcancel', onLampTouchEnd)
        }

        const snapLampSpotToInitial = (clientX?: number, clientY?: number) => {
          let sx = clientX
          let sy = clientY
          if (sx === undefined || sy === undefined) {
            const btnRect = storyLampSlotEl?.querySelector('.story-lamp-btn')?.getBoundingClientRect()
            sx = btnRect ? btnRect.left + btnRect.width * 0.5 : getVw() * 0.82
            sy = btnRect ? btnRect.top + btnRect.height * 0.45 : getSvh() * 0.72
          }
          gsap.killTweensOf(lampSpot)
          lampSpot.x = sx
          lampSpot.y = sy
          applyLampSpotVars()
        }

        const isLampAtSettledSpot = () => {
          if (!storiesSt || c7Exited) return false
          const overshootTol = Math.round(Math.max(56, 0.09 * getSvh()))
          return (
            storiesTl.time() >= c7SettledMinT &&
            !c7Exited &&
            window.scrollY <= storiesSt.end + overshootTol
          )
        }

        const triggerOffSpotBlackoutFlash = () => {
          isStoryLampOn.value = false
          detachLampPointer()
          blackoutTween?.kill()
          blackoutTween = null
          if (storyBlackoutEl) gsap.set(storyBlackoutEl, { opacity: 0, visibility: 'hidden' })
          if (!storyBlackoutBridgeEl) return

          storyBlackoutBridgeEl.classList.add('is-flash')
          gsap.set(storyBlackoutBridgeEl, { visibility: 'visible', opacity: 0 })
          blackoutBridgeTween?.kill()
          blackoutBridgeTween = gsap
            .timeline({
              onComplete: () => {
                storyBlackoutBridgeEl.classList.remove('is-flash')
                gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' })
                blackoutBridgeTween = null
              }
            })
            .to(storyBlackoutBridgeEl, { opacity: 1, duration: reduceMotion ? 0.025 : 0.016, ease: 'none' })
            .to(storyBlackoutBridgeEl, { opacity: 1, duration: reduceMotion ? 0.035 : 0.045, ease: 'none' })
            .to(storyBlackoutBridgeEl, { opacity: 0, duration: reduceMotion ? 0.09 : 0.15, ease: 'power2.out' })
        }

        const restoreBlackoutSmoothAcrossSections = () => {
          if (!isStoryLampOn.value) return
          isStoryLampOn.value = false
          detachLampPointer()
          blackoutTween?.kill()
          blackoutTween = null
          if (storyBlackoutBridgeEl && storyBlackoutEl) {
            storyBlackoutBridgeEl.classList.remove('is-flash')
            gsap.set(storyBlackoutBridgeEl, { visibility: 'visible', opacity: 1 })
            gsap.set(storyBlackoutEl, { opacity: 0, visibility: 'hidden' })
            blackoutBridgeTween?.kill()
            blackoutBridgeTween = gsap.to(storyBlackoutBridgeEl, {
              opacity: 0,
              duration: reduceMotion ? 0.16 : 0.52,
              ease: 'power2.out',
              onComplete: () => {
                gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' })
                blackoutBridgeTween = null
              }
            })
          } else if (storyBlackoutEl) {
            gsap.to(storyBlackoutEl, {
              opacity: 0,
              duration: reduceMotion ? 0.16 : 0.4,
              ease: 'power2.out',
              onComplete: () => {
                gsap.set(storyBlackoutEl, { visibility: 'hidden' })
              }
            })
          }
        }

        const checkBlackoutScrollSafety = () => {
          if (!isStoryLampOn.value) return
          if (!isLampAtSettledSpot()) {
            restoreBlackoutSmoothAcrossSections()
          }
        }

        requestStoryBlackoutToggle = (nextOn: boolean, clientX?: number, clientY?: number) => {
          if (nextOn && !isLampAtSettledSpot()) {
            triggerOffSpotBlackoutFlash()
            return
          }
          if (nextOn === isStoryLampOn.value) return
          blackoutTween?.kill()
          blackoutTween = null
          if (nextOn) {
            blackoutBridgeTween?.kill()
            blackoutBridgeTween = null
            if (storyBlackoutBridgeEl) {
              storyBlackoutBridgeEl.classList.remove('is-flash')
              gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' })
            }
            snapLampSpotToInitial(clientX, clientY)
            isStoryLampOn.value = true
            attachLampPointer()
            if (storyBlackoutEl) {
              gsap.set(storyBlackoutEl, { visibility: 'visible', opacity: 0 })
              blackoutTween = gsap
                .timeline({
                  onComplete: () => {
                    blackoutTween = null
                  }
                })
                .to(storyBlackoutEl, { opacity: 1, duration: reduceMotion ? 0.05 : 0.032, ease: 'none' })
                .to(storyBlackoutEl, { opacity: 0.82, duration: reduceMotion ? 0.01 : 0.022, ease: 'none' })
                .to(storyBlackoutEl, { opacity: 1, duration: reduceMotion ? 0.01 : 0.034, ease: 'power1.out' })
            }
          } else {
            isStoryLampOn.value = false
            detachLampPointer()
            if (storyBlackoutEl) {
              blackoutTween = gsap.to(storyBlackoutEl, {
                opacity: 0,
                duration: reduceMotion ? 0.1 : 0.24,
                ease: 'power2.out',
                onComplete: () => {
                  gsap.set(storyBlackoutEl, { visibility: 'hidden' })
                  blackoutTween = null
                }
              })
            }
          }
        }

        cleanups.push(() => {
          detachLampPointer()
          blackoutTween?.kill()
          blackoutTween = null
          blackoutBridgeTween?.kill()
          blackoutBridgeTween = null
          requestStoryBlackoutToggle = null
          if (storyBlackoutEl) gsap.set(storyBlackoutEl, { opacity: 0, visibility: 'hidden' })
          if (storyBlackoutBridgeEl) gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' })
        })

        const kincirWheels: Array<{
          wrapEl: HTMLElement | null
          tween: gsap.core.Tween | null
          centerRatio: number
          domVisible: boolean | null
        }> = [
          { wrapEl: storyKincirWrapEl, tween: redSpinTween, centerRatio: 0.41092, domVisible: null },
          { wrapEl: storyKincirBlueWrapEl, tween: blueSpinTween, centerRatio: 0.82472, domVisible: null }
        ]

        syncKincirPlayback = () => {
          if (!storiesOuterSt || !storiesSt || !storiesDecorClipEl || cachedStageH <= 0) {
            if (reduceMotion) {
              if (redSpinTween && !redSpinTween.paused()) redSpinTween.pause()
              if (blueSpinTween && !blueSpinTween.paused()) blueSpinTween.pause()
            }
            return
          }
          const scrollY = window.scrollY
          const pinStart = storiesSt.start
          const pinEnd = storiesSt.end
          const stageTop = scrollY < pinStart ? pinStart - scrollY : scrollY <= pinEnd ? 0 : pinEnd - scrollY
          const clipTop = stageTop
          const clipBottom = stageTop + cachedLvh
          const visTop = Math.max(0, clipTop)
          const visBottom = Math.min(cachedLvh, clipBottom)
          const clipVisible = visBottom > visTop
          const decorY = storyDecorEl ? Number(gsap.getProperty(storyDecorEl, 'y')) || 0 : 0
          const padY = cachedWheelSize * 0.03
          const domPad = cachedWheelSize * 0.12

          for (const wheel of kincirWheels) {
            let spinVisible = false
            let domVisible = false
            if (clipVisible && wheel.wrapEl) {
              const wheelCenterY = stageTop + cachedClipTopInStage + decorY + wheel.centerRatio * cachedDecorH
              const wheelTop = wheelCenterY - 0.5 * cachedWheelSize
              const wheelBottom = wheelCenterY + 0.5 * cachedWheelSize
              spinVisible = wheelBottom - padY > visTop && wheelTop + padY < visBottom
              domVisible = wheelBottom + domPad > visTop && wheelTop - domPad < visBottom
            }
            if (wheel.wrapEl && wheel.domVisible !== domVisible) {
              wheel.domVisible = domVisible
              wheel.wrapEl.style.visibility = domVisible ? 'visible' : 'hidden'
            }
            if (wheel.tween) {
              const shouldPlay = !reduceMotion && spinVisible
              if (shouldPlay && wheel.tween.paused()) wheel.tween.play()
              else if (!shouldPlay && !wheel.tween.paused()) wheel.tween.pause()
            }
          }
        }

        const storyCaptionMap = new Map<
          number,
          { slot: HTMLElement; exitEl: HTMLElement | null; side: 'left' | 'right' }
        >()
        const captionSideById = new Map(storyCaptions.map((c) => [c.clusterId, c.side] as const))
        if (storyCaptionsEl) {
          gsap.set(storyCaptionsEl, { y: 0, force3D: true })
          storyCaptionsEl.querySelectorAll<HTMLElement>('.story-caption-slot').forEach((el) => {
            const cid = Number(el.dataset.cluster)
            const exitEl = el.querySelector<HTMLElement>('.story-caption-exit')
            if (!Number.isNaN(cid)) {
              storyCaptionMap.set(cid, { slot: el, exitEl, side: captionSideById.get(cid) ?? 'right' })
            }
            gsap.set(el, { opacity: 0, y: reduceMotion ? 0 : 10 * getMu(), force3D: true })
            if (exitEl) gsap.set(exitEl, { x: 0, y: 0, opacity: 1, force3D: true })
          })
        }
        if (storyLampLayerEl) gsap.set(storyLampLayerEl, { y: 0, force3D: true })
        if (storyLampSlotEl) {
          gsap.set(storyLampSlotEl, { opacity: 0, y: reduceMotion ? 0 : 10 * getMu(), force3D: true })
        }
        if (storyLampExitEl) gsap.set(storyLampExitEl, { x: 0, y: 0, opacity: 1, force3D: true })

        const stageLayers = [svgEl, storyDecorEl, storyCaptionsEl, storyLampLayerEl].filter(
          (el): el is SVGSVGElement | HTMLElement => el !== null
        )

        // Kalibrasi posisi vertikal terhadap lockedSvh agar Cluster 1-7 & lampu bawah tetap nyaman di layar HP
        const getMobStageY = (svgY: number, isLastCluster = false) => {
          const vw = getVw()
          const svh = getSvh()
          const scale = (storiesViewportEl?.clientWidth || Math.min(vw, 450)) / 1200
          const frameH = storiesViewportEl?.clientHeight || svh
          const targetSvgY = isLastCluster ? svgY + 32 : svgY
          const rawY = -(targetSvgY * scale - frameH * (isLastCluster ? 0.46 : 0.48))
          if (isLastCluster) {
            const maxSvgYVisible = 4080 * scale
            const minSafeY = frameH - maxSvgYVisible - Math.max(20, 26 * getMu())
            return Math.min(0, rawY, minSafeY)
          }
          return Math.min(0, rawY)
        }

        const introTl = gsap.timeline({
          scrollTrigger: {
            trigger: '#stories',
            start: 'top 85%',
            end: 'top top',
            scrub: true
          }
        })
        introTl
          .to(storyIntroStrokeEls, {
            opacity: 1,
            drawSVG: '0% 100%',
            stagger: 0.055,
            duration: 0.28,
            ease: 'none'
          })
          .to(
            storyIntroFillEls,
            {
              opacity: 1,
              stagger: 0.05,
              duration: 0.24,
              ease: 'power1.out'
            },
            '-=0.35'
          )
          .to({}, { duration: 0.08 })

        const clusterWindows: Array<{ el: SVGGElement | null; startT: number; endT: number; isLast: boolean }> = []
        const captionWindows: Array<{ el: HTMLElement; startT: number; endT: number; isLast: boolean }> = []
        const planeWindows: Array<{ startT: number; endT: number; isSeg0: boolean }> = []
        let seg0MorphStartT = Infinity
        let seg0PlaneShown = false

        const syncStoryVisibility = (t: number) => {
          setElVisibility(storyIntroWrapEl, t < 0.06)

          const showExitWrap = t >= 0.01 && t <= seg0MorphStartT
          setElVisibility(storyExitWrapEl, showExitWrap)

          const showExitFills = t >= 0.01 && t <= 0.24
          for (let i = 0; i < storyExitFillEls.length; i++) {
            setElVisibility(storyExitFillEls[i], showExitFills)
          }

          const showExitLetters = t >= 0.01 && t <= 0.68
          for (let i = 0; i < storyExitLetterGroups.length; i++) {
            setElVisibility(storyExitLetterGroups[i], showExitLetters)
          }
          setElVisibility(sEraseTopEl, showExitLetters)
          setElVisibility(sEraseMidEl, showExitLetters)
          setElVisibility(sEraseBotEl, showExitLetters)

          for (let i = 0; i < clusterWindows.length; i++) {
            const w = clusterWindows[i]
            const vis = w.isLast ? t >= w.startT && !c7Exited : t >= w.startT && t <= w.endT
            setElVisibility(w.el, vis)
          }

          for (let i = 0; i < captionWindows.length; i++) {
            const w = captionWindows[i]
            const vis = w.isLast ? t >= w.startT && !c7Exited : t >= w.startT && t <= w.endT
            setElVisibility(w.el, vis)
          }

          let showPlane = false
          for (let i = 0; i < planeWindows.length; i++) {
            const w = planeWindows[i]
            if (t >= w.startT && t <= w.endT && (!w.isSeg0 || t >= seg0MorphStartT || seg0PlaneShown)) {
              showPlane = true
              break
            }
          }
          setElVisibility(storyPlaneEl, showPlane)
        }

        const storiesTl = gsap.timeline({
          onUpdate: () => syncStoryVisibility(storiesTl.time()),
          scrollTrigger: {
            trigger: '#stories',
            start: 'top top',
            end: () => '+=' + Math.round(5.8 * getSvh()),
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: () => checkBlackoutScrollSafety(),
            onLeave: restoreBlackoutSmoothAcrossSections,
            onLeaveBack: restoreBlackoutSmoothAcrossSections,
            onToggle: () => {
              checkBlackoutScrollSafety()
              syncStoryVisibility(storiesTl.time())
            },
            onRefresh: (self) => {
              storiesSt = self
              checkBlackoutScrollSafety()
              syncStoryVisibility(storiesTl.time())
            }
          }
        })
        storiesSt = storiesTl.scrollTrigger ?? null

        storiesOuterSt = ScrollTrigger.create({
          trigger: '#stories',
          start: 'top bottom',
          end: 'bottom top',
          refreshPriority: -1,
          onUpdate: () => {
            syncKincirPlayback()
            checkBlackoutScrollSafety()
          },
          onEnter: syncKincirPlayback,
          onLeave: () => {
            syncKincirPlayback()
            restoreBlackoutSmoothAcrossSections()
          },
          onEnterBack: syncKincirPlayback,
          onLeaveBack: () => {
            syncKincirPlayback()
            restoreBlackoutSmoothAcrossSections()
          },
          onRefresh: syncKincirPlayback
        })

        storiesTl.to({}, { duration: 0.04 })

        if (storyExitWrapEl) {
          storiesTl.fromTo(
            storyExitWrapEl,
            { opacity: 0 },
            { opacity: 1, duration: 0.001, immediateRender: false },
            0.025
          )
        }
        if (storyIntroWrapEl) {
          storiesTl.fromTo(
            storyIntroWrapEl,
            { opacity: 1 },
            { opacity: 0, duration: 0.001, immediateRender: false },
            0.026
          )
        }

        storiesTl.fromTo(
          storyExitFillEls,
          { opacity: 1 },
          { opacity: 0, stagger: 0.012, duration: 0.07, ease: 'power1.in', immediateRender: false },
          0.04
        )

        storyExitLetterEls.forEach((branches, i) => {
          const tStart = 0.18 + i * 0.032
          storiesTl
            .fromTo(
              branches,
              { drawSVG: '0% 100%' },
              { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false },
              tStart
            )
            .fromTo(branches, { opacity: 1 }, { opacity: 0, duration: 0.004, immediateRender: false }, tStart + 0.176)
        })

        if (sEraseMidEl && sEraseBotEl) {
          const midBot = [sEraseMidEl, sEraseBotEl]
          storiesTl
            .fromTo(
              midBot,
              { drawSVG: '0% 100%' },
              { drawSVG: '100% 100%', duration: 0.15, ease: 'power1.in', immediateRender: false },
              0.46
            )
            .fromTo(midBot, { opacity: 1 }, { opacity: 0, duration: 0.004, immediateRender: false }, 0.606)
        }
        if (sEraseTopEl) {
          storiesTl
            .fromTo(
              sEraseTopEl,
              { drawSVG: '0% 100%' },
              { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false },
              0.46
            )
            .fromTo(sEraseTopEl, { opacity: 1 }, { opacity: 0, duration: 0.004, immediateRender: false }, 0.636)
        }

        if (storyBridgeEl) {
          storiesTl.fromTo(
            storyBridgeEl,
            { attr: { d: storyFinalS.morphOpen }, strokeWidth: 3 },
            {
              morphSVG: { shape: extendedHeadCurve, precompile: sUncurlPair, type: 'linear' },
              strokeWidth: 2.5,
              stroke: '#2b2620',
              duration: 0.58,
              ease: 'none',
              immediateRender: false
            },
            0.64
          )
        }

        if (sMaskPreRectEl) {
          storiesTl.fromTo(sMaskPreRectEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, 1.22)
        }

        const syncTrailWindow = (
          head: number,
          segStart: number,
          progressInSeg: number,
          powerExp: number,
          isFirstSeg: boolean
        ) => {
          const solidLen = 0.046
          const dashSpan = 0.022

          if (isFirstSeg && head <= solidLen) {
            const w = Math.max(0, Math.min(1, (head - pOv) / Math.max(0.0001, solidLen - pOv)))
            const bridgeStartP = w * bridgeHeadP
            const bridgeEndP = 1 - w * (1 - bridgeHeadP)
            const trackStartP = pOv * (1 - w)

            setPathRange(sBridgeMaskPathEl, bridgeTotalLen, bridgeStartP, bridgeEndP)
            setElVisOpacity(storiesSWrapEl, w < 0.995)
            const hasFirstTrack = head - trackStartP > 0.0005
            setElVisOpacity(storyTrackEl, hasFirstTrack)
            setPathRange(storyTrackEl, totalLen, hasFirstTrack ? trackStartP : 0, hasFirstTrack ? head : 0)
            setElVisOpacity(storyTrackDashedEl, false)
            setPathRange(storyTrailMaskEl, trailMaskLen, 0, 0)
            return
          }

          setElVisOpacity(storiesSWrapEl, false)
          if (isFirstSeg) {
            setPathRange(sBridgeMaskPathEl, bridgeTotalLen, bridgeHeadP, bridgeHeadP)
          }

          const traveled = Math.max(0, head - segStart)
          const solidStart = traveled <= solidLen ? segStart : head - solidLen
          const hasSolid = head - solidStart > 0.0005

          setElVisOpacity(storyTrackEl, hasSolid)
          setPathRange(storyTrackEl, totalLen, hasSolid ? solidStart : 0, hasSolid ? head : 0)

          if (storyTrailMaskEl && storyTrackDashedEl) {
            if (traveled <= solidLen) {
              setElVisOpacity(storyTrackDashedEl, false)
              setPathRange(storyTrailMaskEl, trailMaskLen, segStart, segStart)
            } else {
              const minDashStart = Math.max(segStart, solidStart - dashSpan)
              const eased = Math.pow(Math.max(0, Math.min(1, progressInSeg)), powerExp)
              const dashStart = minDashStart + (solidStart - minDashStart) * eased * 0.45
              const hasDash = solidStart - dashStart > 0.001
              setElVisOpacity(storyTrackDashedEl, hasDash)
              setPathRange(storyTrailMaskEl, trailMaskLen, dashStart, solidStart)
              if (hasDash) updateTrailMaskBounds(dashStart, solidStart)
            }
          }
        }

        let prevP = pOv
        let prevCaptionWin: { el: HTMLElement; startT: number; endT: number; isLast: boolean } | null = null

        checkpointProgress.forEach((nextP, idx) => {
          const cp = checkpoints[idx]
          const clusterBundle = clusterBundles[idx]
          const segOrigin = prevP
          const segStart = idx === 0 ? 0 : segOrigin
          const segLen = Math.max(0.001, nextP - segOrigin)
          const flightDur = idx === 0 ? 0.64 : 1.25
          const powerExp = idx % 2 === 0 ? 2.2 : 2.6
          const flightProxy = { t: 0 }
          const isLastCluster = idx === checkpointProgress.length - 1

          if (idx === 0) {
            storiesTl.fromTo(
              storyPlaneEl,
              { attr: { d: centerSeedData }, strokeWidth: 2.5 },
              {
                morphSVG: { shape: planePathData, precompile: planeEmergePair },
                strokeWidth: 3.5,
                duration: 0.28,
                ease: 'power2.out',
                immediateRender: false
              },
              1.23
            )
          }

          const segFlightStartT = idx === 0 ? 1.22 : storiesTl.duration()
          if (idx >= 1) {
            const prevExitDoneT = segFlightStartT + flightDur * 0.72 + 0.05
            clusterWindows[idx - 1].endT = prevExitDoneT
            if (prevCaptionWin) prevCaptionWin.endT = prevExitDoneT
          }

          storiesTl
            .to(
              flightProxy,
              {
                t: 1,
                duration: flightDur,
                ease: 'none',
                onUpdate: () => {
                  const curP = segOrigin + segLen * flightProxy.t
                  if (idx === 0) {
                    const showPlane = flightProxy.t > 0.01 && curP >= pOv + 0.0005
                    seg0PlaneShown = showPlane
                    gsap.set(storyPlaneEl, { opacity: showPlane ? 1 : 0 })
                    setElVisibility(storyPlaneEl, showPlane)
                  }
                  syncTrailWindow(curP, segStart, flightProxy.t, powerExp, idx === 0)
                }
              },
              idx === 0 ? 1.22 : undefined
            )
            .to(
              storyPlaneEl,
              {
                motionPath: {
                  path: storyTrackEl,
                  align: storyTrackEl,
                  alignOrigin: [0.5, 0.5],
                  autoRotate: true,
                  start: segOrigin,
                  end: nextP
                },
                duration: flightDur,
                ease: 'none'
              },
              '<'
            )

          if (stageLayers.length) {
            storiesTl.to(
              stageLayers,
              {
                y: () => getMobStageY(cp.y, isLastCluster),
                duration: flightDur,
                ease: 'none'
              },
              '<'
            )
          }

          if (idx >= 1) {
            const prevIdx = idx - 1
            const prevCluster = options.storyClusterList[prevIdx]
            const prevBundle = clusterBundles[prevIdx]
            const exitDur = flightDur * 0.72
            if (prevBundle?.exitGroup && prevCluster) {
              const frameDir = prevCluster.cx < 600 ? -1 : 1
              storiesTl.fromTo(
                prevBundle.exitGroup,
                { x: 0, y: 0, opacity: 1 },
                {
                  x: reduceMotion ? 0 : frameDir * 240,
                  y: reduceMotion ? 0 : -320,
                  opacity: 0,
                  duration: exitDur,
                  ease: 'power1.in',
                  immediateRender: false
                },
                segFlightStartT
              )
            }
            const prevCaption = prevCluster ? storyCaptionMap.get(prevCluster.clusterId) : undefined
            if (prevCaption?.exitEl) {
              const capDir = prevCaption.side === 'left' ? -1 : 1
              storiesTl.fromTo(
                prevCaption.exitEl,
                { x: 0, y: 0, opacity: 1 },
                {
                  x: () => (reduceMotion ? 0 : capDir * 170 * getMu()),
                  y: () => (reduceMotion ? 0 : -210 * getMu()),
                  opacity: 0,
                  duration: exitDur,
                  ease: 'power1.in',
                  immediateRender: false
                },
                segFlightStartT
              )
            }
          }

          const arriveSolidStart = Math.max(segStart, nextP - 0.046)
          const arriveDashStart = Math.max(segStart, arriveSolidStart - 0.012)
          const arriveProxy = { p: 0 }

          storiesTl.to({}, { duration: 0.15 })

          const morphStartT = Math.max(0, storiesTl.duration() - 0.15)
          if (idx === 0) {
            seg0MorphStartT = morphStartT
            planeWindows.push({ startT: 1.21, endT: morphStartT + 0.02, isSeg0: true })
          } else {
            planeWindows[planeWindows.length - 1].endT = morphStartT + 0.02
          }
          clusterWindows.push({
            el: clusterBundle.wrapEl,
            startT: morphStartT - 0.05,
            endT: Infinity,
            isLast: isLastCluster
          })

          storiesTl.to(
            arriveProxy,
            {
              p: 1,
              duration: 0.52,
              ease: 'power2.in',
              onUpdate: () => {
                const t = arriveProxy.p
                const curSolidStart = arriveSolidStart + (nextP - arriveSolidStart) * Math.min(1, t * 1.12)
                const curDashStart = arriveDashStart + (nextP - arriveDashStart) * Math.pow(t, 1.35)
                const hasSolid = nextP - curSolidStart > 0.001
                const hasDash = curSolidStart - curDashStart > 0.001

                setElVisOpacity(storyTrackEl, hasSolid)
                setPathRange(storyTrackEl, totalLen, hasSolid ? curSolidStart : 0, hasSolid ? nextP : 0)
                if (storyTrailMaskEl && storyTrackDashedEl) {
                  setElVisOpacity(storyTrackDashedEl, hasDash)
                  setPathRange(storyTrailMaskEl, trailMaskLen, curDashStart, curSolidStart)
                  if (hasDash) updateTrailMaskBounds(curDashStart, curSolidStart)
                }
              }
            },
            morphStartT
          )

          storiesTl
            .fromTo(storyPlaneEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, morphStartT)
            .fromTo(
              clusterBundle.groups,
              { opacity: 0 },
              { opacity: 1, duration: 0.001, immediateRender: false },
              morphStartT
            )

          clusterBundle.items.forEach(({ baseEl, edgeEl, detailEls, pig, basePair, itemPairs }, pi) => {
            const tA = morphStartT + pi * 0.025
            const tB = tA + 0.34
            if (baseEl) {
              storiesTl
                .fromTo(
                  baseEl,
                  { attr: { d: planePathData }, stroke: '#2b2620', fill: '#f7f2e9', strokeWidth: 3.5, strokeOpacity: 1 },
                  {
                    morphSVG: { shape: pig.rectD, precompile: basePair },
                    duration: 0.34,
                    ease: 'power2.inOut',
                    immediateRender: false
                  },
                  tA
                )
                .fromTo(
                  baseEl,
                  { stroke: '#2b2620', fill: '#f7f2e9' },
                  {
                    stroke: pig.baseStrokeTarget,
                    fill: pig.baseFillTarget,
                    duration: 0.28,
                    ease: 'power1.inOut',
                    immediateRender: false
                  },
                  tA + 0.06
                )
                .fromTo(
                  baseEl,
                  { strokeWidth: 3.5, strokeOpacity: 1 },
                  { strokeWidth: 0, strokeOpacity: 0, duration: 0.14, ease: 'power1.out', immediateRender: false },
                  tB
                )
            }
            if (edgeEl) {
              storiesTl.fromTo(
                edgeEl,
                { opacity: 0 },
                { opacity: 1, duration: 0.04, ease: 'none', immediateRender: false },
                tB + 0.02
              )
            }
            detailEls.forEach((el, ki) => {
              const item = pig.items[ki]
              const isDetail = item.phaseGroup === 'detail'
              const tItem = isDetail ? tB + 0.09 : tB
              const dur = item.phaseGroup === 'bg' ? 0.28 : isDetail ? 0.26 : 0.36
              storiesTl
                .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.001, ease: 'none', immediateRender: false }, tItem)
                .fromTo(
                  el,
                  { attr: { d: item.seedD } },
                  {
                    morphSVG: { shape: item.targetD, precompile: itemPairs[ki] },
                    duration: dur,
                    ease: isDetail ? 'back.out(1.15)' : 'power2.out',
                    immediateRender: false
                  },
                  tItem
                )
            })
          })

          const framesDoneOffset = (Math.max(1, clusterBundle.items.length) - 1) * 0.025 + 0.71
          if (isLastCluster) {
            c7SettledMinT = morphStartT + framesDoneOffset * 0.85
          }

          const captionEntry = storyCaptionMap.get(options.storyClusterList[idx]?.clusterId ?? -1)
          if (captionEntry) {
            const capWin = {
              el: captionEntry.slot,
              startT: morphStartT + framesDoneOffset - 0.05,
              endT: Infinity,
              isLast: isLastCluster
            }
            captionWindows.push(capWin)
            prevCaptionWin = capWin
            storiesTl.fromTo(
              captionEntry.slot,
              { opacity: 0, y: () => (reduceMotion ? 0 : 10 * getMu()) },
              {
                opacity: 1,
                y: 0,
                duration: 0.28,
                ease: 'power2.out',
                immediateRender: false
              },
              morphStartT + framesDoneOffset
            )
            storiesTl.to({}, { duration: isLastCluster ? 0.95 : 0.52 }, morphStartT + framesDoneOffset)
          } else {
            prevCaptionWin = null
            storiesTl.to({}, { duration: isLastCluster ? 0.85 : 0.35 }, morphStartT + framesDoneOffset)
          }

          if (isLastCluster && storyLampSlotEl) {
            captionWindows.push({
              el: storyLampSlotEl,
              startT: morphStartT + framesDoneOffset - 0.05,
              endT: Infinity,
              isLast: true
            })
            storiesTl.fromTo(
              storyLampSlotEl,
              { opacity: 0, y: () => (reduceMotion ? 0 : 10 * getMu()) },
              {
                opacity: 1,
                y: 0,
                duration: 0.28,
                ease: 'power2.out',
                immediateRender: false
              },
              morphStartT + framesDoneOffset
            )
          }

          if (idx < checkpointProgress.length - 1) {
            const outP = Math.min(1, nextP + 0.018)
            const departStartT = storiesTl.duration()
            planeWindows.push({ startT: departStartT - 0.02, endT: Infinity, isSeg0: false })
            storiesTl.fromTo(
              storyPlaneEl,
              {
                attr: { d: planePathData },
                scale: 0.22,
                opacity: 0
              },
              {
                motionPath: {
                  path: storyTrackEl,
                  align: storyTrackEl,
                  alignOrigin: [0.5, 0.5],
                  autoRotate: true,
                  start: nextP,
                  end: outP
                },
                scale: 1,
                opacity: 1,
                duration: 0.22,
                ease: 'back.out(1.6)',
                immediateRender: false
              }
            )
            prevP = outP
          } else {
            prevP = nextP
          }
        })

        syncKincirPlayback()
        syncStoryVisibility(storiesTl.time())

        const c7ExitMap: Record<string, { x: number; y: number }> = {
          'c7-left': { x: -200, y: -380 },
          'c7-top-left': { x: 0, y: -420 },
          'c7-bottom-left': { x: 0, y: -380 },
          'c7-top-right': { x: 200, y: -400 },
          'c7-bottom-right': { x: 180, y: -360 }
        }
        Object.entries(c7ExitMap).forEach(([pid, vec]) => {
          const el = q<SVGGElement>(`.c-pigura-exit[data-pigura-exit="${pid}"]`)
          if (!el) return
          gsap.set(el, { x: 0, y: 0, opacity: 1 })
          gsap.fromTo(
            el,
            { x: 0, y: 0, opacity: 1 },
            {
              x: reduceMotion ? 0 : vec.x,
              y: reduceMotion ? 0 : vec.y,
              opacity: 0,
              ease: 'power1.in',
              immediateRender: false,
              scrollTrigger: {
                trigger: '#bab4',
                start: 'top 98%',
                end: 'top 44%',
                scrub: true,
                invalidateOnRefresh: true
              }
            }
          )
        })

        const syncC7Exited = (self: ScrollTrigger) => {
          const done = self.progress >= 0.999
          if (done !== c7Exited) {
            c7Exited = done
            syncStoryVisibility(storiesTl.time())
            if (done) checkBlackoutScrollSafety()
          }
        }

        const c7CaptionExit = q<HTMLElement>('.story-caption-slot[data-cluster="7"] .story-caption-exit')
        if (c7CaptionExit) {
          gsap.fromTo(
            c7CaptionExit,
            { x: 0, y: 0, opacity: 1 },
            {
              x: () => (reduceMotion ? 0 : -150 * getMu()),
              y: () => (reduceMotion ? 0 : -260 * getMu()),
              opacity: 0,
              ease: 'power1.in',
              immediateRender: false,
              scrollTrigger: {
                trigger: '#bab4',
                start: 'top 98%',
                end: 'top 44%',
                scrub: true,
                invalidateOnRefresh: true,
                onUpdate: syncC7Exited,
                onRefresh: syncC7Exited
              }
            }
          )
        } else {
          ScrollTrigger.create({
            trigger: '#bab4',
            start: 'top 98%',
            end: 'top 44%',
            onUpdate: syncC7Exited,
            onRefresh: syncC7Exited
          })
        }

        if (storyLampExitEl) {
          gsap.fromTo(
            storyLampExitEl,
            { x: 0, y: 0, opacity: 1 },
            {
              x: () => (reduceMotion ? 0 : 150 * getMu()),
              y: () => (reduceMotion ? 0 : -260 * getMu()),
              opacity: 0,
              ease: 'power1.in',
              immediateRender: false,
              scrollTrigger: {
                trigger: '#bab4',
                start: 'top 98%',
                end: 'top 44%',
                scrub: true,
                invalidateOnRefresh: true
              }
            }
          )
        }
      }

      // Transisi warna latar antar section bawah
      gsap.fromTo(
        darkBgTargets,
        { backgroundColor: lightSectionBg },
        {
          backgroundColor: '#ebe3d3',
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: '#bab4',
            start: 'top 80%',
            end: 'top 20%',
            scrub: true
          }
        }
      )
      gsap.fromTo(
        darkBgTargets,
        { backgroundColor: '#ebe3d3' },
        {
          backgroundColor: '#141414',
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: '#bab5',
            start: 'top 80%',
            end: 'top 20%',
            scrub: true
          }
        }
      )
      gsap.fromTo(
        darkBgTargets,
        { backgroundColor: '#141414' },
        {
          backgroundColor: '#0b0a09',
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: '#thankyou',
            start: 'top 95%',
            end: 'top 38%',
            scrub: true
          }
        }
      )
      gsap.fromTo(
        darkBgTargets,
        { backgroundColor: '#0b0a09' },
        {
          backgroundColor: '#141414',
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: '#thankyou',
            start: 'bottom 98%',
            end: 'bottom 68%',
            scrub: true
          }
        }
      )

      // ======================================================================
      // SECTION 6: BAB 4 (SEE VIDEO & 4 KARTU VIDEO STACKED CARDS)
      // ======================================================================
      const bab4El = q<HTMLElement>('#bab4')
      const vcards = qAll<HTMLElement>('#bab4 .vcard')
      if (bab4El && vcards.length > 0) {
        const vcardDims = vcards.map((card) => card.querySelector('.vcard-dim') as HTMLElement | null)
        const getBaseY = () => Math.round(14 * getMu())
        const getStopStepY = () => Math.round(10 * getMu())
        const getRecoilY = (depth: number) =>
          Math.round((depth === 1 ? 12 : depth === 2 ? 22 : 30) * getMu())
        const getOffscreenY = () => Math.round(getLvh() * 0.78)

        const pauseBab4VideoById = (id: string) => {
          const vid = options.getVideoEl(id)
          if (vid && !vid.paused) {
            vid.pause()
          }
          const st = options.videoStates[id]
          if (st) {
            st.controlsVisible = false
          }
          options.clearVideoIdleTimer(id)
        }

        const syncBab4VideoPlayback = () => {
          let hasActiveVideo = false
          for (const item of bab4VideoList) {
            const vid = options.getVideoEl(item.id)
            if (vid && !vid.paused) {
              hasActiveVideo = true
              break
            }
          }
          if (!hasActiveVideo) return

          const bab4Rect = bab4El.getBoundingClientRect()
          const vh = getLvh()
          const isBab4Visible = bab4Rect.bottom > 60 && bab4Rect.top < vh - 60
          const rects = vcards.map((el) => el.getBoundingClientRect())

          bab4VideoList.forEach((item, i) => {
            if (options.fullscreenVideoId.value === item.id) return
            const vid = options.getVideoEl(item.id)
            if (!vid || vid.paused) return

            const r = rects[i]
            if (!r) return
            const isOffscreen = !isBab4Visible || r.bottom <= 40 || r.top >= vh * 0.92
            let isCoveredByUpperCard = false
            for (let j = i + 1; j < rects.length; j++) {
              if (rects[j].top <= r.top + r.height * 0.1) {
                isCoveredByUpperCard = true
                break
              }
            }
            if (isOffscreen || isCoveredByUpperCard) {
              pauseBab4VideoById(item.id)
            }
          })
        }

        const handleBab4VisibilityChange = () => {
          if (!document.hidden) return
          bab4VideoList.forEach((item) => {
            const vid = options.getVideoEl(item.id)
            if (vid && !vid.paused) {
              pauseBab4VideoById(item.id)
            }
          })
        }
        document.addEventListener('visibilitychange', handleBab4VisibilityChange)
        cleanups.push(() => document.removeEventListener('visibilitychange', handleBab4VisibilityChange))

        ScrollTrigger.create({
          trigger: '#stories',
          start: 'top bottom',
          once: true,
          onEnter: () => {
            bab4VideoList.forEach((item) => {
              const vid = options.getVideoEl(item.id)
              if (vid && vid.preload !== 'metadata') {
                vid.preload = 'metadata'
                vid.load()
              }
            })
          }
        })

        vcards.forEach((card, i) => {
          gsap.set(card, {
            zIndex: i + 1,
            transformOrigin: '50% 0%',
            y: getOffscreenY(),
            scale: 1,
            force3D: true
          })
          if (vcardDims[i]) {
            gsap.set(vcardDims[i], { opacity: 0 })
          }
        })

        const bab4IntroWrapEl = bab4El.querySelector('#bab4TitleGroup .bab4-intro-wrap') as SVGGElement | null
        const bab4ExitWrapEl = bab4El.querySelector('#bab4TitleGroup .bab4-exit-wrap') as SVGGElement | null
        const bab4IntroStrokeEls = Array.from(
          bab4El.querySelectorAll('#bab4TitleGroup .bab4-intro-stroke')
        ) as SVGGeometryElement[]
        const bab4IntroFillEls = Array.from(
          bab4El.querySelectorAll('#bab4TitleGroup .bab4-intro-fill')
        ) as SVGGeometryElement[]
        const bab4ExitFillEls = Array.from(
          bab4El.querySelectorAll('#bab4TitleGroup .bab4-exit-fill')
        ) as SVGGeometryElement[]
        const bab4ExitLetterEls = Array.from(
          bab4El.querySelectorAll('#bab4TitleGroup .bab4-exit-letter')
        ).map((g) => Array.from(g.querySelectorAll('.bab4-exit-branch')) as SVGPathElement[])

        if (bab4IntroWrapEl) gsap.set(bab4IntroWrapEl, { opacity: 1 })
        if (bab4ExitWrapEl) gsap.set(bab4ExitWrapEl, { opacity: 0 })
        gsap.set(bab4IntroStrokeEls, { drawSVG: '0% 0%', opacity: 0 })
        gsap.set(bab4IntroFillEls, { opacity: 0 })
        gsap.set(bab4ExitFillEls, { opacity: 1 })
        bab4ExitLetterEls.forEach((branches) => {
          gsap.set(branches, { drawSVG: '0% 100%', opacity: 1 })
        })

        if (bab4IntroStrokeEls.length) {
          const bab4IntroTl = gsap.timeline({
            scrollTrigger: {
              trigger: bab4El,
              start: 'top 62%',
              end: 'top top',
              scrub: true
            }
          })
          bab4IntroTl
            .to(bab4IntroStrokeEls, {
              opacity: 1,
              drawSVG: '0% 100%',
              stagger: 0.08,
              duration: 0.34,
              ease: 'none'
            })
            .to(
              bab4IntroFillEls,
              {
                opacity: 1,
                stagger: 0.075,
                duration: 0.24,
                ease: 'power1.out'
              },
              0.22
            )
            .to({}, { duration: 0.05 })
        }

        const bab4Tl = gsap.timeline({
          scrollTrigger: {
            trigger: '#bab4',
            start: 'top top',
            end: () => '+=' + Math.round(Math.max(3.6, bab4VideoList.length * 1.0) * getSvh()),
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: syncBab4VideoPlayback,
            onLeave: syncBab4VideoPlayback,
            onLeaveBack: syncBab4VideoPlayback
          }
        })

        bab4Tl.to({}, { duration: 0.04 })

        if (bab4ExitWrapEl) {
          bab4Tl.fromTo(
            bab4ExitWrapEl,
            { opacity: 0 },
            { opacity: 1, duration: 0.001, immediateRender: false },
            0.025
          )
        }
        if (bab4IntroWrapEl) {
          bab4Tl.fromTo(
            bab4IntroWrapEl,
            { opacity: 1 },
            { opacity: 0, duration: 0.001, immediateRender: false },
            0.026
          )
        }

        bab4Tl.fromTo(
          bab4ExitFillEls,
          { opacity: 1 },
          { opacity: 0, stagger: 0.008, duration: 0.055, ease: 'power1.in', immediateRender: false },
          0.04
        )

        bab4ExitLetterEls.forEach((branches, i) => {
          const tStart = 0.075 + i * 0.024
          bab4Tl
            .fromTo(
              branches,
              { drawSVG: '0% 100%' },
              { drawSVG: '100% 100%', duration: 0.17, ease: 'power1.inOut', immediateRender: false },
              tStart
            )
            .fromTo(
              branches,
              { opacity: 1 },
              { opacity: 0, duration: 0.004, immediateRender: false },
              tStart + 0.166
            )
        })

        bab4Tl.fromTo(
          vcards[0],
          { y: () => getOffscreenY() },
          { y: () => getBaseY(), duration: 0.54, ease: 'none' },
          0.04
        )

        bab4Tl.to({}, { duration: 0.14 })

        for (let i = 1; i < vcards.length; i++) {
          const segLabel = `card-${i}`
          bab4Tl.addLabel(segLabel)

          bab4Tl.fromTo(
            vcards[i],
            { y: () => getOffscreenY() },
            {
              y: () => getBaseY() + i * getStopStepY(),
              duration: 1,
              ease: 'none'
            },
            segLabel
          )

          for (let prev = 0; prev < i; prev++) {
            const depth = i - prev
            const targetScale = 1 - depth * 0.05
            const targetDim = Math.min(0.52, depth * 0.18)

            bab4Tl.to(
              vcards[prev],
              {
                y: () => getBaseY() + prev * getStopStepY() - getRecoilY(depth),
                scale: targetScale,
                duration: 1,
                ease: 'none'
              },
              segLabel
            )

            if (vcardDims[prev]) {
              bab4Tl.to(
                vcardDims[prev],
                {
                  opacity: targetDim,
                  duration: 1,
                  ease: 'none'
                },
                segLabel
              )
            }
          }

          bab4Tl.to({}, { duration: 0.22 })
        }

        const bab4StackEl = bab4El.querySelector('.stack') as HTMLElement | null
        if (bab4StackEl) {
          gsap.set(bab4StackEl, { transformOrigin: '50% 0%', force3D: true })
          gsap.fromTo(
            bab4StackEl,
            { y: 0, scale: 1 },
            {
              y: () => (reduceMotion ? 0 : -Math.round(0.42 * getSvh())),
              scale: reduceMotion ? 1 : 0.92,
              ease: 'none',
              force3D: true,
              immediateRender: false,
              scrollTrigger: {
                trigger: '#bab5',
                start: 'top 98%',
                end: 'top 42%',
                scrub: true,
                invalidateOnRefresh: true
              }
            }
          )
        }
      }

      // ======================================================================
      // SECTION 7: BAB 5 (OUR MEMBER LIQUID DRAIN -> THREAD -> 13 NAMA)
      // ======================================================================
      // 100% deterministik di bab5MainTl: 0 wheel hijack, 0 auto-snap, 0 antrean asinkron
      const bab5El = q<HTMLElement>('#bab5')
      const bab5StageEl = bab5El?.querySelector('.bab5-stage') as HTMLElement | null
      const bab5DrawPathEl = q<SVGPathElement>('#drawPath')
      const bab5MaskTopGapEl = q<SVGRectElement>('#bab5MaskTopGap')
      const bab5MaskMidGapEl = q<SVGRectElement>('#bab5MaskMidGap')
      const bab5MaskBotGapEl = q<SVGRectElement>('#bab5MaskBotGap')
      const bab5BranchDotEl = q<SVGCircleElement>('#bab5BranchDot')
      const bab5LineSvgEl = q<SVGSVGElement>('#bab5 .bab5-line-svg')
      const bab5TitleSvgEl = q<SVGSVGElement>('.bab5-title-svg')
      const bab5LetterGroups = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-letter-group')) as SVGGElement[]) : []
      const bab5HollowBaseEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-hollow-base')) as SVGPathElement[]) : []
      const bab5WaterFillEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-water-fill')) as SVGPathElement[]) : []
      const bab5WaterShapeEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-water-shape')) as SVGPathElement[]) : []
      const bab5HalfOuterEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-half-outer')) as SVGPathElement[]) : []
      const bab5HalfInnerEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-half-inner')) as SVGPathElement[]) : []
      const bab5UnifiedThreadEl = q<SVGPathElement>('#bab5UnifiedThread')
      const bab5LeadCurtainWrapEl = q<SVGGElement>('#bab5LeadCurtainWrap')
      const bab5LeadLoremGroupEl = q<SVGGElement>('#bab5LeadLoremGroup')
      const bab5LeadCurtainRectEl = q<SVGRectElement>('#bab5LeadCurtainRect')
      const bab5LoremGlyphEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-lorem-glyph')) as SVGPathElement[]) : []
      const bab5BranchSlots = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-branch-slot')) as HTMLElement[]) : []

      if (bab5El && bab5DrawPathEl) {
        const bab5Style = window.getComputedStyle(bab5El)
        const drawPathStyle = window.getComputedStyle(bab5DrawPathEl)
        bab5El.style.setProperty('--member-cream', bab5Style.color)
        bab5El.style.setProperty('--member-green', drawPathStyle.stroke)
      }

      if (bab5El && bab5StageEl && bab5DrawPathEl && bab5UnifiedThreadEl) {
        const waterPairs = memberTitleLetters.map((l) =>
          MorphSVGPlugin.normalizeStrings(l.waterStartD, l.waterEndD, { shapeIndex: 0 })
        )
        const outerPairs = memberTitleLetters.map((l) =>
          MorphSVGPlugin.normalizeStrings(l.halfOuterD, l.flowOuterD, {})
        )
        const innerPairs = memberTitleLetters.map((l) =>
          MorphSVGPlugin.normalizeStrings(l.halfInnerD, l.flowInnerD, {})
        )
        const streamStepPairs = memberTitleLetters.slice(0, 8).map((l) =>
          MorphSVGPlugin.normalizeStrings(l.streamToHereD, l.streamMorphNextD, { shapeIndex: 0 })
        )
        const flowCenterPairs = [
          MorphSVGPlugin.normalizeStrings(memberStreamFlowKeyframes[0], memberStreamFlowKeyframes[1], {
            shapeIndex: 0
          }),
          MorphSVGPlugin.normalizeStrings(memberStreamFlowKeyframes[1], memberStreamFlowKeyframes[2], {
            shapeIndex: 0
          })
        ]
        const leadGlyphPairs = memberLeadGlyphs.map((lg) =>
          MorphSVGPlugin.normalizeStrings(lg.ribbonSliceD, lg.targetAbsD, {})
        )

        const compileMorphInterpolator = (pair: string[]): ((u: number) => string) => {
          const startStr = pair[0] || ''
          const endStr = pair[1] || startStr
          const numRe = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi
          const sNums: number[] = []
          const eNums: number[] = []
          const parts: string[] = []
          let lastIdx = 0
          let m: RegExpExecArray | null
          while ((m = numRe.exec(startStr)) !== null) {
            parts.push(startStr.slice(lastIdx, m.index))
            sNums.push(Number(m[0]))
            lastIdx = numRe.lastIndex
          }
          parts.push(startStr.slice(lastIdx))
          numRe.lastIndex = 0
          while ((m = numRe.exec(endStr)) !== null) {
            eNums.push(Number(m[0]))
          }
          if (!sNums.length || sNums.length !== eNums.length) {
            return (u: number) => (u >= 0.5 ? endStr : startStr)
          }
          const a = Float64Array.from(sNums)
          const b = Float64Array.from(eNums)
          const n = a.length
          return (u: number) => {
            if (u <= 0) return startStr
            if (u >= 1) return endStr
            let out = parts[0]
            for (let k = 0; k < n; k++) {
              out += (a[k] + (b[k] - a[k]) * u).toFixed(2) + parts[k + 1]
            }
            return out
          }
        }

        const compiledStreamSteps = streamStepPairs.map(compileMorphInterpolator)
        const compiledFlowCenter = flowCenterPairs.map(compileMorphInterpolator)
        const easeFlowCenter0 = gsap.parseEase('power1.inOut')
        const easeFlowCenter1 = gsap.parseEase('power2.out')
        const letterStep = 0.036
        const drainDur = 0.13
        const crackDur = 0.042
        const meltDur = 0.075
        const tJoin0 = 0.015 + drainDur + 0.012 + 0.022 + 0.048 + meltDur
        const tFlowCenter = 0.59
        const tMorphLead = 0.85

        let lastThreadShown: boolean | null = null
        let lastThreadD = ''
        const syncBab5UnifiedThread = (t: number) => {
          const shown = t >= tJoin0 && t < tMorphLead
          if (lastThreadShown !== shown) {
            lastThreadShown = shown
            bab5UnifiedThreadEl.style.opacity = shown ? '1' : '0'
            bab5UnifiedThreadEl.style.visibility = shown ? 'visible' : 'hidden'
          }
          if (!shown) return
          let nextD = memberUnifiedThreadFullD
          if (reduceMotion) {
            if (t < tFlowCenter) {
              const idx = Math.max(
                0,
                Math.min(memberTitleLetters.length - 1, Math.floor((t - tJoin0) / letterStep))
              )
              nextD = memberTitleLetters[idx].streamToHereD
            } else {
              nextD = memberStreamFlowKeyframes[2]
            }
          } else if (t < tFlowCenter) {
            const rawIdx = Math.floor((t - tJoin0) / letterStep)
            const idx = Math.max(0, Math.min(compiledStreamSteps.length - 1, rawIdx))
            const u = Math.max(0, Math.min(1, (t - (tJoin0 + idx * letterStep)) / letterStep))
            nextD = compiledStreamSteps[idx](u)
          } else if (t < tFlowCenter + 0.14) {
            const u = easeFlowCenter0(Math.max(0, Math.min(1, (t - tFlowCenter) / 0.14)))
            nextD = compiledFlowCenter[0](u)
          } else {
            const u = easeFlowCenter1(Math.max(0, Math.min(1, (t - (tFlowCenter + 0.14)) / 0.12)))
            nextD = compiledFlowCenter[1](u)
          }
          if (nextD !== lastThreadD) {
            lastThreadD = nextD
            bab5UnifiedThreadEl.setAttribute('d', nextD)
          }
        }

        const slotVisCache = new WeakMap<Element, boolean>()
        const setSlotVisible = (el: Element | null, vis: boolean) => {
          if (!el || slotVisCache.get(el) === vis) return
          slotVisCache.set(el, vis)
          ;(el as HTMLElement | SVGElement).style.visibility = vis ? 'visible' : 'hidden'
        }

        const syncBab5ClusterVisibility = (t: number) => {
          // Waktu transisi deterministik: Lead (< 1.25), g1 (1.25..1.70), g2 (1.70..2.15), g3 (>= 2.15)
          setSlotVisible(bab5LeadCurtainWrapEl, t < 1.25)
          setSlotVisible(bab5BranchSlots[0] ?? null, t >= 1.25 && t < 1.7)
          setSlotVisible(bab5BranchSlots[1] ?? null, t >= 1.7 && t < 2.15)
          setSlotVisible(bab5BranchSlots[2] ?? null, t >= 2.15)
        }

        gsap.set(bab5DrawPathEl, { drawSVG: '0% 0%', strokeWidth: 5, opacity: 1 })
        if (bab5MaskTopGapEl) gsap.set(bab5MaskTopGapEl, { attr: { x: 484, width: 32, y: 233, height: 0 } })
        if (bab5MaskMidGapEl) gsap.set(bab5MaskMidGapEl, { attr: { x: 484, width: 32, y: 275, height: 0 } })
        if (bab5MaskBotGapEl) gsap.set(bab5MaskBotGapEl, { attr: { x: 484, width: 32, y: 308, height: 0 } })
        if (bab5BranchDotEl) gsap.set(bab5BranchDotEl, { attr: { r: 0 } })
        if (bab5LineSvgEl) gsap.set(bab5LineSvgEl, { y: 0, yPercent: -2.8846, force3D: true })
        if (bab5TitleSvgEl) gsap.set(bab5TitleSvgEl, { y: 0, opacity: 1, force3D: true })

        bab5LetterGroups.forEach((grp) => {
          gsap.set(grp, {
            y: reduceMotion ? 0 : 28,
            scale: reduceMotion ? 1 : 0.9,
            opacity: 0,
            transformOrigin: '50% 50%',
            force3D: true
          })
        })
        bab5HollowBaseEls.forEach((el, i) => {
          const l = memberTitleLetters[i]
          if (l) gsap.set(el, { attr: { d: l.fillD }, opacity: 0, strokeWidth: 2.1 })
        })
        bab5WaterFillEls.forEach((el, i) => {
          const l = memberTitleLetters[i]
          if (l) gsap.set(el, { attr: { d: l.fillD }, opacity: 1 })
        })
        bab5WaterShapeEls.forEach((el, i) => {
          const l = memberTitleLetters[i]
          if (l) gsap.set(el, { attr: { d: l.waterStartD } })
        })
        bab5HalfOuterEls.forEach((el, i) => {
          const l = memberTitleLetters[i]
          if (l) gsap.set(el, { attr: { d: l.halfOuterD }, x: 0, y: 0, rotation: 0, opacity: 0, transformOrigin: '50% 50%' })
        })
        bab5HalfInnerEls.forEach((el, i) => {
          const l = memberTitleLetters[i]
          if (l) gsap.set(el, { attr: { d: l.halfInnerD }, x: 0, y: 0, rotation: 0, opacity: 0, transformOrigin: '50% 50%' })
        })
        gsap.set(bab5UnifiedThreadEl, {
          attr: { d: memberTitleLetters[0]?.streamToHereD || memberUnifiedThreadFullD },
          y: 0,
          opacity: 0,
          force3D: true
        })
        if (bab5LeadCurtainWrapEl) gsap.set(bab5LeadCurtainWrapEl, { opacity: 1 })
        if (bab5LeadLoremGroupEl) gsap.set(bab5LeadLoremGroupEl, { y: 0, opacity: 0, force3D: true })
        if (bab5LeadCurtainRectEl) gsap.set(bab5LeadCurtainRectEl, { attr: { x: 490, width: 540 } })
        bab5LoremGlyphEls.forEach((el, j) => {
          const lg = memberLeadGlyphs[j]
          if (lg) gsap.set(el, { attr: { d: lg.ribbonSliceD }, fillOpacity: 0, strokeWidth: 1.8 })
        })
        bab5BranchSlots.forEach((slot) => {
          gsap.set(slot, { y: 0, opacity: 0, force3D: true })
          slot.querySelectorAll('.member-name').forEach((node) => {
            const nameEl = node as HTMLElement
            const isLeft = nameEl.classList.contains('is-left')
            gsap.set(nameEl, {
              x: () => (reduceMotion ? 0 : (isLeft ? 30 : -30) * getMu()),
              clipPath: reduceMotion
                ? 'inset(0% 0% 0% 0%)'
                : isLeft
                  ? 'inset(0% 0% 0% 100%)'
                  : 'inset(0% 100% 0% 0%)',
              opacity: 0,
              force3D: true
            })
          })
        })

        // 1a. Sebelum sticky: garis hijau mulai menggambar 0% -> origEnd%
        gsap.fromTo(
          bab5DrawPathEl,
          { drawSVG: '0% 0%' },
          {
            drawSVG: `0% ${memberDrawOrigEndPct}%`,
            ease: 'none',
            scrollTrigger: {
              trigger: bab5El,
              start: 'top 80%',
              end: 'top 12%',
              scrub: true,
              invalidateOnRefresh: true
            }
          }
        )

        // 1b. Sebelum sticky: huruf Our Member terpicu utuh sekali masuk tanpa menggantung setengah transisi
        if (bab5LetterGroups.length) {
          const bab5IntroTl = gsap.timeline({
            scrollTrigger: {
              trigger: bab5El,
              start: 'top 72%',
              toggleActions: 'play none none reverse'
            }
          })
          bab5LetterGroups.forEach((grp, i) => {
            bab5IntroTl.fromTo(
              grp,
              {
                y: reduceMotion ? 0 : 28,
                scale: reduceMotion ? 1 : 0.9,
                opacity: 0
              },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: reduceMotion ? 0.01 : 0.36,
                ease: 'power2.out'
              },
              reduceMotion ? 0 : i * 0.028
            )
          })
        }

        // 2. Zone A scrubbed (Our Member -> thread -> Lead #1), Zone B triggered per threshold (0 overlap, anti-nanggung)
        const ZONE_B_START = 1.08 / 3.2
        let activeClusterIdx = 0
        let desiredClusterIdx = 0
        let clusterAnimTl: gsap.core.Timeline | null = null
        cleanups.push(() => {
          clusterAnimTl?.kill()
          clusterAnimTl = null
        })

        const hideBranchSlotImmediate = (slot: HTMLElement) => {
          setSlotVisible(slot, false)
          gsap.set(slot, { y: 0, opacity: 0 })
          slot.querySelectorAll('.member-name').forEach((node) => {
            const el = node as HTMLElement
            const isLeft = el.classList.contains('is-left')
            gsap.set(el, {
              x: reduceMotion ? 0 : (isLeft ? 30 : -30) * getMu(),
              clipPath: reduceMotion
                ? 'inset(0% 0% 0% 0%)'
                : isLeft
                  ? 'inset(0% 0% 0% 100%)'
                  : 'inset(0% 100% 0% 0%)',
              opacity: 0
            })
          })
        }

        const resetToLeadForTitleZone = () => {
          const hadClusterActivity =
            clusterAnimTl !== null || activeClusterIdx !== 0 || desiredClusterIdx !== 0
          clusterAnimTl?.kill()
          clusterAnimTl = null
          activeClusterIdx = 0
          desiredClusterIdx = 0
          bab5BranchSlots.forEach(hideBranchSlotImmediate)
          setSlotVisible(bab5LeadCurtainWrapEl, true)
          if (hadClusterActivity) {
            if (bab5DrawPathEl) gsap.set(bab5DrawPathEl, { strokeWidth: 1.5 })
            if (bab5BranchDotEl) gsap.set(bab5BranchDotEl, { attr: { r: 0 } })
            if (bab5LeadCurtainWrapEl) gsap.set(bab5LeadCurtainWrapEl, { opacity: 1 })
            if (bab5LeadCurtainRectEl) gsap.set(bab5LeadCurtainRectEl, { attr: { x: 490, width: 540 } })
          }
        }

        const animateBranchDiscrete = (
          tl: gsap.core.Timeline,
          slot: HTMLElement,
          atTime: number,
          mode: 'enter' | 'exit'
        ) => {
          const names = Array.from(slot.querySelectorAll('.member-name')) as HTMLElement[]
          if (mode === 'enter') {
            tl.call(() => setSlotVisible(slot, true), undefined, atTime)
            tl.set(slot, { opacity: 1 }, atTime)
            names.forEach((nameEl) => {
              const isLeft = nameEl.classList.contains('is-left')
              const isRow2 = nameEl.classList.contains('is-row2')
              const startX = (isLeft ? 30 : -30) * getMu()
              const startClip = isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)'
              if (reduceMotion) {
                tl.fromTo(
                  nameEl,
                  { x: 0, clipPath: 'inset(0% 0% 0% 0%)', opacity: 0 },
                  { opacity: 1, duration: 0.12 },
                  atTime
                )
              } else {
                tl.fromTo(
                  nameEl,
                  { x: startX, clipPath: startClip, opacity: 0.15 },
                  {
                    x: 0,
                    clipPath: 'inset(0% 0% 0% 0%)',
                    opacity: 1,
                    duration: 0.24,
                    ease: 'power3.out'
                  },
                  atTime + (isRow2 ? 0.045 : 0)
                )
              }
            })
          } else {
            names.forEach((nameEl) => {
              const isLeft = nameEl.classList.contains('is-left')
              const isRow2 = nameEl.classList.contains('is-row2')
              const endX = (isLeft ? 28 : -28) * getMu()
              const endClip = isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)'
              if (reduceMotion) {
                tl.to(nameEl, { opacity: 0, duration: 0.1 }, atTime)
              } else {
                tl.to(
                  nameEl,
                  {
                    x: endX,
                    clipPath: endClip,
                    opacity: 0,
                    duration: 0.15,
                    ease: 'power2.in'
                  },
                  atTime + (isRow2 ? 0.02 : 0)
                )
              }
            })
            const doneT = atTime + (reduceMotion ? 0.11 : 0.17)
            tl.set(slot, { opacity: 0 }, doneT)
            tl.call(() => setSlotVisible(slot, false), undefined, doneT)
          }
        }

        const transitionToMobileCluster = (nextIdx: number) => {
          if (nextIdx === activeClusterIdx) return
          const prevIdx = activeClusterIdx
          activeClusterIdx = nextIdx
          clusterAnimTl?.kill()

          bab5BranchSlots.forEach((slot, k) => {
            if (k + 1 !== prevIdx && k + 1 !== nextIdx) hideBranchSlotImmediate(slot)
          })
          if (prevIdx !== 0 && nextIdx !== 0 && bab5LeadCurtainWrapEl) {
            gsap.set(bab5LeadCurtainWrapEl, { opacity: 0 })
            setSlotVisible(bab5LeadCurtainWrapEl, false)
          }

          const tl = gsap.timeline({
            onComplete: () => {
              if (clusterAnimTl === tl) {
                clusterAnimTl = null
                if (activeClusterIdx !== desiredClusterIdx) {
                  transitionToMobileCluster(desiredClusterIdx)
                }
              }
            }
          })
          clusterAnimTl = tl

          if (prevIdx === 0) {
            if (bab5LeadCurtainRectEl && !reduceMotion) {
              tl.to(bab5LeadCurtainRectEl, { attr: { x: 760, width: 0 }, duration: 0.15, ease: 'power2.in' }, 0)
            }
            if (bab5LeadCurtainWrapEl) {
              const tHide = reduceMotion ? 0.1 : 0.15
              tl.set(bab5LeadCurtainWrapEl, { opacity: 0 }, tHide)
              tl.call(() => setSlotVisible(bab5LeadCurtainWrapEl, false), undefined, tHide)
            }
          } else if (bab5BranchSlots[prevIdx - 1]) {
            animateBranchDiscrete(tl, bab5BranchSlots[prevIdx - 1], 0, 'exit')
          }

          const isLeadTarget = nextIdx === 0
          const tOpen = reduceMotion ? 0.11 : 0.18
          if (!isLeadTarget && prevIdx > 0 && !reduceMotion) {
            if (bab5MaskTopGapEl && bab5MaskBotGapEl) {
              tl.set(bab5MaskTopGapEl, { attr: { y: 233, height: 0 } }, 0.02).set(
                bab5MaskBotGapEl,
                { attr: { y: 308, height: 0 } },
                0.02
              )
            }
            if (bab5MaskMidGapEl) {
              tl.to(bab5MaskMidGapEl, { attr: { y: 238, height: 74 }, duration: 0.14, ease: 'sine.inOut' }, 0.02).to(
                bab5MaskMidGapEl,
                { attr: { y: 250, height: 50 }, duration: 0.22, ease: 'power2.out' },
                tOpen
              )
            }
            if (bab5DrawPathEl) {
              tl.to(bab5DrawPathEl, { strokeWidth: 0.85, duration: 0.14, ease: 'sine.inOut' }, 0.02).to(
                bab5DrawPathEl,
                { strokeWidth: 1.5, duration: 0.22, ease: 'power2.out' },
                tOpen
              )
            }
            if (bab5BranchDotEl) {
              tl.to(bab5BranchDotEl, { attr: { r: 2.8 }, duration: 0.14, ease: 'sine.inOut' }, 0.02).to(
                bab5BranchDotEl,
                { attr: { r: 4 }, duration: 0.22, ease: 'power2.out' },
                tOpen
              )
            }
          } else {
            if (bab5MaskTopGapEl && bab5MaskMidGapEl && bab5MaskBotGapEl) {
              tl.to(
                bab5MaskTopGapEl,
                { attr: { y: 233, height: isLeadTarget ? 9 : 0 }, duration: 0.14, ease: 'power2.inOut' },
                0.03
              )
                .to(
                  bab5MaskBotGapEl,
                  { attr: { y: 308, height: isLeadTarget ? 9 : 0 }, duration: 0.14, ease: 'power2.inOut' },
                  0.03
                )
                .to(
                  bab5MaskMidGapEl,
                  { attr: { y: isLeadTarget ? 248 : 250, height: isLeadTarget ? 54 : 50 }, duration: 0.16, ease: 'power2.inOut' },
                  0.03
                )
            }
            if (bab5DrawPathEl) {
              tl.to(bab5DrawPathEl, { strokeWidth: 1.5, duration: 0.14, ease: 'power2.out' }, 0.03)
            }
            if (bab5BranchDotEl) {
              tl.to(bab5BranchDotEl, { attr: { r: isLeadTarget ? 0 : 4 }, duration: 0.14, ease: 'power2.out' }, 0.06)
            }
          }

          if (nextIdx === 0) {
            if (bab5LeadCurtainWrapEl) {
              tl.call(() => setSlotVisible(bab5LeadCurtainWrapEl, true), undefined, tOpen)
              tl.set(bab5LeadCurtainWrapEl, { opacity: 1 }, tOpen)
            }
            if (bab5LeadCurtainRectEl && !reduceMotion) {
              tl.fromTo(
                bab5LeadCurtainRectEl,
                { attr: { x: 760, width: 0 } },
                { attr: { x: 490, width: 540 }, duration: 0.22, ease: 'power3.out' },
                tOpen
              )
            }
          } else if (bab5BranchSlots[nextIdx - 1]) {
            animateBranchDiscrete(tl, bab5BranchSlots[nextIdx - 1], tOpen, 'enter')
          }
        }

        const stepMobileClusterQueue = () => {
          if (!clusterAnimTl && activeClusterIdx !== desiredClusterIdx) {
            transitionToMobileCluster(desiredClusterIdx)
          }
        }

        const bab5MainTl = gsap.timeline({
          onUpdate: () => {
            syncBab5UnifiedThread(bab5MainTl.time())
          },
          scrollTrigger: {
            trigger: '#bab5',
            start: 'top top',
            end: () => '+=' + Math.round(2.65 * getSvh()),
            scrub: true,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              syncBab5UnifiedThread(bab5MainTl.time())
              const p = self.progress
              if (p < ZONE_B_START) {
                resetToLeadForTitleZone()
              } else {
                const target = p < 0.44 ? 0 : p < 0.62 ? 1 : p < 0.8 ? 2 : 3
                desiredClusterIdx = target
                stepMobileClusterQueue()
              }
            },
            onUpdate: (self) => {
              const p = self.progress
              if (p < ZONE_B_START) {
                resetToLeadForTitleZone()
                return
              }
              const t1 = desiredClusterIdx >= 1 ? 0.415 : 0.44
              const t2 = desiredClusterIdx >= 2 ? 0.595 : 0.62
              const t3 = desiredClusterIdx >= 3 ? 0.775 : 0.8
              desiredClusterIdx = p < t1 ? 0 : p < t2 ? 1 : p < t3 ? 2 : 3
              stepMobileClusterQueue()
            }
          }
        })

        bab5MainTl.to({}, { duration: 0.015 })

        memberTitleLetters.forEach((l, i) => {
          const hollowEl = bab5HollowBaseEls[i]
          const waterFillEl = bab5WaterFillEls[i]
          const waterShapeEl = bab5WaterShapeEls[i]
          const outerEl = bab5HalfOuterEls[i]
          const innerEl = bab5HalfInnerEls[i]
          if (!hollowEl || !waterFillEl || !waterShapeEl || !outerEl || !innerEl) return

          const tStart = 0.015 + i * letterStep
          const tEmpty = tStart + drainDur
          const tCrackOut = tEmpty + 0.012
          const tCrackIn = tCrackOut + 0.022
          const tMelt = tCrackIn + 0.048
          const tJoin = tMelt + meltDur

          const outDx = reduceMotion ? 0 : -5.5
          const outDy = reduceMotion ? 0 : 4.2
          const outRot = reduceMotion ? 0 : -5.5
          const inDx = reduceMotion ? 0 : 5.5
          const inDy = reduceMotion ? 0 : -3.8
          const inRot = reduceMotion ? 0 : 8.5

          bab5MainTl
            .fromTo(hollowEl, { opacity: 0 }, { opacity: 1, duration: 0.014, ease: 'none', immediateRender: false }, tStart)
            .to(
              waterShapeEl,
              { morphSVG: { shape: l.waterEndD, precompile: waterPairs[i] }, duration: drainDur, ease: 'none', immediateRender: false },
              tStart
            )
            .fromTo(waterFillEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tEmpty)
            .fromTo(hollowEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tCrackOut)
            .fromTo(outerEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tCrackOut - 0.001)
            .fromTo(innerEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tCrackOut - 0.001)
            .fromTo(
              outerEl,
              { x: 0, y: 0, rotation: 0 },
              { x: outDx, y: outDy, rotation: outRot, duration: crackDur, ease: 'power2.out', immediateRender: false },
              tCrackOut
            )
            .fromTo(
              innerEl,
              { x: 0, y: 0, rotation: 0 },
              { x: inDx, y: inDy, rotation: inRot, duration: crackDur, ease: 'power2.out', immediateRender: false },
              tCrackIn
            )
            .fromTo(
              outerEl,
              { x: outDx, y: outDy, rotation: outRot },
              {
                morphSVG: { shape: l.flowOuterD, precompile: outerPairs[i] },
                x: 0,
                y: 0,
                rotation: 0,
                duration: meltDur,
                ease: 'power2.in',
                immediateRender: false
              },
              tMelt
            )
            .fromTo(
              innerEl,
              { x: inDx, y: inDy, rotation: inRot },
              {
                morphSVG: { shape: l.flowInnerD, precompile: innerPairs[i] },
                x: 0,
                y: 0,
                rotation: 0,
                duration: meltDur,
                ease: 'power2.in',
                immediateRender: false
              },
              tMelt
            )
            .fromTo(outerEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tJoin)
            .fromTo(innerEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tJoin)
        })

        bab5MainTl
          .fromTo(
            bab5DrawPathEl,
            { drawSVG: `0% ${memberDrawOrigEndPct}%`, strokeWidth: 5 },
            { drawSVG: `26% ${memberDrawDiagEndPct}%`, strokeWidth: 5, duration: 0.345, ease: 'sine.inOut', immediateRender: false },
            0.015
          )
          .fromTo(
            bab5DrawPathEl,
            { drawSVG: `26% ${memberDrawDiagEndPct}%`, strokeWidth: 5 },
            { drawSVG: `${memberDrawDiagEndPct}% ${memberDrawLeftTopPct}%`, strokeWidth: 2.8, duration: 0.36, ease: 'none', immediateRender: false },
            0.36
          )
          .fromTo(
            bab5DrawPathEl,
            { drawSVG: `${memberDrawDiagEndPct}% ${memberDrawLeftTopPct}%`, strokeWidth: 2.8 },
            { drawSVG: `${memberDrawTrunkTopPct}% 100%`, strokeWidth: 1.5, duration: 0.31, ease: 'power2.out', immediateRender: false },
            0.72
          )

        if (reduceMotion) {
          bab5MainTl.fromTo(
            bab5LeadLoremGroupEl,
            { opacity: 0 },
            { opacity: 1, duration: 0.001, immediateRender: false },
            tMorphLead
          )
          bab5LoremGlyphEls.forEach((el, j) => {
            const lg = memberLeadGlyphs[j]
            if (lg) gsap.set(el, { attr: { d: lg.targetAbsD }, fillOpacity: 0.78, strokeWidth: 0 })
          })
        } else {
          bab5MainTl.fromTo(
            bab5LeadLoremGroupEl,
            { opacity: 0 },
            { opacity: 1, duration: 0.001, immediateRender: false },
            tMorphLead - 0.001
          )
          bab5LoremGlyphEls.forEach((el, j) => {
            const lg = memberLeadGlyphs[j]
            if (!lg) return
            const tL = tMorphLead + j * 0.003
            bab5MainTl
              .fromTo(
                el,
                { fillOpacity: 0, strokeWidth: 1.8 },
                {
                  morphSVG: { shape: lg.targetAbsD, precompile: leadGlyphPairs[j] },
                  duration: 0.14,
                  ease: 'power2.inOut',
                  immediateRender: false
                },
                tL
              )
              .fromTo(
                el,
                { fillOpacity: 0, strokeWidth: 1.8 },
                { fillOpacity: 0.78, strokeWidth: 0, duration: 0.1, ease: 'power1.out', immediateRender: false },
                tL + 0.07
              )
          })
        }

        const tMaskLead = 0.86
        if (bab5MaskMidGapEl && bab5MaskTopGapEl && bab5MaskBotGapEl) {
          bab5MainTl
            .fromTo(
              bab5MaskMidGapEl,
              { attr: { y: 275, height: 0 } },
              { attr: { y: 248, height: 54 }, duration: 0.2, ease: 'power2.out', immediateRender: false },
              tMaskLead
            )
            .fromTo(
              bab5MaskTopGapEl,
              { attr: { y: 233, height: 0 } },
              { attr: { y: 233, height: 9 }, duration: 0.2, ease: 'power2.out', immediateRender: false },
              tMaskLead
            )
            .fromTo(
              bab5MaskBotGapEl,
              { attr: { y: 308, height: 0 } },
              { attr: { y: 308, height: 9 }, duration: 0.2, ease: 'power2.out', immediateRender: false },
              tMaskLead
            )
        }

        // Ruang scroll Zone B (Lead #1 -> g1 -> g2 -> g3 ditangani oleh trigger diskret threshold)
        bab5MainTl.to({}, { duration: 2.14 }, 1.06)

        syncBab5UnifiedThread(0)
        resetToLeadForTitleZone()

        // Exit parallax terpadu #bab5 -> #thankyou
        const bab5NextEl = q<HTMLElement>('#thankyou') ?? q<HTMLElement>('footer.end')
        if (bab5NextEl && !reduceMotion) {
          const bab5LeftExitEls = qAll<HTMLElement>('#bab5 .member-exit-box.is-left')
          const bab5RightExitEls = qAll<HTMLElement>('#bab5 .member-exit-box.is-right')
          const bab5ExitTl = gsap.timeline({
            scrollTrigger: {
              trigger: bab5NextEl,
              start: 'top bottom',
              end: 'top 20%',
              scrub: true,
              invalidateOnRefresh: true
            }
          })
          if (bab5LeftExitEls.length) {
            bab5ExitTl
              .fromTo(
                bab5LeftExitEls,
                { x: 0, y: 0 },
                {
                  x: () => -Math.round(32 * getMu()),
                  y: () => -Math.round(0.24 * getSvh()),
                  duration: 1,
                  ease: 'none',
                  force3D: true
                },
                0
              )
              .fromTo(bab5LeftExitEls, { opacity: 1 }, { opacity: 0, duration: 0.78, ease: 'sine.inOut' }, 0)
          }
          if (bab5RightExitEls.length) {
            bab5ExitTl
              .fromTo(
                bab5RightExitEls,
                { x: 0, y: 0 },
                {
                  x: () => Math.round(32 * getMu()),
                  y: () => -Math.round(0.24 * getSvh()),
                  duration: 1,
                  ease: 'none',
                  force3D: true
                },
                0
              )
              .fromTo(bab5RightExitEls, { opacity: 1 }, { opacity: 0, duration: 0.78, ease: 'sine.inOut' }, 0)
          }
          bab5ExitTl
            .fromTo(
              '#bab5 .bab5-line-svg',
              { y: 0, yPercent: -2.8846 },
              {
                y: () => -Math.round(0.22 * getSvh()),
                yPercent: -2.8846,
                duration: 1,
                ease: 'none',
                force3D: true
              },
              0
            )
            .fromTo('#bab5 .bab5-line-svg', { opacity: 1 }, { opacity: 0, duration: 0.9, ease: 'sine.inOut' }, 0)
        }
      }

      // ======================================================================
      // SECTION 8 & 9: THANK YOU + KEMBANG API + FOOTER PARALLAX
      // ======================================================================
      const thankYouEl = q<HTMLElement>('#thankyou')
      const thankYouTitleEl = thankYouEl?.querySelector('.thankyou-title') as HTMLElement | null
      const thankYouExitEl = thankYouEl?.querySelector('.thankyou-exit') as HTMLElement | null
      const tyFooterEl = q<HTMLElement>('footer.end')

      if (thankYouEl && thankYouTitleEl) {
        if (reduceMotion) {
          gsap.set(thankYouTitleEl, { opacity: 1, y: 0, scale: 1 })
        } else {
          const thankYouEnterTl = gsap.timeline({
            scrollTrigger: {
              trigger: thankYouEl,
              start: 'top 90%',
              end: 'top 38%',
              scrub: true,
              invalidateOnRefresh: true
            }
          })
          thankYouEnterTl
            .fromTo(thankYouTitleEl, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'sine.inOut' }, 0)
            .fromTo(
              thankYouTitleEl,
              { y: () => Math.round(48 * getMu()), scale: 0.94 },
              { y: 0, scale: 1, duration: 1, ease: 'power1.out', force3D: true },
              0
            )
        }

        if (tyFooterEl && !reduceMotion) {
          gsap.fromTo(
            tyFooterEl,
            { y: () => Math.round(28 * getMu()) },
            {
              y: 0,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: thankYouEl,
                start: 'bottom 92%',
                end: () => 'bottom ' + Math.round(getSvh() - tyFooterEl.offsetHeight * 0.94) + 'px',
                scrub: true,
                invalidateOnRefresh: true
              }
            }
          )
        }

        if (thankYouExitEl && tyFooterEl && !reduceMotion) {
          // Fase 1: turun tipis (batas bawah aman agar celah ke footer tampak singkat), Fase 2: meluncur naik ke atas & memudar hilang sebelum footer tiba
          const thankYouExitTl = gsap.timeline({
            scrollTrigger: {
              trigger: thankYouEl,
              start: 'top 34%',
              end: () => 'bottom ' + Math.round(getSvh() - tyFooterEl.offsetHeight * 0.92) + 'px',
              scrub: true,
              invalidateOnRefresh: true
            }
          })
          thankYouExitTl
            .fromTo(
              thankYouExitEl,
              { y: 0 },
              {
                y: () => Math.round(0.1 * getLvh()),
                duration: 0.34,
                ease: 'sine.out',
                force3D: true
              },
              0
            )
            .fromTo(
              thankYouExitEl,
              { y: () => Math.round(0.1 * getLvh()) },
              {
                y: () => -Math.round(0.32 * getSvh()),
                duration: 0.66,
                ease: 'power1.in',
                immediateRender: false,
                force3D: true
              },
              0.34
            )
            .fromTo(
              thankYouExitEl,
              { opacity: 1 },
              {
                opacity: 0,
                duration: 0.44,
                ease: 'power1.in',
                immediateRender: false
              },
              0.46
            )
        }

        const fireworksCanvasEl = options.thankYouFireworksEl.value
        if (fireworksCanvasEl) {
          const reduceFireworksMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
          const fireworks = createThankYouFireworks(fireworksCanvasEl, {
            getUiScale: () => Math.max(0.55, Math.min(getVw() / 430, getSvh() / 844) * 0.72),
            getViewportWidth: getVw,
            initialAlpha: 0
          })
          fireworks.resize(getVw(), getLvh())

          const winWithDebug = window as Window & {
            __elcioneFireworksDebug?: () => FireworksDebugState
          }
          if (import.meta.env.DEV) {
            winWithDebug.__elcioneFireworksDebug = () => fireworks.getDebugState()
          }

          const syncThankYouSafeRect = (force = false) => {
            if (!force && !fireworks.getDebugState().active) return
            const rect = thankYouTitleEl.getBoundingClientRect()
            fireworks.setSafeRect({
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height
            })
          }

          const syncFireworksEnvelope = (self: ScrollTrigger) => {
            if (reduceFireworksMotion.matches) {
              fireworks.stop()
              return
            }
            if (!fireworks.getDebugState().active && self.isActive) {
              syncThankYouSafeRect(true)
              fireworks.start({ burstNow: self.direction >= 0 })
            }
            const enterAlpha = gsap.utils.clamp(0, 1, self.progress / 0.18)
            const exitT = gsap.utils.clamp(0, 1, (self.progress - 0.72) / 0.28)
            const exitAlpha = Math.cos(exitT * Math.PI * 0.5)
            fireworks.setMasterAlpha(Math.min(enterAlpha, exitAlpha))
            fireworks.setSpawning(exitT < 0.58 && enterAlpha > 0.05)
            syncThankYouSafeRect(true)
          }

          let fireworksResizeTimer: number | null = null
          const handleFireworksResize = () => {
            if (fireworksResizeTimer !== null) window.clearTimeout(fireworksResizeTimer)
            fireworksResizeTimer = window.setTimeout(() => {
              fireworksResizeTimer = null
              fireworks.resize(getVw(), getLvh())
              syncThankYouSafeRect(false)
            }, 140)
          }
          window.addEventListener('resize', handleFireworksResize, { passive: true })

          ScrollTrigger.create({
            trigger: thankYouEl,
            start: 'top 86%',
            end: () =>
              'bottom ' +
              Math.round(getSvh() - (tyFooterEl?.offsetHeight || Math.round(280 * getMu())) * 0.92) +
              'px',
            invalidateOnRefresh: true,
            onEnter: syncFireworksEnvelope,
            onEnterBack: (self) => {
              if (reduceFireworksMotion.matches) return
              syncThankYouSafeRect(true)
              fireworks.start({ burstNow: false })
              syncFireworksEnvelope(self)
            },
            onUpdate: (self) => {
              if (self.isActive) syncFireworksEnvelope(self)
            },
            onLeave: () => fireworks.stop(),
            onLeaveBack: () => fireworks.stop(),
            onRefresh: (self) => {
              fireworks.resize(getVw(), getLvh())
              if (self.isActive && !reduceFireworksMotion.matches) {
                syncFireworksEnvelope(self)
              } else {
                fireworks.stop()
              }
            }
          })

          cleanups.push(() => {
            if (fireworksResizeTimer !== null) {
              window.clearTimeout(fireworksResizeTimer)
              fireworksResizeTimer = null
            }
            window.removeEventListener('resize', handleFireworksResize)
            if (import.meta.env.DEV) {
              delete winWithDebug.__elcioneFireworksDebug
            }
            fireworks.destroy()
          })
        }
      }
    }, root)
  }

  const onStableViewportChange = () => {
    if (!ctx) return
    ScrollTrigger.refresh()
  }

  return {
    isStoryLampOn,
    flippedCardIds,
    initTimelines,
    onStableViewportChange,
    cleanupTimelines,
    pullStoryLamp,
    onBab3CardPointerDown,
    onBab3CardPointerUp,
    onBab3CardClick,
    onBab3CardPointerEnter,
    onBab3CardPointerLeave,
    scrollToTop,
    scrollToPictures,
    scrollToStories,
    scrollToMember
  }
}
