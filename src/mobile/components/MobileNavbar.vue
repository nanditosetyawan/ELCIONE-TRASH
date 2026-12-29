<script setup lang="ts">
// ============================================================================
// SECTION: MOBILE NAVBAR, PARALLAX BURGER/DISC MORPH, & DRAWER SIDEBAR
// ============================================================================
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import gsap from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { loadTrackCovers, type Track } from '../../music/tracks'
import {
  burgerLines,
  chevronDownPath,
  closeLines,
  musicNotePath,
  pausePath,
  playPath,
  searchPath,
  shufflePath,
  skipBackPath,
  skipForwardPath
} from '../utils/mobileIcons'

gsap.registerPlugin(DrawSVGPlugin)

const props = defineProps<{
  isScrolled: boolean
  tracks: Track[]
  filteredTracks: Track[]
  searchQuery: string
  currentTrackId: number | null
  currentTrack: Track | null
  isPlaying: boolean
  isShuffle: boolean
}>()

const emit = defineEmits<{
  (e: 'nav-top'): void
  (e: 'nav-pictures'): void
  (e: 'nav-stories'): void
  (e: 'nav-member'): void
  (e: 'update:searchQuery', value: string): void
  (e: 'toggle-track', track: Track): void
  (e: 'skip-track', dir: -1 | 1): void
  (e: 'toggle-shuffle'): void
}>()

const brandChars = Array.from('ELCIONE')

const isSidebarOpen = ref(false)
const isMusicOpen = ref(false)
const musicPopoverStyle = ref<Record<string, string>>({})

const stageEl = ref<HTMLElement | null>(null)
const navBgEl = ref<HTMLElement | null>(null)
const brandBtnEl = ref<HTMLButtonElement | null>(null)
const brandCharEls = ref<HTMLElement[]>([])
const triggerBtnEl = ref<HTMLButtonElement | null>(null)
const burgerSvgEl = ref<SVGSVGElement | null>(null)
const burgerLineEls = ref<SVGPathElement[]>([])
const discWrapEl = ref<HTMLElement | null>(null)
const drawerEl = ref<HTMLElement | null>(null)
const closeBtnEl = ref<HTMLButtonElement | null>(null)
const musicToggleBtnEl = ref<HTMLButtonElement | null>(null)
const musicPopoverEl = ref<HTMLElement | null>(null)

const isDiscSpinning = computed(() => props.isPlaying && Boolean(props.currentTrack))

const showDisc = computed(
  () => props.isScrolled && props.isPlaying && Boolean(props.currentTrack) && !isSidebarOpen.value
)

const triggerAriaLabel = computed(() => {
  if (isSidebarOpen.value) return 'Tutup menu navigasi'
  if (showDisc.value) return 'Buka menu navigasi dan pemutar musik'
  return 'Buka menu navigasi'
})

let navTl: gsap.core.Timeline | null = null
let discTl: gsap.core.Timeline | null = null
let stageResizeObserver: ResizeObserver | null = null
let savedHtmlOverflow = ''
let savedHtmlOverscroll = ''
let isScrollLocked = false
let lastStageWidth = 0
let navCollapseProg = 0

const smin = (a: number, b: number, k = 0.14): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

