<script setup lang="ts">
// ============================================================================
// SECTION: IMPORT KOMPONEN, UTILITAS MOBILE, & DATA MODULAR PROYEK
// ============================================================================
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import MobileNavbar from './components/MobileNavbar.vue'
import './styles/mobile.css'
import { registerMobileFonts } from './utils/mobileFonts'
import {
  createMobileViewportController,
  type MobileViewportController
} from './utils/mobileViewport'
import { pausePath, playPath } from './utils/mobileIcons'
import { attachMobileMediaGuard } from './composables/useMobileMediaGuard'
import { useMobileAudio } from './composables/useMobileAudio'
import {
  useMobileTimelines,
  type MobileIntroPhotoSpec,
  type MobileStoryClusterItem,
  type MobileVideoState
} from './composables/useMobileTimelines'
import { storyLeadLetters, storyFinalS } from '../stories/letters'
import { storyClusters, buildPiguraData } from '../stories/pigura'
import { storyCaptions } from '../stories/captions'
import { bab4VideoList } from '../videos/list'
import { videoTitleLetters } from '../videos/letters'
import {
  memberTitleLetters,
  memberUnifiedThreadFullD,
  memberLeadGlyphs,
  memberLeadName,
  memberBranchGroups,
  memberDrawPathExtendedD
} from '../member/data'

const baseUrl = import.meta.env.BASE_URL

// ============================================================================
// SECTION: STATE REAKTIF NAVBAR MOBILE & PEMUTAR MUSIK / AMBIENCE
// ============================================================================
const mobileRootEl = ref<HTMLElement | null>(null)
const thankYouFireworksEl = ref<HTMLCanvasElement | null>(null)
const isScrolled = ref(false)

const bab4Videos = bab4VideoList

const videoStates = reactive<Record<string, MobileVideoState>>(
  Object.fromEntries(
    bab4Videos.map((v) => [
      v.id,
      { isPlaying: false, currentTime: 0, duration: 0, controlsVisible: false, isScrubbing: false }
    ])
  )
)
const videoActivated = reactive<Record<string, boolean>>({})

const {
  tracks,
  isPlaying,
  currentTrackId,
  currentTrack,
  isShuffle,
  searchQuery,
  filteredTracks,
  isAmbiencePlaying,
  audioNeedsUnlock,
  syncNavbarMusicVolume,
  toggleAmbience,
  toggleTrackPlay,
  skipTrack,
  unlockAudioGesture,
  reportVideoAudioBlocked,
  unlockAndResumeAudio,
  cleanupAudio
} = useMobileAudio(() => Object.values(videoStates).some((s) => s.isPlaying))

// ============================================================================
// SECTION: DATA HALAMAN INTRO, PICTURES, GALERI 3D, & OUR STORIES
// ============================================================================
const introHiText = 'Hey everyone.'
const introDescText =
  'A quiet archive of days we shared, small frames, familiar voices, and light worth keeping. Every ordinary afternoon lives on here, kept inside small prints and steady light.'

const introHiWords = introHiText.split(' ').map((word, wi, arr) => ({
  key: `hiw-${wi}`,
  chars: Array.from(word + (wi < arr.length - 1 ? '\u00A0' : ''))
}))
const introDescWords = introDescText.split(' ').map((word, wi, arr) => ({
  key: `w-${wi}`,
  chars: Array.from(word + (wi < arr.length - 1 ? '\u00A0' : ''))
}))

const introStackPhotos: MobileIntroPhotoSpec[] = [
  { id: 'ip1', src: `${baseUrl}photos/02-intro/intro-01.jpg`, tilt: -3 },
  { id: 'ip2', src: `${baseUrl}photos/02-intro/intro-02.jpg`, tilt: 2.5 },
  { id: 'ip3', src: `${baseUrl}photos/02-intro/intro-03.jpg`, tilt: -1 },
  { id: 'ip4', src: `${baseUrl}photos/02-intro/intro-04.jpg`, tilt: 3.5 }
]

const stampLines = ['ordinary days,', 'laughter we keep']
const bab3StampLines = ['into the dark,', 'still laughing']

const bab3CardsData: Array<{ id: string; cls: string; src: string; ratio: string; note: string }> = [
  {
    id: 'c1',
    cls: 'c1',
    src: `${baseUrl}photos/04-gallery-cards/card-01.jpg`,
    ratio: '16 / 10',
    note: 'Lorong kelas jam istirahat, tawa yang selalu bikin lupa waktu.'
  },
  {
    id: 'c2',
    cls: 'c2',
    src: `${baseUrl}photos/04-gallery-cards/card-02.jpg`,
    ratio: '3 / 4',
    note: 'Gerbang sekolah sore itu, langkah pelan sebelum pulang sendiri.'
  },
  {
    id: 'c3',
    cls: 'c3',
    src: `${baseUrl}photos/04-gallery-cards/card-03.jpg`,
    ratio: '4 / 3',
    note: 'Meja kayu penuh coretan, tempat obrolan receh tak ada habisnya.'
  },
  {
    id: 'c4',
    cls: 'c4',
    src: `${baseUrl}photos/04-gallery-cards/card-04.jpg`,
    ratio: '16 / 9',
    note: 'Tangga belakang yang hangat, duduk lama sambil menunggu hujan.'
  },
  {
    id: 'c5',
    cls: 'c5',
    src: `${baseUrl}photos/04-gallery-cards/card-05.jpg`,
    ratio: '4 / 3',
    note: 'Tengah lapangan siang terik, tetap kumpul demi satu cerita lucu.'
  },
  {
    id: 'c6',
    cls: 'c6',
    src: `${baseUrl}photos/04-gallery-cards/card-06.jpg`,
    ratio: '16 / 10',
    note: 'Sore terakhir di halaman, semua masih tertawa seperti biasa.'
  }
]

const storyClusterList: MobileStoryClusterItem[] = storyClusters.map((c) => ({
  clusterId: c.clusterId,
  cx: c.cx,
  cy: c.cy,
  piguras: c.piguras.map((p) => buildPiguraData(p))
}))

// ============================================================================
// SECTION: STATE & KONTROL PEMUTAR VIDEO STACKED CARDS (BAB 4 MOBILE)
// ============================================================================
const fullscreenVideoId = ref<string | null>(null)
const videoElMap = new Map<string, HTMLVideoElement>()
const playerElMap = new Map<string, HTMLElement>()
const videoIdleTimers = new Map<string, number>()

type WebkitFullscreenVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void
  webkitExitFullscreen?: () => void
  webkitDisplayingFullscreen?: boolean
}

const setVideoEl = (id: string, el: unknown) => {
  if (el instanceof HTMLVideoElement) videoElMap.set(id, el)
  else videoElMap.delete(id)
}

const setPlayerEl = (id: string, el: unknown) => {
  if (el instanceof HTMLElement) playerElMap.set(id, el)
  else playerElMap.delete(id)
}

const clearVideoIdleTimer = (id: string) => {
  const timer = videoIdleTimers.get(id)
  if (timer !== undefined) {
    window.clearTimeout(timer)
    videoIdleTimers.delete(id)
  }
}

const scheduleVideoIdleHide = (id: string) => {
  clearVideoIdleTimer(id)
  const st = videoStates[id]
  if (!st || st.isScrubbing) return
  const timer = window.setTimeout(() => {
    videoIdleTimers.delete(id)
    if (!st.isScrubbing) {
      st.controlsVisible = false
    }
  }, 4000)
  videoIdleTimers.set(id, timer)
}