const applyNavCollapseFrame = (p: number, W: number) => {
  const bg = navBgEl.value
  const trig = triggerBtnEl.value
  if (!bg || !trig) return
  const clampedP = Math.max(0, Math.min(1, p))
  navCollapseProg = clampedP
  const maxRightX = Math.max(0, W - 48)
  const trigX = maxRightX * (1 - clampedP)
  const bgX = maxRightX * smin(0.2 * clampedP, 1 - clampedP, 0.14)
  const bgRight = trigX + 44 + 4 * (1 - clampedP)
  const bgW = Math.max(44, bgRight - bgX)
  const bgH = 44 + 8 * (1 - clampedP)
  const bgY = 4 * clampedP
  gsap.set(trig, { x: trigX })
  gsap.set(bg, { x: bgX, y: bgY, width: bgW, height: bgH })
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const getStageWidth = () => {
  const measured = stageEl.value?.clientWidth
  if (measured && measured > 0) return measured
  return Math.max(240, (document.documentElement.clientWidth || window.innerWidth) - 28)
}

const getBurgerLineEls = (): SVGPathElement[] => {
  if (burgerLineEls.value.length > 0) return burgerLineEls.value
  if (!burgerSvgEl.value) return []
  return Array.from(burgerSvgEl.value.querySelectorAll('.mobile-burger-line'))
}

const getBrandChars = (): HTMLElement[] => {
  if (brandCharEls.value.length > 0) return brandCharEls.value
  if (!brandBtnEl.value) return []
  return Array.from(brandBtnEl.value.querySelectorAll('.mobile-brand-ch'))
}

const setNavIdleLayout = () => {
  const W = getStageWidth()
  lastStageWidth = W
  const bg = navBgEl.value
  const trig = triggerBtnEl.value
  const chars = getBrandChars()
  const lines = getBurgerLineEls()
  const burgerSvg = burgerSvgEl.value
  const disc = discWrapEl.value

  if (!bg || !trig) return

  if (props.isScrolled) {
    applyNavCollapseFrame(1, W)
    gsap.set(trig, { color: '#1b1712' })
    gsap.set(bg, {
      opacity: showDisc.value ? 0 : 1,
      backgroundColor: 'rgba(255, 252, 246, 0.56)',
      borderColor: 'rgba(255, 255, 255, 0.58)',
      boxShadow:
        '0 8px 24px rgba(23, 20, 15, 0.18), 0 0 0 1px rgba(43, 38, 32, 0.10), inset 0 1.5px 1px rgba(255, 255, 255, 0.72), inset 0 -1px 1px rgba(43, 38, 32, 0.08)'
    })
    if (chars.length) {
      gsap.set(chars, { opacity: 0, x: -4, scaleX: 0.5 })
    }
  } else {
    applyNavCollapseFrame(0, W)
    gsap.set(trig, { color: '#ffffff' })
    gsap.set(bg, {
      opacity: 1,
      backgroundColor: 'rgba(24, 21, 17, 0.34)',
      borderColor: 'rgba(255, 255, 255, 0.26)',
      boxShadow:
        '0 8px 26px rgba(0, 0, 0, 0.24), inset 0 1px 0.5px rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.08)'
    })
    if (chars.length) {
      gsap.set(chars, { opacity: 1, x: 0, scaleX: 1 })
    }
  }

  if (showDisc.value) {
    if (burgerSvg) gsap.set(burgerSvg, { opacity: 0 })
    if (lines.length) gsap.set(lines, { drawSVG: '50% 50%' })
    if (disc) gsap.set(disc, { opacity: 1, scale: 1 })
  } else {
    if (disc) gsap.set(disc, { opacity: 0, scale: 0.45 })
    if (burgerSvg) gsap.set(burgerSvg, { opacity: 1 })
    if (lines.length) gsap.set(lines, { drawSVG: '0% 100%' })
  }
}

const animateScrollTransition = (toScrolled: boolean) => {
  const W = getStageWidth()
  lastStageWidth = W
  const bg = navBgEl.value
  const trig = triggerBtnEl.value
  const chars = getBrandChars()
  const lines = getBurgerLineEls()
  const burgerSvg = burgerSvgEl.value
  const disc = discWrapEl.value
  if (!bg || !trig) return

  navTl?.kill()
  discTl?.kill()
  discTl = null

  if (prefersReducedMotion()) {
    setNavIdleLayout()
    return
  }

  const discCurrentlyShown = Boolean(disc && Number(gsap.getProperty(disc, 'opacity')) > 0.15)

  const tl = gsap.timeline({
    onComplete: () => {
      if (navTl === tl) {
        navTl = null
        setNavIdleLayout()
      }
    }
  })
  navTl = tl

  if (toScrolled) {
    // 1. ELCIONE disappears right-to-left (reverse typing without cursor)
    if (chars.length) {
      tl.to(
        chars,
        {
          opacity: 0,
          x: -4,
          scaleX: 0.45,
          duration: 0.14,
          stagger: { each: 0.024, from: 'end' },
          ease: 'power2.in'
        },
        0
      )
    }

    // 2. Non-colliding 20% left-edge glide toward leftward-moving burger
    const proxy = { p: navCollapseProg }
    tl.to(
      proxy,
      {
        p: 1,
        duration: 0.52,
        ease: 'power2.inOut',
        onUpdate: () => applyNavCollapseFrame(proxy.p, W)
      },
      0.05
    )

    tl.to(
      bg,
      {
        backgroundColor: 'rgba(255, 252, 246, 0.56)',
        borderColor: 'rgba(255, 255, 255, 0.58)',
        boxShadow:
          '0 8px 24px rgba(23, 20, 15, 0.18), 0 0 0 1px rgba(43, 38, 32, 0.10), inset 0 1.5px 1px rgba(255, 255, 255, 0.72), inset 0 -1px 1px rgba(43, 38, 32, 0.08)',
        duration: 0.38,
        ease: 'power2.out'
      },
      0.08
    )
    tl.to(
      trig,
      {
        color: '#1b1712',
        duration: 0.32,
        ease: 'power2.out'
      },
      0.12
    )

    if (showDisc.value) {
      if (lines.length) {
        tl.to(lines, { drawSVG: '50% 50%', duration: 0.18, ease: 'power2.in' }, 0.32)
      }
      if (burgerSvg) {
        tl.to(burgerSvg, { opacity: 0, duration: 0.14, ease: 'power1.in' }, 0.34)
      }
      tl.to(bg, { opacity: 0, duration: 0.22, ease: 'power2.out' }, 0.38)
      if (disc) {
        tl.fromTo(
          disc,
          { opacity: 0, scale: 0.45 },
          { opacity: 1, scale: 1, duration: 0.26, ease: 'back.out(1.6)' },
          0.40
        )
      }
    }
  } else {
    // Transitioning back to Row 1 (even if currently showing spinning disc)
    if (discCurrentlyShown || showDisc.value) {
      if (disc) {
        tl.to(disc, { opacity: 0, scale: 0.35, duration: 0.16, ease: 'power2.in' }, 0)
      }
    }

    // Morph disc back into menu-double-small stroke lines outward from center (50% 50% -> 0% 100%)
    if (burgerSvg) {
      tl.set(burgerSvg, { opacity: 1 }, discCurrentlyShown ? 0.08 : 0)
    }
    if (lines.length) {
      if (discCurrentlyShown) {
        tl.fromTo(
          lines,
          { drawSVG: '50% 50%' },
          { drawSVG: '0% 100%', duration: 0.32, ease: 'power2.out' },
          0.08
        )
      } else {
        tl.to(lines, { drawSVG: '0% 100%', duration: 0.2, ease: 'power2.out' }, 0)
      }
    }

    // Fade nav-bg back in and expand symmetrically via the same collapse curve
    tl.to(
      bg,
      {
        opacity: 1,
        duration: 0.16,
        ease: 'power1.out'
      },
      0
    )

    const proxy = { p: navCollapseProg }
    tl.to(
      proxy,
      {
        p: 0,
        duration: 0.52,
        ease: 'power2.inOut',
        onUpdate: () => applyNavCollapseFrame(proxy.p, W)
      },
      0.04
    )

    tl.to(
      bg,
      {
        backgroundColor: 'rgba(24, 21, 17, 0.34)',
        borderColor: 'rgba(255, 255, 255, 0.26)',
        boxShadow:
          '0 8px 26px rgba(0, 0, 0, 0.24), inset 0 1px 0.5px rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.08)',
        duration: 0.44,
        ease: 'power2.out'
      },
      0.08
    )
    tl.to(
      trig,
      {
        color: '#ffffff',
        duration: 0.34,
        ease: 'power2.out'
      },
      0.1
    )

    if (chars.length) {
      tl.fromTo(
        chars,
        { opacity: 0, x: -4, scaleX: 0.55 },
        {
          opacity: 1,
          x: 0,
          scaleX: 1,
          duration: 0.18,
          stagger: { each: 0.028, from: 'start' },
          ease: 'power2.out'
        },
        0.24
      )
    }
  }
}

const animateDiscToggle = (nextShowDisc: boolean) => {
  if (navTl?.isActive() || !props.isScrolled) return
  const bg = navBgEl.value
  const burgerSvg = burgerSvgEl.value
  const lines = getBurgerLineEls()
  const disc = discWrapEl.value
  if (!bg || !disc) return

  discTl?.kill()

  if (prefersReducedMotion()) {
    setNavIdleLayout()
    return
  }

  const tl = gsap.timeline({
    onComplete: () => {
      if (discTl === tl) {
        discTl = null
        setNavIdleLayout()
      }
    }
  })
  discTl = tl

  if (nextShowDisc) {
    if (lines.length) {
      tl.to(lines, { drawSVG: '50% 50%', duration: 0.18, ease: 'power2.in' }, 0)
    }
    if (burgerSvg) {
      tl.to(burgerSvg, { opacity: 0, duration: 0.14, ease: 'power1.in' }, 0.04)
    }
    tl.to(bg, { opacity: 0, duration: 0.24, ease: 'power2.out' }, 0.04)
    tl.fromTo(
      disc,
      { opacity: 0, scale: 0.45 },
      { opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(1.6)' },
      0.08
    )
  } else {
    tl.to(disc, { opacity: 0, scale: 0.45, duration: 0.16, ease: 'power2.in' }, 0)
    tl.to(bg, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0.04)
    if (burgerSvg) {
      tl.set(burgerSvg, { opacity: 1 }, 0.06)
    }
    if (lines.length) {
      tl.fromTo(
        lines,
        { drawSVG: '50% 50%' },
        { drawSVG: '0% 100%', duration: 0.26, ease: 'power2.out' },
        0.08
      )
    }
  }
}

const lockScroll = () => {
  if (isScrollLocked) return
  const docEl = document.documentElement
  savedHtmlOverflow = docEl.style.overflow
  savedHtmlOverscroll = docEl.style.overscrollBehavior
  docEl.style.overflow = 'hidden'
  docEl.style.overscrollBehavior = 'contain'
  isScrollLocked = true
}

const unlockScroll = () => {
  if (!isScrollLocked) return
  const docEl = document.documentElement
  docEl.style.overflow = savedHtmlOverflow
  docEl.style.overscrollBehavior = savedHtmlOverscroll
  isScrollLocked = false
}

const updateMusicPopoverPosition = () => {
  const btn = musicToggleBtnEl.value
  if (!btn) return
  const rect = btn.getBoundingClientRect()
  const vw = document.documentElement.clientWidth || window.innerWidth
  const vh = window.innerHeight
  const vvH = window.visualViewport?.height ?? vh
  const popW = Math.min(vw - 24, 340)
  const clampedLeft = Math.max(12, Math.min(rect.left + 16, vw - popW - 12))
  const bottomPx = Math.max(12, vh - rect.top + 10)
  const topClearance = 12
  const maxH = Math.min(
    360,
    Math.max(180, Math.min(rect.top - 10 - topClearance, vvH - 24))
  )
  musicPopoverStyle.value = {
    '--pop-left': `${Math.round(clampedLeft)}px`,
    '--pop-bottom': `${Math.round(bottomPx)}px`,
    '--pop-max-h': `${Math.round(maxH)}px`
  }
}

const openSidebar = () => {
  if (isSidebarOpen.value) return
  isSidebarOpen.value = true
  lockScroll()
  void nextTick(() => {
    closeBtnEl.value?.focus({ preventScroll: true })
  })
}

const closeSidebar = (options: { restoreFocus?: boolean } = {}) => {
  isMusicOpen.value = false
  if (!isSidebarOpen.value) {
    unlockScroll()
    return
  }
  isSidebarOpen.value = false
  unlockScroll()
  if (options.restoreFocus) {
    void nextTick(() => {
      triggerBtnEl.value?.focus({ preventScroll: true })
    })
  }
}

const handleBrandClick = () => {
  if (props.isScrolled) return
  emit('nav-top')
}

const handleNavClick = (target: 'nav-top' | 'nav-pictures' | 'nav-stories' | 'nav-member') => {
  closeSidebar({ restoreFocus: false })
  switch (target) {
    case 'nav-top':
      emit('nav-top')
      break
    case 'nav-pictures':
      emit('nav-pictures')
      break
    case 'nav-stories':
      emit('nav-stories')
      break
    case 'nav-member':
      emit('nav-member')
      break
  }
}

const toggleMusicPopover = () => {
  const next = !isMusicOpen.value
  isMusicOpen.value = next
  if (next) {
    loadTrackCovers()
    updateMusicPopoverPosition()
    void nextTick(() => {
      updateMusicPopoverPosition()
    })
  }
}

const onSearchInput = (e: Event) => {
  const input = e.target as HTMLInputElement | null
  emit('update:searchQuery', input?.value ?? '')
}

const getFocusableElements = (): HTMLElement[] => {
  const containers: HTMLElement[] = []
  if (drawerEl.value) containers.push(drawerEl.value)
  if (isMusicOpen.value && musicPopoverEl.value) containers.push(musicPopoverEl.value)
  if (containers.length === 0) return []
  const candidates = containers.flatMap((container) =>
    Array.from(
      container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      )
    )
  )
  return candidates.filter((el) => {
    if (el.closest('[inert]')) return false
    const style = window.getComputedStyle(el)
    return style.display !== 'none' && style.visibility !== 'hidden'
  })
}

const handleDrawerKeydown = (e: KeyboardEvent) => {
  if (!isSidebarOpen.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    if (isMusicOpen.value) {
      isMusicOpen.value = false
      void nextTick(() => {
        musicToggleBtnEl.value?.focus({ preventScroll: true })
      })
    } else {
      closeSidebar({ restoreFocus: true })
    }
    return
  }
  if (e.key === 'Tab') {
    const focusables = getFocusableElements()
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const active = document.activeElement
    const insideAllowed =
      Boolean(drawerEl.value?.contains(active)) ||
      (isMusicOpen.value && Boolean(musicPopoverEl.value?.contains(active)))
    if (e.shiftKey) {
      if (active === first || !insideAllowed) {
        e.preventDefault()
        last.focus()
      }
    } else if (active === last || !insideAllowed) {
      e.preventDefault()
      first.focus()
    }
  }
}

const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return
  if (isMusicOpen.value) {
    e.preventDefault()
    isMusicOpen.value = false
    void nextTick(() => {
      musicToggleBtnEl.value?.focus({ preventScroll: true })
    })
    return
  }
  if (isSidebarOpen.value) {
    e.preventDefault()
    closeSidebar({ restoreFocus: true })
  }
}

const handleDocumentPointerDown = (e: PointerEvent) => {
  if (!isMusicOpen.value) return
  const target = e.target as Node | null
  if (!target) return
  if (musicPopoverEl.value?.contains(target) || musicToggleBtnEl.value?.contains(target)) {
    return
  }
  isMusicOpen.value = false
}

const attachPopoverListeners = () => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
  window.addEventListener('resize', updateMusicPopoverPosition)
  window.visualViewport?.addEventListener('resize', updateMusicPopoverPosition)
  drawerEl.value?.addEventListener('scroll', updateMusicPopoverPosition, { passive: true })
}

const detachPopoverListeners = () => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
  window.removeEventListener('resize', updateMusicPopoverPosition)
  window.visualViewport?.removeEventListener('resize', updateMusicPopoverPosition)
  drawerEl.value?.removeEventListener('scroll', updateMusicPopoverPosition)
}

watch(isMusicOpen, (open) => {
  if (open) {
    attachPopoverListeners()
  } else {
    detachPopoverListeners()
  }
})

watch(
  () => props.isScrolled,
  (nextScrolled, prevScrolled) => {
    if (nextScrolled === prevScrolled) return
    animateScrollTransition(nextScrolled)
  }
)

watch(showDisc, (nextShowDisc, prevShowDisc) => {
  if (nextShowDisc === prevShowDisc) return
  animateDiscToggle(nextShowDisc)
})