const revealVideoControls = (id: string, e?: PointerEvent) => {
  if (e && e.pointerType === 'touch') return
  const st = videoStates[id]
  if (!st || (!st.isPlaying && fullscreenVideoId.value !== id)) return
  st.controlsVisible = true
  scheduleVideoIdleHide(id)
}

const hideVideoControlsOnLeave = (id: string, e?: PointerEvent) => {
  if (e && e.pointerType === 'touch') return
  const st = videoStates[id]
  if (!st || st.isScrubbing || fullscreenVideoId.value === id) return
  clearVideoIdleTimer(id)
  st.controlsVisible = false
}

const toggleVideoPlay = (id: string) => {
  const vid = videoElMap.get(id)
  const st = videoStates[id]
  if (!vid || !st) return
  if (vid.paused || vid.ended) {
    videoElMap.forEach((otherVid, otherId) => {
      if (otherId !== id && !otherVid.paused) {
        otherVid.pause()
      }
    })
    if (!videoActivated[id]) {
      const targetMeta = bab4Videos.find((item) => item.id === id)
      videoActivated[id] = true
      if (targetMeta && !vid.getAttribute('src')) {
        vid.src = targetMeta.src
        vid.preload = 'metadata'
        vid.load()
      }
    } else if (vid.preload === 'none') {
      vid.preload = 'metadata'
    }
    vid.muted = false
    vid.volume = 1
    unlockAudioGesture()
    const playPromise = vid.play()
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        const name = (err as { name?: string } | null)?.name ?? ''
        if (name === 'AbortError') return
        if (name === 'NotAllowedError') {
          reportVideoAudioBlocked(() => toggleVideoPlay(id))
        }
      })
    }
    st.controlsVisible = true
    scheduleVideoIdleHide(id)
  } else {
    vid.pause()
    clearVideoIdleTimer(id)
    st.controlsVisible = true
    scheduleVideoIdleHide(id)
  }
}

// Tap permukaan video saat diputar hanya memunculkan/menyembunyikan kontrol tanpa langsung jeda
const handleVideoSurfaceTap = (id: string) => {
  const st = videoStates[id]
  if (!st) return
  if (!st.isPlaying) {
    toggleVideoPlay(id)
    return
  }
  if (st.controlsVisible) {
    clearVideoIdleTimer(id)
    st.controlsVisible = false
  } else {
    revealVideoControls(id)
  }
}

const onVideoPlayState = (id: string, playing: boolean) => {
  const st = videoStates[id]
  if (!st) return
  st.isPlaying = playing
  if (playing) {
    const vid = videoElMap.get(id)
    if (vid) {
      vid.muted = false
      vid.volume = 1
    }
    scheduleVideoIdleHide(id)
  }
  syncNavbarMusicVolume()
}

const onVideoLoadedMeta = (id: string, e: Event) => {
  const vid = e.target as HTMLVideoElement
  const st = videoStates[id]
  if (st && Number.isFinite(vid.duration)) {
    st.duration = vid.duration
  }
}

const onVideoTimeUpdate = (id: string, e: Event) => {
  const vid = e.target as HTMLVideoElement
  const st = videoStates[id]
  if (!st || st.isScrubbing) return
  st.currentTime = vid.currentTime
  if (Number.isFinite(vid.duration) && vid.duration > 0) {
    st.duration = vid.duration
  }
}

const getVideoProgressPct = (id: string) => {
  const st = videoStates[id]
  if (!st || !st.duration) return 0
  return Math.max(0, Math.min(100, (st.currentTime / st.duration) * 100))
}

const seekVideoFromPointer = (id: string, e: PointerEvent) => {
  const track = e.currentTarget as HTMLElement | null
  const vid = videoElMap.get(id)
  const st = videoStates[id]
  if (!track || !vid || !st) return
  const rect = track.getBoundingClientRect()
  if (rect.width <= 0) return
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : st.duration
  if (dur > 0) {
    const nextTime = ratio * dur
    vid.currentTime = nextTime
    st.currentTime = nextTime
  }
}

const startVideoScrub = (id: string, e: PointerEvent) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  const track = e.currentTarget as HTMLElement | null
  const st = videoStates[id]
  if (!track || !st) return
  e.stopPropagation()
  track.setPointerCapture(e.pointerId)
  st.isScrubbing = true
  st.controlsVisible = true
  clearVideoIdleTimer(id)
  seekVideoFromPointer(id, e)
}

const moveVideoScrub = (id: string, e: PointerEvent) => {
  const st = videoStates[id]
  if (!st || !st.isScrubbing) return
  e.stopPropagation()
  seekVideoFromPointer(id, e)
}

const endVideoScrub = (id: string, e: PointerEvent) => {
  const track = e.currentTarget as HTMLElement | null
  const st = videoStates[id]
  if (!st || !st.isScrubbing) return
  e.stopPropagation()
  if (track?.hasPointerCapture(e.pointerId)) {
    track.releasePointerCapture(e.pointerId)
  }
  st.isScrubbing = false
  scheduleVideoIdleHide(id)
}

const onVideoScrubKeydown = (id: string, e: KeyboardEvent) => {
  const vid = videoElMap.get(id)
  const st = videoStates[id]
  if (!vid || !st) return
  const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : st.duration
  if (dur <= 0) return
  const step = e.shiftKey ? 10 : 5
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
    e.preventDefault()
    const nextTime = Math.min(dur, vid.currentTime + step)
    vid.currentTime = nextTime
    st.currentTime = nextTime
    revealVideoControls(id)
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
    e.preventDefault()
    const nextTime = Math.max(0, vid.currentTime - step)
    vid.currentTime = nextTime
    st.currentTime = nextTime
    revealVideoControls(id)
  }
}

const toggleVideoFullscreen = (id: string) => {
  const player = playerElMap.get(id)
  const vid = videoElMap.get(id) as WebkitFullscreenVideo | undefined
  if (!player) return
  if (document.fullscreenElement === player) {
    document.exitFullscreen?.().catch(() => {})
  } else if (vid?.webkitDisplayingFullscreen && vid.webkitExitFullscreen) {
    vid.webkitExitFullscreen()
  } else if (typeof player.requestFullscreen === 'function') {
    player.requestFullscreen().catch(() => {
      vid?.webkitEnterFullscreen?.()
    })
  } else if (vid?.webkitEnterFullscreen) {
    vid.webkitEnterFullscreen()
  }
  revealVideoControls(id)
}

const handleFullscreenChange = () => {
  const fsEl = document.fullscreenElement
  let activeId: string | null = null
  if (fsEl) {
    playerElMap.forEach((el, id) => {
      if (el === fsEl) activeId = id
    })
  }
  fullscreenVideoId.value = activeId
  if (activeId) {
    revealVideoControls(activeId)
  }
}

const onWebkitFullscreenChange = (id: string, active: boolean) => {
  fullscreenVideoId.value = active ? id : null
  if (active) revealVideoControls(id)
}