onMounted(() => {
  setNavIdleLayout()
  window.addEventListener('keydown', handleGlobalKeydown)

  if (stageEl.value && typeof ResizeObserver !== 'undefined') {
    stageResizeObserver = new ResizeObserver(() => {
      const nextW = getStageWidth()
      if (Math.abs(nextW - lastStageWidth) > 1 && !navTl?.isActive()) {
        setNavIdleLayout()
      }
    })
    stageResizeObserver.observe(stageEl.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
  detachPopoverListeners()
  stageResizeObserver?.disconnect()
  stageResizeObserver = null
  navTl?.kill()
  navTl = null
  discTl?.kill()
  discTl = null
  unlockScroll()
})
</script>

<template>
  <header class="mobile-nav-root" :class="{ 'is-sidebar-open': isSidebarOpen }">
    <div
      ref="stageEl"
      class="mobile-nav-stage"
      :inert="isSidebarOpen || undefined"
      :aria-hidden="isSidebarOpen ? 'true' : undefined"
    >
      <div ref="navBgEl" class="mobile-nav-bg" aria-hidden="true"></div>

      <button
        ref="brandBtnEl"
        type="button"
        class="mobile-brand-btn"
        :class="{ 'is-hidden': isScrolled }"
        :disabled="isScrolled"
        :tabindex="isScrolled || isSidebarOpen ? -1 : 0"
        :aria-hidden="isScrolled ? 'true' : undefined"
        aria-label="ELCIONE, kembali ke atas"
        @click="handleBrandClick"
      >
        <span
          v-for="(ch, ci) in brandChars"
          :key="ci"
          ref="brandCharEls"
          class="mobile-brand-ch"
        >{{ ch }}</span>
      </button>

      <button
        ref="triggerBtnEl"
        type="button"
        class="mobile-trigger"
        :class="{ 'is-scrolled': isScrolled, 'is-disc': showDisc }"
        :aria-label="triggerAriaLabel"
        :aria-expanded="isSidebarOpen"
        aria-controls="mobile-sidebar-drawer"
        :tabindex="isSidebarOpen ? -1 : 0"
        @click="openSidebar"
      >
        <svg
          ref="burgerSvgEl"
          class="mobile-burger-svg"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            v-for="(d, bi) in burgerLines"
            :key="bi"
            ref="burgerLineEls"
            class="mobile-burger-line"
            :d="d"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>

        <span
          ref="discWrapEl"
          class="mobile-disc-wrap"
          aria-hidden="true"
          data-media-guard="mobile-disc"
        >
          <span class="mobile-disc-spin" :class="{ 'is-spinning': isDiscSpinning }">
            <img
              v-if="currentTrack?.cover"
              :src="currentTrack.cover"
              alt=""
              class="mobile-disc-img"
              loading="lazy"
              decoding="async"
              draggable="false"
              referrerpolicy="no-referrer"
              data-nosnippet
              data-media-noindex="true"
            />
            <span v-else class="mobile-disc-fallback">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  :d="musicNotePath"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
          </span>
        </span>
      </button>
    </div>

    <div
      class="mobile-sidebar-backdrop"
      :class="{ 'is-open': isSidebarOpen }"
      aria-hidden="true"
      @click="closeSidebar({ restoreFocus: true })"
      @touchmove.prevent
    ></div>

    <aside
      id="mobile-sidebar-drawer"
      ref="drawerEl"
      class="mobile-sidebar"
      :class="{ 'is-open': isSidebarOpen }"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi ELCIONE"
      :aria-hidden="!isSidebarOpen ? 'true' : undefined"
      :inert="!isSidebarOpen || undefined"
      @keydown="handleDrawerKeydown"
    >
      <div class="mobile-sidebar-header">
        <button
          type="button"
          class="mobile-sidebar-brand"
          aria-label="ELCIONE, kembali ke atas"
          @click="handleNavClick('nav-top')"
        >
          ELCIONE
        </button>
        <button
          ref="closeBtnEl"
          type="button"
          class="mobile-sidebar-close"
          aria-label="Tutup menu"
          @click="closeSidebar({ restoreFocus: true })"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              v-for="(d, ci) in closeLines"
              :key="ci"
              :d="d"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <nav class="mobile-sidebar-nav" aria-label="Menu bagian halaman">
        <button type="button" class="mobile-sidebar-link" @click="handleNavClick('nav-pictures')">
          Pictures
        </button>
        <button type="button" class="mobile-sidebar-link" @click="handleNavClick('nav-stories')">
          Stories
        </button>
        <button type="button" class="mobile-sidebar-link" @click="handleNavClick('nav-member')">
          Our Member
        </button>
      </nav>

      <div class="mobile-sidebar-music">
        <button
          ref="musicToggleBtnEl"
          type="button"
          class="mobile-music-toggle"
          :class="{ 'is-open': isMusicOpen, 'is-playing': isPlaying && Boolean(currentTrack) }"
          aria-haspopup="dialog"
          :aria-expanded="isMusicOpen"
          aria-controls="mobile-music-popover"
          @click="toggleMusicPopover"
        >
          <span class="mobile-music-toggle-left">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                :d="musicNotePath"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>Music</span>
          </span>
          <svg
            class="mobile-music-chevron"
            :class="{ 'is-rotated': isMusicOpen }"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              :d="chevronDownPath"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </aside>

    <div
      id="mobile-music-popover"
      ref="musicPopoverEl"
      class="mobile-music-popover"
      :class="{ 'is-open': isMusicOpen }"
      role="dialog"
      aria-modal="false"
      aria-label="Daftar musik ELCIONE"
      :aria-hidden="!isMusicOpen ? 'true' : undefined"
      :inert="!isMusicOpen || undefined"
      :style="musicPopoverStyle"
      @keydown="handleDrawerKeydown"
    >
      <label class="sr-only" for="mobile-music-search">Cari lagu</label>
      <div class="music-search-wrap">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            :d="searchPath"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <input
          id="mobile-music-search"
          :value="searchQuery"
          type="search"
          class="music-search"
          placeholder="Cari lagu..."
          @input="onSearchInput"
        />
      </div>

      <div class="music-toolbar">
        <span class="music-total">Total Music: {{ filteredTracks.length }}</span>
        <button
          type="button"
          class="shuffle-btn"
          :class="{ 'is-active': isShuffle }"
          :aria-label="isShuffle ? 'Matikan acak lagu' : 'Acak lagu'"
          :aria-pressed="isShuffle"
          @click="emit('toggle-shuffle')"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              :d="shufflePath"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <ul v-if="filteredTracks.length > 0" class="music-list">
        <li
          v-for="track in filteredTracks"
          :key="track.id"
          class="music-item"
          :class="{ 'is-active': currentTrackId === track.id }"
        >
          <div
            class="track-cover"
            :class="{
              'is-circle': currentTrackId === track.id && isPlaying,
              'is-spinning': currentTrackId === track.id && isPlaying
            }"
          >
            <img
              v-if="track.cover"
              :src="track.cover"
              :alt="track.title"
              loading="lazy"
              decoding="async"
              draggable="false"
              referrerpolicy="no-referrer"
              data-nosnippet
              data-media-noindex="true"
            />
            <svg
              v-else
              class="track-cover-fallback"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                :d="musicNotePath"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>

          <div class="track-meta">
            <div class="track-title">{{ track.title }}</div>
            <div class="track-artist">{{ track.artist }}</div>
          </div>

          <div class="track-controls">
            <template v-if="currentTrackId === track.id">
              <button
                type="button"
                class="mini-ctrl-btn"
                aria-label="Lagu sebelumnya"
                @click="emit('skip-track', -1)"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    :d="skipBackPath"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                class="mini-ctrl-btn is-primary"
                :aria-label="isPlaying ? 'Jeda lagu' : 'Putar lagu'"
                @click="emit('toggle-track', track)"
              >
                <svg
                  v-if="isPlaying"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    :d="pausePath"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <svg
                  v-else
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    :d="playPath"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                class="mini-ctrl-btn"
                aria-label="Lagu berikutnya"
                @click="emit('skip-track', 1)"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    :d="skipForwardPath"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </template>
            <button
              v-else
              type="button"
              class="mini-ctrl-btn is-primary"
              :aria-label="'Putar ' + track.title"
              @click="emit('toggle-track', track)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  :d="playPath"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
          </div>
        </li>
      </ul>

      <div v-else class="music-empty">
        <p class="music-empty-text">Lagu tidak ditemukan</p>
        <button
          v-if="searchQuery.trim().length > 0"
          type="button"
          class="music-reset-btn"
          @click="emit('update:searchQuery', '')"
        >
          Tampilkan semua lagu
        </button>
      </div>
    </div>
  </header>
</template>