const formatVideoTime = (sec: number) => {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00'
  const total = Math.floor(sec)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

// ============================================================================
// SECTION: ORCHESTRASI TIMELINE, VIEWPORT, GUARD, & LIFECYCLE MOBILE
// ============================================================================
const {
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
} = useMobileTimelines({
  rootEl: mobileRootEl,
  thankYouFireworksEl,
  introStackPhotos,
  storyClusterList,
  videoStates,
  fullscreenVideoId,
  getVideoEl: (id) => videoElMap.get(id),
  clearVideoIdleTimer
})

let viewportController: MobileViewportController | null = null
let detachMediaGuard: (() => void) | null = null
let scrollRafId: number | null = null
let isUnmounted = false

const syncScrollNavState = () => {
  isScrolled.value = window.scrollY > 30
}

const onWindowScroll = () => {
  if (scrollRafId !== null) return
  scrollRafId = window.requestAnimationFrame(() => {
    scrollRafId = null
    syncScrollNavState()
  })
}

onMounted(() => {
  const root = mobileRootEl.value
  if (!root) return

  viewportController = createMobileViewportController(root, () => {
    onStableViewportChange()
  })
  detachMediaGuard = attachMobileMediaGuard(root)

  document.addEventListener('fullscreenchange', handleFullscreenChange)
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  syncScrollNavState()

  initTimelines(viewportController)

  void registerMobileFonts().then(() => {
    if (!isUnmounted) {
      viewportController?.remeasure(true)
    }
  })
})

onUnmounted(() => {
  isUnmounted = true
  window.removeEventListener('scroll', onWindowScroll)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  if (scrollRafId !== null) {
    window.cancelAnimationFrame(scrollRafId)
    scrollRafId = null
  }
  videoIdleTimers.forEach((timer) => window.clearTimeout(timer))
  videoIdleTimers.clear()
  cleanupTimelines()
  cleanupAudio()
  detachMediaGuard?.()
  detachMediaGuard = null
  viewportController?.cleanup()
  viewportController = null
})
</script>

<template>
  <div ref="mobileRootEl" class="elcione-mobile">
    <MobileNavbar
      :is-scrolled="isScrolled"
      :tracks="tracks"
      :filtered-tracks="filteredTracks"
      :search-query="searchQuery"
      :current-track-id="currentTrackId"
      :current-track="currentTrack"
      :is-playing="isPlaying"
      :is-shuffle="isShuffle"
      @nav-top="scrollToTop"
      @nav-pictures="scrollToPictures"
      @nav-stories="scrollToStories"
      @nav-member="scrollToMember"
      @update:search-query="searchQuery = $event"
      @toggle-track="toggleTrackPlay"
      @skip-track="skipTrack"
      @toggle-shuffle="isShuffle = !isShuffle"
    />

    <div id="smooth-wrapper">
      <canvas
        ref="thankYouFireworksEl"
        class="thankyou-fireworks"
        aria-hidden="true"
      ></canvas>

      <div id="smooth-content">
        <main>
          <div class="mob-hero-intro-wrap">
            <!-- SECTION 1: Hero ELCIONE & 4 Foto Grid Penuh Layar -->
            <section class="hero is-in-view" id="hero">
              <div class="grid">
                <img
                  :src="`${baseUrl}photos/01-hero/hero-01.jpg`"
                  alt=""
                  fetchpriority="high"
                  decoding="async"
                  draggable="false"
                  referrerpolicy="no-referrer"
                  data-nosnippet
                  data-media-noindex="true"
                />
                <img
                  :src="`${baseUrl}photos/01-hero/hero-02.jpg`"
                  alt=""
                  fetchpriority="high"
                  decoding="async"
                  draggable="false"
                  referrerpolicy="no-referrer"
                  data-nosnippet
                  data-media-noindex="true"
                />
                <img
                  :src="`${baseUrl}photos/01-hero/hero-03.jpg`"
                  alt=""
                  fetchpriority="high"
                  decoding="async"
                  draggable="false"
                  referrerpolicy="no-referrer"
                  data-nosnippet
                  data-media-noindex="true"
                />
                <img
                  :src="`${baseUrl}photos/01-hero/hero-04.jpg`"
                  alt=""
                  fetchpriority="high"
                  decoding="async"
                  draggable="false"
                  referrerpolicy="no-referrer"
                  data-nosnippet
                  data-media-noindex="true"
                />
              </div>
              <div class="shade"></div>
              <div class="hero-svh-frame">
                <div class="mid">
                  <div class="hero-copy">
                    <h1>ELCIONE</h1>
                    <svg class="hero-wave" width="136" height="14" viewBox="0 0 136 14" fill="none" aria-hidden="true">
                      <path
                        d="M4,7 Q20,2.5 36,7 T68,7 T100,7 T132,7"
                        stroke="#fff"
                        stroke-width="4.5"
                        stroke-linecap="round"
                      />
                    </svg>
                    <div class="sub">OURS MEMORY</div>
                  </div>
                </div>
                <div class="scroll">
                  <span class="scroll-bob">
                    Scroll
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M11.293 17.707L7.293 13.707C6.902 13.317 6.902 12.683 7.293 12.293C7.683 11.902 8.317 11.902 8.707 12.293L11 14.586V7C11 6.448 11.448 6 12 6C12.552 6 13 6.448 13 7V14.586L15.293 12.293C15.683 11.902 16.317 11.902 16.707 12.293C17.098 12.683 17.098 13.317 16.707 13.707L12.707 17.707C12.317 18.098 11.683 18.098 11.293 17.707Z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                </div>
              </div>
            </section>

            <!-- SECTION 2: Halaman Intro ("Hey everyone.") + Deskripsi + 4 Foto Tumpuk -->
            <section class="intro" id="intro" aria-label="Pengenalan ELCIONE">
              <div class="intro-viewport">
                <div class="intro-inner">
                  <div class="intro-hi-exit">
                    <h2 class="intro-hi" :aria-label="introHiText">
                      <span
                        v-for="word in introHiWords"
                        :key="word.key"
                        class="intro-word"
                        aria-hidden="true"
                      ><span v-for="(ch, ci) in word.chars" :key="ci" class="intro-hi-ch">{{ ch }}</span></span>
                    </h2>
                  </div>
                  <div class="intro-desc-exit">
                    <p class="intro-desc" :aria-label="introDescText">
                      <span
                        v-for="word in introDescWords"
                        :key="word.key"
                        class="intro-word"
                        aria-hidden="true"
                      ><span v-for="(ch, ci) in word.chars" :key="ci" class="intro-desc-ch">{{ ch }}</span></span>
                    </p>
                  </div>
                  <div class="intro-stack-grid">
                    <div
                      v-for="(p, idx) in introStackPhotos"
                      :key="p.id"
                      :id="p.id"
                      class="intro-stack-item"
                      data-media-guard="intro-photo"
                    >
                      <div class="intro-stack-roll">
                        <img
                          :src="p.src"
                          :alt="'Kenangan hangat ELCIONE ' + (idx + 1)"
                          loading="lazy"
                          decoding="async"
                          draggable="false"
                          referrerpolicy="no-referrer"
                          data-nosnippet
                          data-media-noindex="true"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- SECTION 3: Bab 2 — SEE ALL & Kolase 7 Foto + Suara Ambience -->
          <section class="bab2" id="bab2">
            <div class="bab2-viewport">
              <div class="bab2-svh-frame">
                <div class="ph" id="p1">
                  <div class="ph-roll">
                    <img
                      :src="`${baseUrl}photos/03-see-all/see-all-01.jpg`"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      referrerpolicy="no-referrer"
                      data-nosnippet
                      data-media-noindex="true"
                    />
                  </div>
                </div>
                <div class="ph" id="p2">
                  <div class="ph-roll">
                    <img
                      :src="`${baseUrl}photos/03-see-all/see-all-02.jpg`"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      referrerpolicy="no-referrer"
                      data-nosnippet
                      data-media-noindex="true"
                    />
                  </div>
                </div>
                <div class="ph" id="p3">
                  <div class="ph-roll">
                    <img
                      :src="`${baseUrl}photos/03-see-all/see-all-03.jpg`"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      referrerpolicy="no-referrer"
                      data-nosnippet
                      data-media-noindex="true"
                    />
                  </div>
                </div>
                <div class="ph" id="p4">
                  <div class="ph-roll">
                    <img
                      :src="`${baseUrl}photos/03-see-all/see-all-04.jpg`"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      referrerpolicy="no-referrer"
                      data-nosnippet
                      data-media-noindex="true"
                    />
                  </div>
                </div>
                <div class="ph" id="p5">
                  <div class="ph-roll">
                    <img
                      :src="`${baseUrl}photos/03-see-all/see-all-05.jpg`"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      referrerpolicy="no-referrer"
                      data-nosnippet
                      data-media-noindex="true"
                    />
                  </div>
                </div>
                <div class="ph" id="p6">
                  <div class="ph-roll">
                    <img
                      :src="`${baseUrl}photos/03-see-all/see-all-06.jpg`"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      referrerpolicy="no-referrer"
                      data-nosnippet
                      data-media-noindex="true"
                    />
                  </div>
                </div>
                <div class="ph" id="p8">
                  <div class="ph-roll">
                    <img
                      :src="`${baseUrl}photos/03-see-all/see-all-07.jpg`"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      referrerpolicy="no-referrer"
                      data-nosnippet
                      data-media-noindex="true"
                    />
                  </div>
                </div>
                <div class="title2-wrap">
                  <h2 id="title2">SEE ALL</h2>
                </div>
                <button
                  type="button"
                  class="speaker-icon"
                  :class="{ 'is-active': isAmbiencePlaying }"
                  :aria-label="isAmbiencePlaying ? 'Jeda suara ambience' : 'Putar suara ambience'"
                  :aria-pressed="isAmbiencePlaying"
                  @click="toggleAmbience"
                >
                  <span class="speaker-roll">
                    <svg
                      v-if="isAmbiencePlaying"
                      width="64"
                      height="64"
                      viewBox="0 0 64 64"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <rect x="19" y="15" width="9" height="34" rx="4.5" fill="#2b2620" />
                      <rect x="36" y="15" width="9" height="34" rx="4.5" fill="#2b2620" />
                    </svg>
                    <svg
                      v-else
                      class="speaker-idle-svg"
                      width="64"
                      height="64"
                      viewBox="0 0 64 64"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 25.5C12 23.567 13.567 22 15.5 22H21.5L32.8 13.5C34.45 12.26 36.8 13.44 36.8 15.5V48.5C36.8 50.56 34.45 51.74 32.8 50.5L21.5 42H15.5C13.567 42 12 40.433 12 38.5V25.5Z"
                        fill="#2b2620"
                      />
                      <path
                        class="wave-1"
                        d="M43.5 24C46 26.8 47.2 29.5 47.2 32C47.2 34.5 46 37.2 43.5 40"
                        stroke="#2b2620"
                        stroke-width="4"
                        stroke-linecap="round"
                      />
                      <path
                        class="wave-2"
                        d="M49.5 18C53.5 22.5 55 27.2 55 32C55 36.8 53.5 41.5 49.5 46"
                        stroke="#2b2620"
                        stroke-width="4"
                        stroke-linecap="round"
                      />
                    </svg>
                  </span>
                </button>
                <div class="stamp" aria-label="ordinary days, laughter we keep">
                  <div class="stamp-roll">
                    <span v-for="(line, li) in stampLines" :key="li" class="stamp-line">
                      <span v-for="(ch, ci) in line" :key="ci" class="ch">{{
                        ch === ' ' ? '\u00A0' : ch
                      }}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- SECTION 4: Bab 3 — Galeri Horizontal Foto 3D Tap-to-Flip -->
          <section class="bab3" id="bab3">
            <h2 class="sr-only">Galeri Foto</h2>
            <div class="bab3-viewport">
              <div class="bab3-svh-frame">
                <div id="track">
                  <button
                    v-for="item in bab3CardsData"
                    :key="item.id"
                    type="button"
                    :data-card-id="item.id"
                    :class="['card', item.cls, { 'is-flipped': Boolean(flippedCardIds[item.id]) }]"
                    :style="{ aspectRatio: item.ratio }"
                    :aria-pressed="Boolean(flippedCardIds[item.id])"
                    :aria-label="'Balik kartu foto: ' + item.note"
                    @pointerdown="onBab3CardPointerDown(item.id, $event)"
                    @pointerup="onBab3CardPointerUp(item.id, $event)"
                    @click="onBab3CardClick(item.id, $event)"
                    @pointerenter="onBab3CardPointerEnter(item.id, $event)"
                    @pointerleave="onBab3CardPointerLeave(item.id, $event)"
                  >
                    <span class="card-exit">
                      <span class="card-enter">
                        <span class="card-3d">
                          <span class="card-flip">
                            <span class="card-face card-front">
                              <img
                                :src="item.src"
                                alt=""
                                loading="lazy"
                                decoding="async"
                                draggable="false"
                                referrerpolicy="no-referrer"
                                data-nosnippet
                                data-media-noindex="true"
                              />
                              <span class="card-shade"></span>
                            </span>
                            <span class="card-face card-back">
                              <span class="card-back-note">
                                <span class="card-back-rule" aria-hidden="true"></span>
                                <span class="card-back-text">{{ item.note }}</span>
                              </span>
                            </span>
                          </span>
                        </span>
                      </span>
                    </span>
                  </button>
                </div>
                <div class="stamp" aria-label="into the dark, still laughing">
                  <span v-for="(line, li) in bab3StampLines" :key="'b3-' + li" class="stamp-line">
                    <span v-for="(ch, ci) in line" :key="ci" class="ch">{{
                      ch === ' ' ? '\u00A0' : ch
                    }}</span>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <!-- SECTION 5: Our Stories — Animasi Pesawat, Jalur SVG, Kincir, & 23 Pigura -->
          <section class="stories" id="stories">
            <h2 class="sr-only">Our Stories</h2>
            <div class="stories-stage" :class="{ 'is-lamp-active': isStoryLampOn }">
              <div class="stories-decor-clip" aria-hidden="true">
                <div class="stories-decor">
                  <div class="stories-kincir-wrap">
                    <div class="stories-kincir-spin">
                      <img
                        class="stories-kincir"
                        :src="`${baseUrl}kincir-merah.svg`"
                        alt=""
                        width="1000"
                        height="1000"
                        loading="lazy"
                        decoding="async"
                        draggable="false"
                        referrerpolicy="no-referrer"
                        data-nosnippet
                        data-media-noindex="true"
                      />
                    </div>
                  </div>
                  <div class="stories-kincir-blue-wrap">
                    <div class="stories-kincir-blue-spin">
                      <img
                        class="stories-kincir-blue"
                        :src="`${baseUrl}kincir-biru.svg`"
                        alt=""
                        width="1000"
                        height="1000"
                        loading="lazy"
                        decoding="async"
                        draggable="false"
                        referrerpolicy="no-referrer"
                        data-nosnippet
                        data-media-noindex="true"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div class="stories-viewport">
                <svg
                  class="stories-svg"
                  viewBox="0 0 1200 3845"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="xMidYMin meet"
                  aria-hidden="true"
                >
                  <defs>
                    <mask
                      id="trailDashMask"
                      maskUnits="userSpaceOnUse"
                      x="240"
                      y="340"
                      width="700"
                      height="3270"
                      style="mask-type: alpha"
                    >
                      <path
                        id="storiesTrailMaskPath"
                        d="M 759,372
                           C 636,427 476,467 320,480
                           C 230,486 260,700 880,900
                           C 960,945 940,1130 320,1320
                           C 230,1370 260,1880 880,2070
                           C 960,2110 940,2300 320,2490
                           C 230,2530 260,2720 880,2910
                           C 960,2950 820,3405 600,3585"
                        stroke="#fff"
                        stroke-width="12"
                        stroke-linecap="butt"
                        stroke-linejoin="round"
                      />
                    </mask>
                    <mask
                      id="sBridgeConsumeMask"
                      maskUnits="userSpaceOnUse"
                      x="570"
                      y="170"
                      width="420"
                      height="290"
                      style="mask-type: alpha"
                    >
                      <rect id="sMaskPreRect" x="580" y="180" width="400" height="270" fill="#fff" />
                      <path
                        id="sBridgeMaskPath"
                        d="M 918,272 C 880,308 825,342 759,372 C 715.95,391.25 668.3675,408.6625 618.0104,423.723"
                        stroke="#fff"
                        stroke-width="10"
                        stroke-linecap="butt"
                        stroke-linejoin="round"
                      />
                    </mask>
                  </defs>

                  <path
                    id="storiesTrackDashed"
                    d="M 759,372
                       C 636,427 476,467 320,480
                       C 230,486 260,700 880,900
                       C 960,945 940,1130 320,1320
                       C 230,1370 260,1880 880,2070
                       C 960,2110 940,2300 320,2490
                       C 230,2530 260,2720 880,2910
                       C 960,2950 820,3405 600,3585"
                    stroke="#2b2620"
                    stroke-width="2.5"
                    stroke-dasharray="9 14"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    mask="url(#trailDashMask)"
                  />

                  <path
                    id="storiesTrack"
                    d="M 759,372
                       C 636,427 476,467 320,480
                       C 230,486 260,700 880,900
                       C 960,945 940,1130 320,1320
                       C 230,1370 260,1880 880,2070
                       C 960,2110 940,2300 320,2490
                       C 230,2530 260,2720 880,2910
                       C 960,2950 820,3405 600,3585"
                    stroke="#2b2620"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />

                  <g
                    id="storiesTitleGroup"
                    stroke="#2b2620"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <g class="story-intro-wrap">
                      <path
                        v-for="(item, li) in storyLeadLetters"
                        :key="'if-' + li"
                        class="story-intro-fill"
                        :d="item.fillD"
                        fill="#2b2620"
                        fill-rule="evenodd"
                        stroke="none"
                      />
                      <path class="story-intro-fill" :d="storyFinalS.fillD" fill="#2b2620" stroke="none" />
                      <path
                        v-for="(item, li) in storyLeadLetters"
                        :key="'is-' + li"
                        class="story-intro-stroke"
                        :d="item.fillD"
                        fill="none"
                      />
                      <path class="story-intro-stroke" :d="storyFinalS.fillD" fill="none" />
                    </g>

                    <g class="story-exit-wrap">
                      <path
                        v-for="(item, li) in storyLeadLetters"
                        :key="'ef-' + li"
                        class="story-exit-fill"
                        :d="item.fillD"
                        fill="#2b2620"
                        fill-rule="evenodd"
                        stroke="none"
                      />
                      <path class="story-exit-fill" :d="storyFinalS.fillD" fill="#2b2620" stroke="none" />
                      <g v-for="(item, li) in storyLeadLetters" :key="'el-' + li" class="story-exit-letter">
                        <path
                          v-for="(b, bi) in item.branches"
                          :key="'eb-' + li + '-' + bi"
                          class="story-exit-branch"
                          :d="b"
                          fill="none"
                        />
                      </g>
                      <path id="sEraseTop" :d="storyFinalS.eraseTop" fill="none" />
                      <path id="sEraseMid" :d="storyFinalS.eraseMid" fill="none" />
                      <path id="sEraseBot" :d="storyFinalS.eraseBot" fill="none" />
                      <g id="storiesSWrap" mask="url(#sBridgeConsumeMask)">
                        <path id="storyMorphBridge" :d="storyFinalS.morphOpen" fill="none" />
                      </g>
                    </g>
                  </g>

                  <g
                    v-for="cl in storyClusterList"
                    :key="'cl-' + cl.clusterId"
                    :id="'story-cluster-' + cl.clusterId"
                    class="story-frame-wrap"
                    :transform="`translate(${cl.cx}, ${cl.cy})`"
                  >
                    <g class="story-cluster-exit">
                      <g
                        v-for="p in cl.piguras"
                        :key="p.id"
                        class="c-pigura-exit"
                        :data-pigura-exit="p.id"
                      >
                        <g class="c-pigura-group" :data-pigura="p.id" data-media-guard="story-svg">
                          <path
                            class="c-pigura-base"
                            d="M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z"
                            fill="#f7f2e9"
                            stroke="#2b2620"
                            stroke-width="3.5"
                            stroke-linejoin="round"
                          />
                          <path
                            v-for="item in p.items"
                            :key="item.id"
                            :class="['c-pigura-detail', 'phase-' + item.phaseGroup]"
                            :d="item.seedD"
                            :fill="item.fill"
                            :stroke="item.stroke || 'none'"
                            :stroke-opacity="item.strokeOpacity ?? 1"
                            :stroke-width="item.strokeWidth ?? 0"
                          />
                          <path
                            class="c-pigura-edge"
                            :d="p.rectD"
                            fill="none"
                            :stroke="p.edgeStroke"
                            :stroke-opacity="p.edgeOpacity"
                            stroke-width="0.9"
                          />
                        </g>
                      </g>
                    </g>
                  </g>

                  <path
                    id="storiesPlane"
                    d="M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z"
                    fill="#f7f2e9"
                    stroke="#2b2620"
                    stroke-width="3.5"
                    stroke-linejoin="round"
                  />
                </svg>

                <ol class="stories-captions" aria-label="Our Stories chapters">
                  <li
                    v-for="cap in storyCaptions"
                    :key="'cap-' + cap.clusterId"
                    :data-cluster="cap.clusterId"
                    class="story-caption-slot"
                    :style="{
                      left: cap.leftPct + '%',
                      top: cap.topPct + '%',
                      width: cap.widthPct + '%',
                      textAlign: cap.align
                    }"
                  >
                    <div class="story-caption-exit">
                      <p class="story-caption">
                        <span v-for="(line, li) in cap.lines" :key="li" class="story-caption-line">
                          {{ line }}<template v-if="li === 0">{{ ' ' }}</template>
                        </span>
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div class="stories-blackout" :class="{ 'is-active': isStoryLampOn }" aria-hidden="true"></div>

              <div class="stories-lamp-stage">
                <div class="stories-lamp-layer">
                  <div class="story-lamp-slot">
                    <div class="story-lamp-exit">
                      <button
                        type="button"
                        class="story-lamp-btn"
                        :class="{ 'is-on': isStoryLampOn }"
                        :aria-pressed="isStoryLampOn"
                        :aria-label="
                          isStoryLampOn
                            ? 'Matikan lampu tidur dan nyalakan ruangan'
                            : 'Tarik tali untuk mati lampu dan menyalakan lampu tidur'
                        "
                        @click="pullStoryLamp($event)"
                      >
                        <svg
                          class="story-lamp-svg"
                          viewBox="0 0 180 210"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          aria-hidden="true"
                          draggable="false"
                          data-nosnippet
                          data-media-noindex="true"
                        >
                          <defs>
                            <radialGradient id="storyLampRoomSpillGrad" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="320">
                              <stop offset="0%" stop-color="#ffe28a" stop-opacity="0.22" />
                              <stop offset="14%" stop-color="#ffd05c" stop-opacity="0.155" />
                              <stop offset="28%" stop-color="#f2af3d" stop-opacity="0.102" />
                              <stop offset="42%" stop-color="#db8a25" stop-opacity="0.062" />
                              <stop offset="56%" stop-color="#be6b19" stop-opacity="0.034" />
                              <stop offset="70%" stop-color="#9e5113" stop-opacity="0.015" />
                              <stop offset="82%" stop-color="#7d3d0e" stop-opacity="0.005" />
                              <stop offset="92%" stop-color="#5e2d0a" stop-opacity="0.001" />
                              <stop offset="98%" stop-color="#472107" stop-opacity="0" />
                              <stop offset="100%" stop-color="#472107" stop-opacity="0" />
                            </radialGradient>
                            <radialGradient id="storyLampConeGrad" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="215">
                              <stop offset="0%" stop-color="#ffe89e" stop-opacity="0.26" />
                              <stop offset="22%" stop-color="#ffd15e" stop-opacity="0.165" />
                              <stop offset="46%" stop-color="#e59628" stop-opacity="0.08" />
                              <stop offset="68%" stop-color="#bd6b19" stop-opacity="0.028" />
                              <stop offset="84%" stop-color="#8f4911" stop-opacity="0.006" />
                              <stop offset="96%" stop-color="#69340d" stop-opacity="0" />
                              <stop offset="100%" stop-color="#69340d" stop-opacity="0" />
                            </radialGradient>
                            <radialGradient id="storyLampHaloGrad" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="185">
                              <stop offset="0%" stop-color="#fff3c4" stop-opacity="0.46" />
                              <stop offset="20%" stop-color="#ffda73" stop-opacity="0.29" />
                              <stop offset="42%" stop-color="#f2ae3b" stop-opacity="0.14" />
                              <stop offset="64%" stop-color="#cf7e21" stop-opacity="0.05" />
                              <stop offset="82%" stop-color="#9e5514" stop-opacity="0.012" />
                              <stop offset="95%" stop-color="#733a0d" stop-opacity="0" />
                              <stop offset="100%" stop-color="#733a0d" stop-opacity="0" />
                            </radialGradient>
                            <radialGradient id="storyLampShadeLitGrad" cx="50%" cy="84%" r="74%">
                              <stop offset="0%" stop-color="#fffbe6" stop-opacity="0.98" />
                              <stop offset="32%" stop-color="#ffd86e" stop-opacity="0.95" />
                              <stop offset="68%" stop-color="#e39129" stop-opacity="0.92" />
                              <stop offset="100%" stop-color="#8a4a16" stop-opacity="0.94" />
                            </radialGradient>
                            <linearGradient id="storyLampShadeLitStroke" x1="90" y1="16" x2="90" y2="104" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stop-color="#d98b2b" />
                              <stop offset="58%" stop-color="#ffcf63" />
                              <stop offset="100%" stop-color="#fff0b8" />
                            </linearGradient>
                            <linearGradient id="storyLampBodyLitFill" x1="90" y1="96" x2="90" y2="186" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stop-color="#b5893e" stop-opacity="0.96" />
                              <stop offset="26%" stop-color="#614b27" stop-opacity="0.97" />
                              <stop offset="56%" stop-color="#251f17" stop-opacity="0.99" />
                              <stop offset="82%" stop-color="#110f0d" stop-opacity="1" />
                              <stop offset="100%" stop-color="#070606" stop-opacity="1" />
                            </linearGradient>
                            <linearGradient id="storyLampBodyLitStroke" x1="90" y1="96" x2="90" y2="188" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stop-color="#f2cb6d" />
                              <stop offset="36%" stop-color="#a87d35" />
                              <stop offset="72%" stop-color="#453928" />
                              <stop offset="100%" stop-color="#1c1814" />
                            </linearGradient>
                            <linearGradient id="storyLampCordLitStroke" x1="131" y1="95" x2="131" y2="165" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stop-color="#fae08c" />
                              <stop offset="55%" stop-color="#a67c35" />
                              <stop offset="100%" stop-color="#473a25" />
                            </linearGradient>
                            <radialGradient id="storyLampFloorPoolGrad" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="110">
                              <stop offset="0%" stop-color="#ffd873" stop-opacity="0.22" />
                              <stop offset="35%" stop-color="#f0ac3c" stop-opacity="0.095" />
                              <stop offset="68%" stop-color="#b86819" stop-opacity="0.024" />
                              <stop offset="88%" stop-color="#874611" stop-opacity="0.004" />
                              <stop offset="96%" stop-color="#69340d" stop-opacity="0" />
                              <stop offset="100%" stop-color="#69340d" stop-opacity="0" />
                            </radialGradient>
                          </defs>

                          <g class="story-lamp-glow">
                            <g transform="translate(90 96) scale(1.24 1.08)">
                              <circle cx="0" cy="0" r="360" fill="url(#storyLampRoomSpillGrad)" />
                            </g>
                            <g transform="translate(90 126) scale(1.26 1.06)">
                              <circle cx="0" cy="0" r="245" fill="url(#storyLampConeGrad)" />
                            </g>
                            <g transform="translate(90 74) scale(1.18 1)">
                              <circle cx="0" cy="0" r="210" fill="url(#storyLampHaloGrad)" />
                            </g>
                            <g transform="translate(90 186) scale(1.62 0.28)">
                              <circle cx="0" cy="0" r="126" fill="url(#storyLampFloorPoolGrad)" />
                            </g>
                          </g>

                          <path
                            class="story-lamp-body-fill"
                            d="M 84 96 L 96 96 L 96 111 L 97 112 C 124 122 128 158 108 173 L 114 184 L 66 184 L 72 173 C 52 158 56 122 83 112 L 84 111 Z"
                          />
                          <g class="story-lamp-body-group">
                            <path d="M 84 96 L 84 111 M 96 96 L 96 111" />
                            <path d="M 79 111 Q 90 115 101 111" />
                            <path d="M 83 112 C 56 122 52 158 72 173 M 97 112 C 124 122 128 158 108 173" />
                            <path d="M 70 156 Q 90 162 110 156" stroke-width="1.4" opacity="0.48" />
                            <path d="M 65 184 C 66 175 76 173 90 173 C 104 173 114 175 115 184" />
                            <path d="M 59 185 Q 90 188 121 185" />
                          </g>

                          <g class="story-lamp-shade-group">
                            <path class="story-lamp-shade-fill" d="M 66 26 Q 90 22 114 26 L 147 92 Q 90 101 33 92 Z" />
                            <path d="M 90 17 L 90 23" />
                            <circle cx="90" cy="15.5" r="2.2" />
                            <path d="M 66 26 Q 90 22 114 26 L 147 92 Q 90 101 33 92 Z" />
                            <path d="M 66 26 Q 90 30 114 26" stroke-width="1.5" opacity="0.72" />
                            <path class="story-lamp-bulb" d="M 82 97 C 82 104 98 104 98 97" />
                          </g>

                          <g class="story-lamp-rays">
                            <path d="M 48 104 L 41 113" />
                            <path d="M 132 104 L 139 113" />
                            <path d="M 27 83 L 18 87" />
                            <path d="M 153 83 L 162 87" />
                            <path d="M 90 113 L 90 123" stroke-width="1.6" opacity="0.72" />
                          </g>

                          <g class="story-lamp-cord-group">
                            <circle cx="131" cy="95" r="1.8" stroke-width="1.5" />
                            <path d="M 131 97 L 131 146" />
                            <path d="M 131 146 C 135.5 152 135.5 160 131 164 C 126.5 160 126.5 152 131 146 Z" />
                          </g>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- SECTION 6: Bab 4 — SEE VIDEO & Tumpukan 4 Kartu Video -->
          <section class="bab4" id="bab4">
            <h2 class="sr-only">See Video</h2>
            <div class="bab4-viewport">
              <div class="bab4-svh-frame">
                <svg
                  class="bab4-title-svg"
                  viewBox="0 0 1200 320"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <g
                    id="bab4TitleGroup"
                    stroke="#2b2620"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <g class="bab4-intro-wrap">
                      <path
                        v-for="(item, li) in videoTitleLetters"
                        :key="'b4if-' + li"
                        class="bab4-intro-fill"
                        :d="item.fillD"
                        fill="#2b2620"
                        fill-rule="evenodd"
                        stroke="none"
                      />
                      <path
                        v-for="(item, li) in videoTitleLetters"
                        :key="'b4is-' + li"
                        class="bab4-intro-stroke"
                        :d="item.fillD"
                        fill="none"
                      />
                    </g>
                    <g class="bab4-exit-wrap">
                      <path
                        v-for="(item, li) in videoTitleLetters"
                        :key="'b4ef-' + li"
                        class="bab4-exit-fill"
                        :d="item.fillD"
                        fill="#2b2620"
                        fill-rule="evenodd"
                        stroke="none"
                      />
                      <g v-for="(item, li) in videoTitleLetters" :key="'b4el-' + li" class="bab4-exit-letter">
                        <path
                          v-for="(b, bi) in item.branches"
                          :key="'b4eb-' + li + '-' + bi"
                          class="bab4-exit-branch"
                          :d="b"
                          fill="none"
                        />
                      </g>
                    </g>
                  </g>
                </svg>

                <div class="stack">
                  <article v-for="vid in bab4Videos" :key="vid.id" class="vcard">
                    <div
                      :ref="(el) => setPlayerEl(vid.id, el)"
                      class="vcard-player"
                      :class="{
                        'is-playing': videoStates[vid.id]?.isPlaying,
                        'is-controls-visible': videoStates[vid.id]?.controlsVisible,
                        'is-fullscreen': fullscreenVideoId === vid.id
                      }"
                      @pointerenter="revealVideoControls(vid.id, $event)"
                      @pointermove="revealVideoControls(vid.id, $event)"
                      @pointerleave="hideVideoControlsOnLeave(vid.id, $event)"
                      @click="handleVideoSurfaceTap(vid.id)"
                    >
                      <video
                        :ref="(el) => setVideoEl(vid.id, el)"
                        loop
                        playsinline
                        preload="none"
                        draggable="false"
                        controlslist="nodownload noremoteplayback"
                        disablepictureinpicture
                        disableremoteplayback
                        data-nosnippet
                        data-media-noindex="true"
                        :src="videoActivated[vid.id] ? vid.src : undefined"
                        @play="onVideoPlayState(vid.id, true)"
                        @pause="onVideoPlayState(vid.id, false)"
                        @ended="onVideoPlayState(vid.id, false)"
                        @loadedmetadata="onVideoLoadedMeta(vid.id, $event)"
                        @timeupdate="onVideoTimeUpdate(vid.id, $event)"
                        @webkitbeginfullscreen="onWebkitFullscreenChange(vid.id, true)"
                        @webkitendfullscreen="onWebkitFullscreenChange(vid.id, false)"
                      ></video>

                      <button
                        type="button"
                        class="vcard-center-btn"
                        :class="{
                          'is-visible': !videoStates[vid.id]?.isPlaying || videoStates[vid.id]?.controlsVisible
                        }"
                        :aria-label="videoStates[vid.id]?.isPlaying ? 'Jeda video' : 'Putar video'"
                        @click.stop="toggleVideoPlay(vid.id)"
                      >
                        <svg
                          v-if="videoStates[vid.id]?.isPlaying"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path :d="pausePath" fill="currentColor" />
                        </svg>
                        <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path :d="playPath" fill="currentColor" />
                        </svg>
                      </button>

                      <div
                        class="vcard-controls"
                        :class="{
                          'is-visible':
                            (videoStates[vid.id]?.isPlaying || fullscreenVideoId === vid.id) &&
                            videoStates[vid.id]?.controlsVisible
                        }"
                        @click.stop
                      >
                        <span class="vcard-time">{{
                          formatVideoTime(videoStates[vid.id]?.currentTime ?? 0)
                        }}</span>
                        <div
                          class="vcard-scrub"
                          role="slider"
                          tabindex="0"
                          aria-label="Geser durasi video"
                          :aria-valuemin="0"
                          :aria-valuemax="Math.round(videoStates[vid.id]?.duration ?? 0)"
                          :aria-valuenow="Math.round(videoStates[vid.id]?.currentTime ?? 0)"
                          @pointerdown="startVideoScrub(vid.id, $event)"
                          @pointermove="moveVideoScrub(vid.id, $event)"
                          @pointerup="endVideoScrub(vid.id, $event)"
                          @pointercancel="endVideoScrub(vid.id, $event)"
                          @keydown="onVideoScrubKeydown(vid.id, $event)"
                        >
                          <div class="vcard-scrub-rail">
                            <div
                              class="vcard-scrub-fill"
                              :style="{ width: getVideoProgressPct(vid.id) + '%' }"
                            ></div>
                            <div
                              class="vcard-scrub-thumb"
                              :style="{ left: getVideoProgressPct(vid.id) + '%' }"
                            ></div>
                          </div>
                        </div>
                        <span class="vcard-time">{{
                          formatVideoTime(videoStates[vid.id]?.duration ?? 0)
                        }}</span>
                        <button
                          type="button"
                          class="vcard-fs-btn"
                          :aria-label="
                            fullscreenVideoId === vid.id ? 'Keluar layar penuh' : 'Perbesar video'
                          "
                          @click.stop="toggleVideoFullscreen(vid.id)"
                        >
                          <svg
                            v-if="fullscreenVideoId === vid.id"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M9.5 4.5V7.5C9.5 8.6 8.6 9.5 7.5 9.5H4.5M14.5 4.5V7.5C14.5 8.6 15.4 9.5 16.5 9.5H19.5M9.5 19.5V16.5C9.5 15.4 8.6 14.5 7.5 14.5H4.5M14.5 19.5V16.5C14.5 15.4 15.4 14.5 16.5 14.5H19.5"
                              stroke="currentColor"
                              stroke-width="2.4"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                            />
                          </svg>
                          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path
                              d="M4.5 9.5V6.5C4.5 5.4 5.4 4.5 6.5 4.5H9.5M19.5 9.5V6.5C19.5 5.4 18.6 4.5 17.5 4.5H14.5M4.5 14.5V17.5C4.5 18.6 5.4 19.5 6.5 19.5H9.5M19.5 14.5V17.5C19.5 18.6 18.6 19.5 17.5 19.5H14.5"
                              stroke="currentColor"
                              stroke-width="2.4"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                    <div class="vcard-dim" aria-hidden="true"></div>
                  </article>
                </div>
              </div>
            </div>
          </section>

          <!-- SECTION 7: Bab 5 — Our Member & Daftar 13 Nama Anggota -->
          <section class="bab5" id="bab5">
            <h2 class="sr-only">Our Member</h2>
            <div class="bab5-stage">
              <div class="bab5-svh-frame">
                <div class="bab5-viewport">
                  <svg class="bab5-line-svg" viewBox="0 0 1000 520" aria-hidden="true">
                  <defs>
                    <mask
                      id="bab5GreenMask"
                      maskUnits="userSpaceOnUse"
                      maskContentUnits="userSpaceOnUse"
                      x="0"
                      y="0"
                      width="1000"
                      height="520"
                    >
                      <rect x="0" y="0" width="1000" height="520" fill="white" />
                      <rect id="bab5MaskTopGap" x="484" y="233" width="32" height="0" fill="black" />
                      <rect id="bab5MaskMidGap" x="484" y="275" width="32" height="0" fill="black" />
                      <rect id="bab5MaskBotGap" x="484" y="308" width="32" height="0" fill="black" />
                    </mask>
                  </defs>
                  <path
                    id="drawPath"
                    :d="memberDrawPathExtendedD"
                    fill="none"
                    stroke="#35d461"
                    stroke-width="5"
                    stroke-linecap="round"
                    mask="url(#bab5GreenMask)"
                  />
                  <circle id="bab5BranchDot" cx="500" cy="275" r="0" fill="currentColor" />
                </svg>

                <svg class="bab5-title-svg" viewBox="340 190 840 390" aria-hidden="true">
                  <defs>
                    <clipPath
                      v-for="ltr in memberTitleLetters"
                      :key="`clip-${ltr.id}`"
                      :id="`bab5WaterClip-${ltr.id}`"
                      clipPathUnits="userSpaceOnUse"
                    >
                      <path class="bab5-water-shape" :d="ltr.waterStartD" />
                    </clipPath>
                    <clipPath id="bab5LeadCurtainClip" clipPathUnits="userSpaceOnUse">
                      <rect id="bab5LeadCurtainRect" x="490" y="340" width="540" height="90" />
                    </clipPath>
                  </defs>
                  <g v-for="ltr in memberTitleLetters" :key="ltr.id" class="bab5-letter-group">
                    <path
                      class="bab5-hollow-base"
                      :d="ltr.fillD"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.1"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      opacity="0"
                    />
                    <path
                      class="bab5-water-fill"
                      :d="ltr.fillD"
                      fill="currentColor"
                      fill-rule="evenodd"
                      :clip-path="`url(#bab5WaterClip-${ltr.id})`"
                      opacity="1"
                    />
                    <path
                      class="bab5-half-outer"
                      :d="ltr.halfOuterD"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.1"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      opacity="0"
                    />
                    <path
                      class="bab5-half-inner"
                      :d="ltr.halfInnerD"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.1"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      opacity="0"
                    />
                  </g>
                  <path
                    id="bab5UnifiedThread"
                    :d="memberUnifiedThreadFullD"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.1"
                    stroke-linecap="round"
                    opacity="0"
                  />
                  <g id="bab5LeadCurtainWrap" clip-path="url(#bab5LeadCurtainClip)" opacity="1">
                    <g id="bab5LeadLoremGroup" opacity="0">
                      <path
                        v-for="lg in memberLeadGlyphs"
                        :key="lg.id"
                        class="bab5-lorem-glyph"
                        :d="lg.ribbonSliceD"
                        fill="currentColor"
                        fill-opacity="0"
                        fill-rule="evenodd"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </g>
                  </g>
                </svg>

                <div class="bab5-names-stage" aria-label="Daftar anggota ELCIONE">
                  <p class="sr-only">{{ memberLeadName }}</p>

                  <div
                    v-for="grp in memberBranchGroups"
                    :key="grp.id"
                    class="bab5-name-slot bab5-branch-slot"
                  >
                    <div class="member-exit-box is-left is-row1">
                      <p class="member-name is-left is-row1">{{ grp.left[0] }}</p>
                    </div>
                    <div class="member-exit-box is-left is-row2">
                      <p class="member-name is-left is-row2">{{ grp.left[1] }}</p>
                    </div>
                    <div class="member-exit-box is-right is-row1">
                      <p class="member-name is-right is-row1">{{ grp.right[0] }}</p>
                    </div>
                    <div class="member-exit-box is-right is-row2">
                      <p class="member-name is-right is-row2">{{ grp.right[1] }}</p>
                    </div>
                  </div>
                </div>
                </div>
              </div>
            </div>
          </section>

          <!-- SECTION 8: Penutup THANK YOU. -->
          <section class="thankyou" id="thankyou" aria-label="Thank You">
            <div class="thankyou-stage">
              <div class="thankyou-exit">
                <h2 class="thankyou-title">THANK YOU.</h2>
              </div>
            </div>
          </section>
        </main>

        <!-- SECTION 9: Footer ELCIONE -->
        <footer class="end" aria-label="Footer ELCIONE">
          <div class="footer-inner">
            <div class="footer-top">
              <div class="footer-brand">
                <span class="footer-wordmark">ELCIONE</span>
                <span class="footer-sub">OURS MEMORY, kept on paper &amp; light</span>
              </div>

              <div class="footer-cols">
                <div class="footer-col">
                  <span class="footer-label">MENU</span>
                  <nav class="footer-list" aria-label="Navigasi footer">
                    <button type="button" @click="scrollToPictures">Pictures</button>
                    <button type="button" @click="scrollToStories">Stories</button>
                    <button type="button" @click="scrollToMember">Our Member</button>
                  </nav>
                </div>

                <div class="footer-col">
                  <span class="footer-label">ABOUT</span>
                  <div class="footer-list">
                    <span>Our photos and stories</span>
                    <span>From ordinary days</span>
                    <span>That we always remember</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="footer-bottom">
              <span class="footer-left">© 2027 ELCIONE</span>
              <span class="footer-center">thank you for scrolling</span>
            </div>
          </div>
        </footer>
      </div>
    </div>

    <div class="stories-blackout-bridge" aria-hidden="true"></div>
    <button
      v-if="audioNeedsUnlock"
      type="button"
      class="mobile-audio-unlock-btn"
      aria-live="polite"
      @click="unlockAndResumeAudio"
    >
      Tap untuk aktifkan suara
    </button>
  </div>
</template>
