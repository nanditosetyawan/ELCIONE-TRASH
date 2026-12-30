<script setup lang="ts">
// ============================================================================
// SECTION: IMPORT LIBRARY GSAP, PLUGIN, & DATA MODULAR PROYEK
// ============================================================================
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { tracks, loadTrackCovers, type Track } from './music/tracks'
import { ambienceSources } from './ambience/sounds'
import { storyLeadLetters, storyFinalS } from './stories/letters'
import { storyClusters, buildPiguraData } from './stories/pigura'
import { storyCaptions } from './stories/captions'
import { bab4VideoList } from './videos/list'
import { videoTitleLetters } from './videos/letters'
import {
  memberTitleLetters,
  memberUnifiedThreadFullD,
  memberStreamFlowKeyframes,
  memberLeadGlyphs,
  memberLeadName,
  memberBranchGroups,
  memberDrawPathExtendedD,
  memberDrawOrigEndPct,
  memberDrawDiagEndPct,
  memberDrawLeftTopPct,
  memberDrawTrunkTopPct
} from './member/data'
import {
  createThankYouFireworks,
  type FireworksDebugState
} from './thankyou/fireworks'
import StoriesGearTrigger from './cat-cursor/StoriesGearTrigger.vue'
import CatCursorSettingsModal from './cat-cursor/CatCursorSettingsModal.vue'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, DrawSVGPlugin, MorphSVGPlugin, MotionPathPlugin)
ScrollTrigger.config({ ignoreMobileResize: true })



// ============================================================================
// SECTION: STATE REAKTIF NAVBAR ISLAND & PEMUTAR MUSIK
// ============================================================================
const isIsland = ref(false)
const isHidden = ref(false)
const isMusicOpen = ref(false)
const searchQuery = ref('')
const currentTrackId = ref<number | null>(null)
const isPlaying = ref(false)
const isShuffle = ref(false)


// Menyaring daftar lagu berdasarkan kata kunci pencarian
const filteredTracks = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return tracks
  return tracks.filter(
    (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
  )
})


// Mengambil objek lagu yang sedang dipilih/diputar
const currentTrack = computed(
  () => tracks.find((t) => t.id === currentTrackId.value) ?? null
)



// ============================================================================
// SECTION: DATA TEKS & GALERI HALAMAN INTRO, PICTURES, & STAMP
// ============================================================================
// Teks halaman intro ("Hey everyone.") tepat sebelum SEE ALL
const introHiText = 'Hey everyone.'
const introDescText = 'A quiet archive of days we shared, small frames, familiar voices, and light worth keeping. Every ordinary afternoon lives on here, kept inside small prints and steady light.'


// Memecah kalimat menjadi kata & karakter agar animasi ketik tidak memotong kata di tengah baris
const introHiWords = introHiText.split(' ').map((word, wi, arr) => ({
  key: `hiw-${wi}`,
  chars: Array.from(word + (wi < arr.length - 1 ? '\u00A0' : ''))
}))
const introDescWords = introDescText.split(' ').map((word, wi, arr) => ({
  key: `w-${wi}`,
  chars: Array.from(word + (wi < arr.length - 1 ? '\u00A0' : ''))
}))


// Empat foto bertumpuk di sisi kanan halaman intro
const baseUrl = import.meta.env.BASE_URL
const introStackPhotos = [
  { id: 'ip1', src: `${import.meta.env.BASE_URL}photos/02-intro/intro-01.jpg`, tilt: -3 },
  { id: 'ip2', src: `${import.meta.env.BASE_URL}photos/02-intro/intro-02.jpg`, tilt: 2.5 },
  { id: 'ip3', src: `${import.meta.env.BASE_URL}photos/02-intro/intro-03.jpg`, tilt: -1 },
  { id: 'ip4', src: `${import.meta.env.BASE_URL}photos/02-intro/intro-04.jpg`, tilt: 3.5 }
]


// Stamp kalimat puitis di pojok kanan bawah Bab 2 & Bab 3
const stampLines = ['ordinary days,', 'laughter we keep']
const bab3StampLines = ['into the dark,', 'still laughing']


// Daftar 6 kartu foto horizontal Bab 3 beserta catatan di sisi belakang (saat hover)
const bab3CardsData: Array<{ id: string; cls: string; src: string; ratio: string; note: string }> = [
  {
    id: 'c1',
    cls: 'c1',
    src: `${import.meta.env.BASE_URL}photos/04-gallery-cards/card-01.jpg`,
    ratio: '16 / 10',
    note: 'Lorong kelas jam istirahat, tawa yang selalu bikin lupa waktu.'
  },
  {
    id: 'c2',
    cls: 'c2',
    src: `${import.meta.env.BASE_URL}photos/04-gallery-cards/card-02.jpg`,
    ratio: '3 / 4',
    note: 'Gerbang sekolah sore itu, langkah pelan sebelum pulang sendiri.'
  },
  {
    id: 'c3',
    cls: 'c3',
    src: `${import.meta.env.BASE_URL}photos/04-gallery-cards/card-03.jpg`,
    ratio: '4 / 3',
    note: 'Meja kayu penuh coretan, tempat obrolan receh tak ada habisnya.'
  },
  {
    id: 'c4',
    cls: 'c4',
    src: `${import.meta.env.BASE_URL}photos/04-gallery-cards/card-04.jpg`,
    ratio: '16 / 9',
    note: 'Tangga belakang yang hangat, duduk lama sambil menunggu hujan.'
  },
  {
    id: 'c5',
    cls: 'c5',
    src: `${import.meta.env.BASE_URL}photos/04-gallery-cards/card-05.jpg`,
    ratio: '4 / 3',
    note: 'Tengah lapangan siang terik, tetap kumpul demi satu cerita lucu.'
  },
  {
    id: 'c6',
    cls: 'c6',
    src: `${import.meta.env.BASE_URL}photos/04-gallery-cards/card-06.jpg`,
    ratio: '16 / 10',
    note: 'Sore terakhir di halaman, semua masih tertawa seperti biasa.'
  }
]
// ============================================================================
// SECTION: STATE & KONTROL PEMUTAR VIDEO STACKED CARDS (BAB 4)
// ============================================================================
const bab4Videos = bab4VideoList

interface VideoPlayerState {
  isPlaying: boolean
  currentTime: number
  duration: number
  controlsVisible: boolean
  isScrubbing: boolean
  hasActivated: boolean
}

const videoStates = reactive<Record<string, VideoPlayerState>>(
  Object.fromEntries(
    bab4Videos.map((v) => [
      v.id,
      { isPlaying: false, currentTime: 0, duration: 0, controlsVisible: false, isScrubbing: false, hasActivated: false }
    ])
  )
)

const fullscreenVideoId = ref<string | null>(null)
const thankYouFireworksEl = ref<HTMLCanvasElement | null>(null)
const videoElMap = new Map<string, HTMLVideoElement>()
const playerElMap = new Map<string, HTMLElement>()
const videoIdleTimers = new Map<string, number>()


// Menyimpan referensi elemen DOM <video>
const setVideoEl = (id: string, el: unknown) => {
  if (el instanceof HTMLVideoElement) videoElMap.set(id, el)
  else videoElMap.delete(id)
}


// Menyimpan referensi elemen wrapper .vcard-player (untuk fullscreen)
const setPlayerEl = (id: string, el: unknown) => {
  if (el instanceof HTMLElement) playerElMap.set(id, el)
  else playerElMap.delete(id)
}


// Membatalkan timer auto-hide kontrol video
const clearVideoIdleTimer = (id: string) => {
  const timer = videoIdleTimers.get(id)
  if (timer !== undefined) {
    window.clearTimeout(timer)
    videoIdleTimers.delete(id)
  }
}


// Menyembunyikan kontrol video otomatis setelah kursor diam selama 4 detik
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


// Memunculkan kontrol saat kursor bergerak/hover di video yang sedang play/fullscreen
const revealVideoControls = (id: string) => {
  const st = videoStates[id]
  if (!st || (!st.isPlaying && fullscreenVideoId.value !== id)) return
  st.controlsVisible = true
  scheduleVideoIdleHide(id)
}


// Menyembunyikan kontrol segera saat kursor keluar dari frame video
const hideVideoControlsOnLeave = (id: string) => {
  const st = videoStates[id]
  if (!st || st.isScrubbing || fullscreenVideoId.value === id) return
  clearVideoIdleTimer(id)
  st.controlsVisible = false
}


// Play/pause video (sekaligus menjeda video lain agar hanya 1 video berbunyi)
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
    if (!st.hasActivated) {
      const targetMeta = bab4Videos.find((item) => item.id === id)
      st.hasActivated = true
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
    vid.play().catch(() => {})
    revealVideoControls(id)
  } else {
    vid.pause()
    clearVideoIdleTimer(id)
    st.controlsVisible = true
    scheduleVideoIdleHide(id)
  }
}


// Menyinkronkan status play/pause video dan meredupkan suara musik/ambience otomatis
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


// Mengisi total durasi video saat metadata selesai dimuat
const onVideoLoadedMeta = (id: string, e: Event) => {
  const vid = e.target as HTMLVideoElement
  const st = videoStates[id]
  if (st && Number.isFinite(vid.duration)) {
    st.duration = vid.duration
  }
}


// Memperbarui posisi waktu berjalan pada slider scrub video
const onVideoTimeUpdate = (id: string, e: Event) => {
  const vid = e.target as HTMLVideoElement
  const st = videoStates[id]
  if (!st || st.isScrubbing) return
  st.currentTime = vid.currentTime
  if (Number.isFinite(vid.duration) && vid.duration > 0) {
    st.duration = vid.duration
  }
}


// Menghitung persentase posisi slider durasi video (0-100%)
const getVideoProgressPct = (id: string) => {
  const st = videoStates[id]
  if (!st || !st.duration) return 0
  return Math.max(0, Math.min(100, (st.currentTime / st.duration) * 100))
}


// Mengubah posisi waktu video berdasarkan posisi klik/seret pointer pada slider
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


// Memulai sesi geser durasi video (mengabaikan klik kanan mouse)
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


// Melanjutkan geser durasi selama pointer masih ditekan
const moveVideoScrub = (id: string, e: PointerEvent) => {
  const st = videoStates[id]
  if (!st || !st.isScrubbing) return
  e.stopPropagation()
  seekVideoFromPointer(id, e)
}


// Mengakhiri sesi geser durasi video dan melepaskan pointer capture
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


// Masuk atau keluar dari mode layar penuh pemutar video
const toggleVideoFullscreen = (id: string) => {
  const player = playerElMap.get(id)
  if (!player) return
  if (document.fullscreenElement === player) {
    document.exitFullscreen?.().catch(() => {})
  } else {
    player.requestFullscreen?.().catch(() => {})
  }
  revealVideoControls(id)
}


// Melacak perubahan fullscreen DOM supaya ikon & cursor sinkron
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


// Mengubah detik angka menjadi format m:ss (contoh 1:05)
const formatVideoTime = (sec: number) => {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00'
  const total = Math.floor(sec)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s < 10 ? '0' : ''}${s}`
}



// ============================================================================
// SECTION: ENGINE AUDIO (AMBIENCE PICTURES & MUSIK NAVBAR)
// ============================================================================
const isAmbiencePlaying = ref(false)
let ambienceEl: HTMLAudioElement | null = null
let audioEl: HTMLAudioElement | null = null
let closeDelayTimer: number | null = null


// Mengatur keseimbangan volume otomatis (video 100% -> musik/ambience 6%; ambience aktif -> musik 10%, ambience 100%)
const syncNavbarMusicVolume = (immediate = false) => {
  const hasPlayingVideo = Object.values(videoStates).some((s) => s.isPlaying)
  const targetMusicVol = hasPlayingVideo ? 0.06 : isAmbiencePlaying.value ? 0.1 : 1
  const targetAmbienceVol = hasPlayingVideo ? 0.06 : 1

  if (audioEl) {
    gsap.killTweensOf(audioEl)
    if (immediate) {
      audioEl.volume = targetMusicVol
    } else {
      gsap.to(audioEl, {
        volume: targetMusicVol,
        duration: hasPlayingVideo ? 0.35 : 0.45,
        ease: 'power2.out',
        overwrite: 'auto'
      })
    }
  }

  if (ambienceEl) {
    gsap.killTweensOf(ambienceEl)
    if (immediate) {
      ambienceEl.volume = targetAmbienceVol
    } else {
      gsap.to(ambienceEl, {
        volume: targetAmbienceVol,
        duration: hasPlayingVideo ? 0.35 : 0.45,
        ease: 'power2.out',
        overwrite: 'auto'
      })
    }
  }
}

// Putar atau jeda suara ambience di bagian Pictures
const toggleAmbience = () => {
  isAmbiencePlaying.value = !isAmbiencePlaying.value

  const src = ambienceSources[0]
  if (!src) {
    syncNavbarMusicVolume()
    return
  }

  if (isAmbiencePlaying.value) {
    if (!ambienceEl) {
      ambienceEl = new Audio(src)
      if ('disableRemotePlayback' in ambienceEl) {
        ambienceEl.disableRemotePlayback = true
      }
      ambienceEl.onended = () => {
        isAmbiencePlaying.value = false
        syncNavbarMusicVolume()
      }
    }
    syncNavbarMusicVolume(true)
    ambienceEl.play().catch(() => {})
  } else if (ambienceEl) {
    ambienceEl.pause()
    syncNavbarMusicVolume()
  }
}


// Menghentikan audio musik navbar
const stopAudioEngine = () => {
  if (audioEl) {
    audioEl.pause()
    audioEl.onended = null
  }
}


// Memilih lagu berikutnya atau acak sesuai mode shuffle
const pickNextTrack = (list: Track[], currentId: number | null, dir: -1 | 1 = 1): Track | null => {
  if (list.length === 0) return null
  if (list.length === 1) return list[0]
  if (isShuffle.value) {
    const candidates = list.filter((t) => t.id !== currentId)
    return candidates[Math.floor(Math.random() * candidates.length)]
  }
  const idx = list.findIndex((t) => t.id === currentId)
  const nextIdx = idx === -1 ? 0 : (idx + dir + list.length) % list.length
  return list[nextIdx]
}


// Lanjut otomatis ke track berikutnya saat lagu berakhir
const advanceNextTrack = (current: Track) => {
  if (!isPlaying.value) return
  const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks
  if (list.length <= 1) {
    startTrackAudio(current)
    return
  }
  const nextTrack = pickNextTrack(list, current.id, 1)
  if (!nextTrack) return
  currentTrackId.value = nextTrack.id
  startTrackAudio(nextTrack)
}


// Memulai pemutaran audio musik dari track yang dipilih
const startTrackAudio = (track: Track) => {
  loadTrackCovers()
  stopAudioEngine()
  if (!audioEl) {
    audioEl = new Audio()
    if ('disableRemotePlayback' in audioEl) {
      audioEl.disableRemotePlayback = true
    }
  }
  const targetHref = new URL(track.src, window.location.href).href
  if (audioEl.src !== targetHref) {
    audioEl.src = track.src
  } else {
    audioEl.currentTime = 0
  }
  audioEl.onended = () => advanceNextTrack(track)
  syncNavbarMusicVolume(true)
  audioEl.play().catch(() => {})
}


// Tombol play/pause per baris track musik
const toggleTrackPlay = (track: Track) => {
  loadTrackCovers()
  if (currentTrackId.value === track.id) {
    if (isPlaying.value) {
      isPlaying.value = false
      stopAudioEngine()
    } else {
      isPlaying.value = true
      startTrackAudio(track)
    }
    return
  }
  currentTrackId.value = track.id
  isPlaying.value = true
  startTrackAudio(track)
}


// Lompat ke lagu sebelumnya/berikutnya
const skipTrack = (dir: -1 | 1) => {
  const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks
  const next = pickNextTrack(list, currentTrackId.value, dir)
  if (!next) return
  currentTrackId.value = next.id
  isPlaying.value = true
  startTrackAudio(next)
}


// Membuka/menutup jendela daftar musik dari island navbar
const toggleMusicPopover = () => {
  if (!isIsland.value) return
  isMusicOpen.value = !isMusicOpen.value
  if (isMusicOpen.value) {
    loadTrackCovers()
  }
}


// Membatalkan timer tutup otomatis pop-over musik saat kursor masuk kembali
const cancelAutoClose = () => {
  if (closeDelayTimer !== null) {
    window.clearTimeout(closeDelayTimer)
    closeDelayTimer = null
  }
}


// Kontrol sakelar lampu tidur interaktif (tarik tali) + efek mati lampu & senter kursor di Cluster 7
const isStoryLampOn = ref(false)
const isCatSettingsOpen = ref(false)
const openCatSettings = () => {
  isCatSettingsOpen.value = true
  smoother?.paused(true)
}
const closeCatSettings = () => {
  isCatSettingsOpen.value = false
  smoother?.paused(false)
}
let storyLampCordTl: gsap.core.Timeline | null = null
let requestStoryBlackoutToggle: ((nextOn: boolean, clientX?: number, clientY?: number) => void) | null = null
const pullStoryLamp = (event: MouseEvent) => {
  const btn = event.currentTarget as HTMLElement | null
  const cordGroup = btn?.querySelector('.story-lamp-cord-group') as SVGGElement | null
  const shadeGroup = btn?.querySelector('.story-lamp-shade-group') as SVGGElement | null
  const nextState = !isStoryLampOn.value
  const cx = event.clientX
  const cy = event.clientY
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
  tl.call(() => {
    if (requestStoryBlackoutToggle) {
      requestStoryBlackoutToggle(nextState, cx, cy)
    } else {
      isStoryLampOn.value = nextState
    }
  }, undefined, 0.10)
  tl.to(cordGroup, { y: 0, duration: 0.28, ease: 'back.out(2.2)' }, 0.11)
  if (shadeGroup) {
    tl.to(shadeGroup, { rotation: 0, duration: 0.30, ease: 'elastic.out(1, 0.55)' }, 0.11)
  }
}


// Menutup pop-over musik otomatis setelah jeda 220ms saat kursor keluar
const scheduleAutoClose = () => {
  cancelAutoClose()
  closeDelayTimer = window.setTimeout(() => {
    isMusicOpen.value = false
  }, 220)
}



// ============================================================================
// SECTION: DATA STORY CLUSTER, NAVIGASI NAVBAR, & SKALA VIEWPORT AMAN
// ============================================================================
// Membangun seluruh data morph 3D pigura Our Stories
const storyClusterList = storyClusters.map((c) => ({
  clusterId: c.clusterId,
  cx: c.cx,
  cy: c.cy,
  piguras: c.piguras.map((p) => buildPiguraData(p))
}))
const hoverCleanups: Array<() => void> = [
  () => {
    storyLampCordTl?.kill()
    storyLampCordTl = null
  }
]


// Tutup jendela musik dengan tombol Escape
const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isMusicOpen.value) {
    isMusicOpen.value = false
  }
}


let smoother: ScrollSmoother | null = null
let ctx: gsap.Context
let lastScrollY = 0
let downStartTime: number | null = null


// Mengatur transformasi navbar full -> floating pill island & auto-hide saat scroll turun 5 detik
const handleScroll = (currentY: number) => {
  const nextIsland = currentY > 30
  if (!nextIsland && isMusicOpen.value) {
    isMusicOpen.value = false
  }
  isIsland.value = nextIsland

  if (currentY <= 30) {
    isHidden.value = false
    downStartTime = null
    lastScrollY = currentY
    return
  }

  if (currentY > lastScrollY + 1) {
    // Scrolling down
    if (downStartTime === null) {
      downStartTime = Date.now()
    } else if (Date.now() - downStartTime >= 5000) {
      isHidden.value = true
      isMusicOpen.value = false
    }
  } else if (currentY < lastScrollY - 2) {
    // Scrolling up even a little bit
    isHidden.value = false
    downStartTime = null
  }

  lastScrollY = currentY
}


// Scroll kembali ke paling atas (#hero)
const scrollToTop = () => {
  if (smoother) {
    smoother.scrollTo(0, true)
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}


// Scroll langsung ke Pictures (#bab2), melewati #intro
const scrollToPictures = () => {
  if (smoother) {
    smoother.scrollTo('#bab2', true, 'top top')
  } else {
    document.querySelector('#bab2')?.scrollIntoView({ behavior: 'smooth' })
  }
}


// Scroll menuju Our Stories (#stories)
const scrollToStories = () => {
  if (smoother) {
    smoother.scrollTo('#stories', true, 'top top')
  } else {
    document.querySelector('#stories')?.scrollIntoView({ behavior: 'smooth' })
  }
}


// Scroll menuju Our Member (#bab5)
const scrollToMember = () => {
  if (smoother) {
    smoother.scrollTo('#bab5', true, 'top top')
  } else {
    document.querySelector('#bab5')?.scrollIntoView({ behavior: 'smooth' })
  }
}


// Patokan viewport CSS asli laptop desain (1900x914 fisik @ 125% Windows DPI = 1520x731 CSS px, rasio 2.08:1)
const REF_STAGE_W = 1520
const REF_STAGE_H = 731
const getViewportWidth = () => document.documentElement.clientWidth || window.innerWidth
const getUiScale = () => Math.min(getViewportWidth() / REF_STAGE_W, window.innerHeight / REF_STAGE_H)



// ============================================================================
// SECTION: LIFECYCLE ONMOUNTED (PELINDUNG DOM, SCROLLSMOOTHER, & TIMELINE GSAP)
// ============================================================================
onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  let removeRefreshInitListener: (() => void) | null = null
  let resizeRafId: number | null = null
  const syncRootViewportVars = () => {
    const vw = getViewportWidth()
    const vh = window.innerHeight
    const rootStyle = document.documentElement.style
    rootStyle.setProperty('--vw', `${vw}px`)
    rootStyle.setProperty('--vh', `${vh}px`)
  }
  // Ambil warna cerah & gelap proyek langsung dari elemen proyek tanpa menulis kode warna baru
  const bodyStyles = window.getComputedStyle(document.body)
  const cardShadeEl = document.querySelector('.card-shade') as HTMLElement | null
  const lightSectionBg = bodyStyles.backgroundColor
  const darkSectionBg = cardShadeEl ? window.getComputedStyle(cardShadeEl).backgroundColor : bodyStyles.color
  document.documentElement.style.setProperty('--surface-light', lightSectionBg)
  document.documentElement.style.setProperty('--surface-dark', darkSectionBg)
  let onLiveResizeSync: () => void = syncRootViewportVars
  const handleWindowResize = () => {
    if (resizeRafId !== null) return
    resizeRafId = window.requestAnimationFrame(() => {
      resizeRafId = null
      onLiveResizeSync()
    })
  }
  syncRootViewportVars()
  window.addEventListener('resize', handleWindowResize, { passive: true })

  // Pelindung global UI & media (teks anti-blok kecuali form/input; media/SVG anti klik-kanan & drag; otomatis berlaku untuk elemen baru)
  const MEDIA_GUARD_SELECTOR =
    'img, video, picture, canvas, svg, image, .ph, .card, .vcard, .vcard-player, .track-cover, .nav-disc-wrap, #hero, .stories-viewport, .c-pigura-group, .c-pigura-exit, [data-media-guard]'
  const EDITABLE_SELECTOR =
    'input, textarea, select, [contenteditable="true"], [contenteditable=""], [data-allow-select]'
  const resolveGuardEl = (target: EventTarget | null): Element | null => {
    if (target instanceof Element) return target
    if (target instanceof Node) return target.parentElement
    return null
  }
  const MEDIA_DRAGGABLE_SELECTOR = 'img, video, picture, canvas, svg, image'
  const MEDIA_NOINDEX_SELECTOR = 'img, video, picture, canvas, svg, image, .c-pigura-group, [data-media-guard]'
  const applyMediaAttrs = (node: Element) => {
    const needsDraggable = node.matches(MEDIA_DRAGGABLE_SELECTOR)
    if (
      node.hasAttribute('data-media-noindex') &&
      (!needsDraggable || node.getAttribute('draggable') === 'false')
    ) {
      return
    }
    if (needsDraggable) {
      if (node.getAttribute('draggable') !== 'true') node.setAttribute('draggable', 'false')
    }
    if (node.matches(MEDIA_NOINDEX_SELECTOR)) {
      if (!node.hasAttribute('data-nosnippet')) node.setAttribute('data-nosnippet', '')
      if (!node.hasAttribute('data-media-noindex')) node.setAttribute('data-media-noindex', 'true')
    }
    if (node.tagName === 'IMG' && !node.hasAttribute('referrerpolicy')) {
      node.setAttribute('referrerpolicy', 'no-referrer')
    }
    if (node.tagName === 'VIDEO') {
      if (!node.hasAttribute('controlslist')) node.setAttribute('controlslist', 'nodownload noremoteplayback')
      if (!node.hasAttribute('disablepictureinpicture')) node.setAttribute('disablepictureinpicture', '')
      if (!node.hasAttribute('disableremoteplayback')) node.setAttribute('disableremoteplayback', '')
    }
  }
  const lockMediaDragAttrs = (root: ParentNode) => {
    if (root instanceof Element) applyMediaAttrs(root)
    root.querySelectorAll(MEDIA_NOINDEX_SELECTOR).forEach(applyMediaAttrs)
  }
  lockMediaDragAttrs(document.body)
  const mediaGuardObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const added of m.addedNodes) {
        if (added instanceof Element) lockMediaDragAttrs(added)
      }
    }
  })
  mediaGuardObserver.observe(document.body, { childList: true, subtree: true })

  const onGuardContextMenu = (e: MouseEvent) => {
    const el = resolveGuardEl(e.target)
    if (!el || el.closest(EDITABLE_SELECTOR)) return
    if (el.closest(MEDIA_GUARD_SELECTOR)) e.preventDefault()
  }
  const onGuardDragStart = (e: DragEvent) => {
    const el = resolveGuardEl(e.target)
    if (!el || el.closest(EDITABLE_SELECTOR) || el.closest('[draggable="true"]')) return
    e.preventDefault()
  }
  const onGuardSelectStart = (e: Event) => {
    const el = resolveGuardEl(e.target)
    if (!el || el.closest(EDITABLE_SELECTOR)) return
    e.preventDefault()
  }
  document.addEventListener('contextmenu', onGuardContextMenu, true)
  document.addEventListener('dragstart', onGuardDragStart, true)
  document.addEventListener('selectstart', onGuardSelectStart, true)

  // --------------------------------------------------------------------------
  // GSAP CONTEXT: ANIMASI SCROLL & TIMELINE SEMUA SECTION
  // --------------------------------------------------------------------------
  ctx = gsap.context(() => {

// ============================================================================
// SECTION: SCROLLSMOOTHER & ANIMASI HERO (ELCIONE UTAMA)
// ============================================================================
// Inisialisasi ScrollSmoother untuk scroll halus berlapis parallax
smoother = ScrollSmoother.create({
  wrapper: '#smooth-wrapper',
  content: '#smooth-content',
  smooth: 1.4,
  effects: true,
  onUpdate: (self) => handleScroll(self.scrollTop())
});


// Transisi hero: teks ELCIONE memudar & mengecil saat halaman intro naik menutupi hero
gsap.set('#hero .hero-copy',{transformOrigin:'50% 0%',force3D:true});
gsap.to('#hero .hero-copy',{opacity:0,scale:.48,ease:'none',force3D:true,
  scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true}});
gsap.to('#hero .scroll',{opacity:0,y:()=>-60*getUiScale(),ease:'none',
  scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true,invalidateOnRefresh:true}});
ScrollTrigger.create({trigger:'#hero',start:'top top',end:'+=100%',pin:true,pinSpacing:false});
ScrollTrigger.create({trigger:'#hero',start:'top bottom',end:'bottom top',toggleClass:'is-in-view'});



// ============================================================================
// SECTION: ANIMASI HALAMAN INTRO ("Hey everyone.") SEBELUM SEE ALL
// ============================================================================
// Scrub dua arah mulus: masuk dengan efek ketik & blur foto, serta mundur halus saat scroll ke atas
const reduceIntroMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.set('.intro-hi-ch', { opacity: 0 });
gsap.set('.intro-desc-ch', { opacity: 0 });
const introInTl = gsap.timeline({
  scrollTrigger: {
    trigger: '#intro',
    start: 'top 52%',
    end: 'top 2%',
    scrub: true,
    invalidateOnRefresh: true
  }
});
introInTl
  .to('.intro-hi-ch', { opacity: 1, stagger: 0.036, duration: 0.04, ease: 'none' }, 0)
  .to('.intro-desc-ch', { opacity: 1, stagger: 0.004, duration: 0.03, ease: 'none' }, 0.24);
introStackPhotos.forEach((p, idx) => {
  introInTl.fromTo(
    '#' + p.id,
    {
      opacity: 0,
      x: () => (reduceIntroMotion ? 0 : (idx % 2 === 0 ? -40 : 40) * getUiScale()),
      y: () => (reduceIntroMotion ? 0 : (24 + idx * 9) * getUiScale()),
      scale: reduceIntroMotion ? 1 : 0.86,
      rotate: p.tilt + (idx % 2 === 0 ? -4 : 4),
      filter: reduceIntroMotion ? 'blur(0px)' : 'blur(14px)'
    },
    {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotate: p.tilt,
      filter: 'blur(0px)',
      duration: 0.44,
      ease: 'power2.out'
    },
    0.16 + idx * 0.13
  );
});
const introExits: Array<{ sel: string; x: number; y: number; rot?: number; scale?: number }> = [
  { sel: '.intro-hi-exit', x: -380, y: -160 },
  { sel: '.intro-desc-exit', x: -240, y: -230, scale: 0.94 },
  { sel: '#ip1 .intro-stack-roll', x: -40, y: -290, rot: -18 },
  { sel: '#ip2 .intro-stack-roll', x: 340, y: -210, rot: 22 },
  { sel: '#ip3 .intro-stack-roll', x: 290, y: -170, rot: -16 },
  { sel: '#ip4 .intro-stack-roll', x: 390, y: -130, rot: 24 }
];
introExits.forEach(({ sel, x, y, rot, scale }) => {
  gsap.to(sel, {
    x: () => (reduceIntroMotion ? 0 : x * getUiScale()),
    y: () => (reduceIntroMotion ? 0 : y * getUiScale()),
    rotation: reduceIntroMotion ? 0 : (rot ?? 0),
    scale: scale ?? 1,
    opacity: 0,
    filter: () => (reduceIntroMotion ? 'blur(0px)' : 'blur(8px)'),
    ease: 'none',
    scrollTrigger: {
      trigger: '#bab2',
      start: 'top 95%',
      end: 'top 62%',
      scrub: true,
      invalidateOnRefresh: true
    }
  });
});



// ============================================================================
// SECTION: ANIMASI BAB 2 ("SEE ALL" & 7 FOTO BERANTAKAN + AMBIENCE)
// ============================================================================
// Judul SEE ALL muncul halus lalu meredup saat ke-7 foto masuk bergiliran ke layar
ScrollTrigger.create({trigger:'#bab2',start:'top bottom',end:'bottom top',toggleClass:'is-in-view'});
gsap.set('.title2-wrap', { xPercent: -50, yPercent: -50 });
gsap.fromTo('.title2-wrap',
  { opacity: 0, scale: .82, y: () => 40 * getUiScale(), filter: 'blur(10px)' },
  { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out',
    scrollTrigger: { trigger: '#bab2', start: 'top 62%', end: 'top 10%', scrub: 1, invalidateOnRefresh: true } }
);
const order=[1,2,3,4,5,6,8],tilts: Record<number, number> = {1:0,2:-1,3:1,4:0,5:0,6:0,8:0};
const enterFrom: Record<number, gsap.TweenVars> = {
  1: { opacity:0, y:()=>-70*getUiScale(), scale:.72, filter:'blur(12px)' },
  2: { opacity:0, x:()=>-140*getUiScale(), y:()=>30*getUiScale(), rotate:-6, scale:.85, filter:'blur(12px)' },
  3: { opacity:0, x:()=>140*getUiScale(), y:()=>30*getUiScale(), rotate:6, scale:.85, filter:'blur(12px)' },
  4: { opacity:0, y:()=>130*getUiScale(), scale:.78, filter:'blur(12px)' },
  5: { opacity:0, x:()=>90*getUiScale(), y:()=>50*getUiScale(), scale:.55, rotate:5, filter:'blur(12px)' },
  6: { opacity:0, x:()=>-100*getUiScale(), y:()=>100*getUiScale(), scale:.75, rotate:-4, filter:'blur(12px)' },
  8: { opacity:0, scale:.55, y:()=>40*getUiScale(), filter:'blur(16px)' }
};
const tl2=gsap.timeline({scrollTrigger:{trigger:'#bab2',start:'top top',end:()=>'+='+Math.round(4.6*REF_STAGE_H*getUiScale()),scrub:1,pin:true,invalidateOnRefresh:true}});
tl2.to({},{duration:.8});
tl2.to('#title2',{opacity:0,scale:.6,filter:'blur(14px)',duration:1.4,ease:'power3.in',immediateRender:false});
tl2.to({},{duration:.6});
gsap.set('.bab2 .stamp .ch', { opacity: 0 });
order.forEach((n, idx)=>{
  tl2.fromTo('#p'+n, enterFrom[n],
    {opacity:1,x:0,y:0,scale:1,rotate:tilts[n],filter:'blur(0px)',duration:1,ease:'power3.out'});
  if (idx === order.length - 1) {
    tl2.to('.bab2 .stamp',{opacity:1,duration:.1,
      onStart:()=>{ gsap.fromTo('.bab2 .stamp .ch',{opacity:0},{opacity:1,stagger:.03,duration:.02,ease:'none',overwrite:true}) },
      onReverseComplete:()=>{ gsap.set('.bab2 .stamp .ch',{opacity:0}) }
    },'<');
    // Parallax lag GSAP: tombol sound kiri menyusul lebih telat di belakang foto terakhir (#p8)
    tl2.fromTo('.speaker-icon',
      { opacity: 0, x: () => -18 * getUiScale(), y: () => 56 * getUiScale(), scale: .86, force3D: true },
      { opacity: 1, x: 0, y: 0, scale: 1, duration: 1.05, ease: 'power2.out', force3D: true },
      '<+=0.42'
    );
  }
  tl2.to({},{duration:.45});
});
// Transisi keluar Bab 2 menuju Bab 3: foto menggulung keluar parallax + perubahan background cerah -> gelap
const exitRolls: Array<{ sel: string; x: number; y: number; rot: number }> = [
  { sel: '#p1 .ph-roll', x: -160, y: -220, rot: -32 },
  { sel: '#p2 .ph-roll', x: -280, y: -200, rot: -45 },
  { sel: '#p3 .ph-roll', x: 280, y: -210, rot: 44 },
  { sel: '#p5 .ph-roll', x: 300, y: -140, rot: 48 },
  { sel: '#p8 .ph-roll', x: 140, y: -160, rot: 26 },
  { sel: '#p6 .ph-roll', x: -260, y: -95, rot: -38 },
  { sel: '#p4 .ph-roll', x: 240, y: -80, rot: 36 },
  { sel: '.speaker-roll', x: -180, y: -55, rot: -42 },
  { sel: '.stamp-roll', x: 180, y: -55, rot: 24 }
];
exitRolls.forEach(({ sel, x, y, rot }) => {
  gsap.to(sel, {
    x: () => x * getUiScale(),
    y: () => y * getUiScale(),
    rotation: rot,
    opacity: 0,
    ease: 'none',
    scrollTrigger: { trigger: '#bab3', start: 'top 100%', end: 'top 52%', scrub: true, invalidateOnRefresh: true }
  });
});
gsap.fromTo('body, #smooth-wrapper, #bab2',{backgroundColor:'#f7f2e9'},{backgroundColor:'#17140f',ease:'none',
  scrollTrigger:{trigger:'#bab3',start:'top 80%',end:'top 20%',scrub:true}});
gsap.to('body, #smooth-wrapper, #bab2',{backgroundColor:'#f7f2e9',ease:'none',immediateRender:false,
  scrollTrigger:{trigger:'#stories',start:'top 80%',end:'top 20%',scrub:true}});
// ============================================================================
// SECTION: ANIMASI BAB 3 (GALERI HORIZONTAL 3D + HOVER FLIP KERTAS FOTO)
// ============================================================================
// Scroll horizontal #track dengan perspektif 3D dan rotasi bolak-balik kartu kertas foto
const track=document.querySelector('#track');
if (track) {
  const getScrollDist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
  const bab3Cards = Array.from(document.querySelectorAll('#bab3 .card')) as HTMLElement[];
  const card3dList = bab3Cards
    .map((card) => ({ card, el: card.querySelector('.card-3d') as HTMLElement | null }))
    .filter((item): item is { card: HTMLElement; el: HTMLElement } => item.el !== null);

  card3dList.forEach(({ el }) => gsap.set(el, { transformOrigin: 'center center', transformPerspective: 1200, force3D: true }));

  const updateCards3D = () => {
    const vw = getViewportWidth();
    const half = vw * 0.5;
    const span = Math.min(vw, REF_STAGE_W * getUiScale()) * 0.65;
    const rects = card3dList.map(({ card }) => card.getBoundingClientRect());
    for (let i = 0; i < card3dList.length; i++) {
      const rect = rects[i];
      const center = rect.left + rect.width * 0.5;
      const t = gsap.utils.clamp(-1, 1, (center - half) / span);
      gsap.set(card3dList[i].el, {
        rotateY: 8 * t,
        scale: 1 - 0.04 * Math.abs(t),
        transformPerspective: 1200,
        force3D: true
      });
    }
  };

  gsap.to(track,{x:()=>-getScrollDist(),ease:'none',force3D:true,
    onUpdate: updateCards3D,
    scrollTrigger:{trigger:'#bab3',start:'top top',end:()=>'+='+getScrollDist(),scrub:true,pin:true,anticipatePin:1,invalidateOnRefresh:true,
      onEnter: updateCards3D,
      onEnterBack: updateCards3D,
      onRefresh: updateCards3D
    }});

  gsap.fromTo('#bab3 .card-enter',
    { y: () => 80 * getUiScale(), scale: .92, opacity: 0 },
    { y: 0, scale: 1, opacity: 1, stagger: .06, ease: 'none', force3D: true,
      scrollTrigger: { trigger: '#bab3', start: 'top 62%', end: 'top 18%', scrub: true, invalidateOnRefresh: true } }
  );

  // Hover 60fps GSAP: efek suram + zoom dulu, lalu berputar 3D campuran kanan/kiri/sudut ke sisi belakang polosan putih
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flipVariants: Array<{ dirY: number; midX: number; midZ: number }> = [
    { dirY: 1, midX: 11, midZ: 4 },
    { dirY: -1, midX: -12, midZ: -4 },
    { dirY: 1, midX: -14, midZ: -5 },
    { dirY: -1, midX: 13, midZ: 4 },
    { dirY: 1, midX: 9, midZ: -4 },
    { dirY: -1, midX: -10, midZ: 5 }
  ];

  bab3Cards.forEach((card, idx) => {
    const flipEl = card.querySelector('.card-flip') as HTMLElement | null;
    const frontEl = card.querySelector('.card-front') as HTMLElement | null;
    const backEl = card.querySelector('.card-back') as HTMLElement | null;
    const imgEl = card.querySelector('.card-front img') as HTMLImageElement | null;
    const shadeEl = card.querySelector('.card-shade') as HTMLElement | null;
    if (!flipEl || !frontEl || !backEl || !imgEl || !shadeEl) return;

    gsap.set(flipEl, { transformOrigin: 'center center', transformPerspective: 1200, transformStyle: 'preserve-3d', force3D: true });
    gsap.set(shadeEl, { opacity: 0, force3D: true });
    gsap.set(imgEl, { scale: 1, transformOrigin: 'center center', force3D: true });
    if (reduceMotion) gsap.set(backEl, { opacity: 0 });

    let activeVariant = flipVariants[idx % flipVariants.length];
    let lastVariantIdx = idx % flipVariants.length;

    const buildHoverTl = (variant: { dirY: number; midX: number; midZ: number }) => {
      const tl = gsap.timeline({ paused: true });
      if (reduceMotion) {
        tl.to(shadeEl, { opacity: 0.28, duration: 0.16, ease: 'power2.out' })
          .to(imgEl, { scale: 1.03, duration: 0.18, ease: 'power2.out' }, '<')
          .to(backEl, { opacity: 1, duration: 0.24, ease: 'power2.out' }, '+=0.04');
        return tl;
      }
      // 1. Efek suram + zoom cepat terlebih dahulu
      tl.to(shadeEl, { opacity: 0.34, duration: 0.13, ease: 'power2.out' }, 0)
        .to(imgEl, { scale: 1.07, duration: 0.14, ease: 'power2.out' }, 0)
        .to(flipEl, { scale: 1.035, duration: 0.14, ease: 'power2.out' }, 0)
        // 2. Putar 3D cepat & mulus; saat masuk ke sisi belakang putih, zoom gambar & kartu kembali off (scale: 1)
        .to(flipEl, {
          rotationY: 90 * variant.dirY,
          rotationX: variant.midX,
          rotationZ: variant.midZ,
          scale: 1.04,
          duration: 0.15,
          ease: 'power2.in'
        }, 0.13)
        .to(flipEl, {
          rotationY: 180 * variant.dirY,
          rotationX: 0,
          rotationZ: 0,
          scale: 1,
          duration: 0.17,
          ease: 'power2.out'
        }, 0.28)
        .to(imgEl, { scale: 1, duration: 0.15, ease: 'power2.out' }, 0.28)
        .to(shadeEl, { opacity: 0, duration: 0.14, ease: 'power2.out' }, 0.28);
      return tl;
    };

    let hoverTl = buildHoverTl(activeVariant);

    const onEnter = () => {
      if (!hoverTl.isActive() && hoverTl.progress() === 0) {
        let nextIdx = Math.floor(Math.random() * flipVariants.length);
        if (flipVariants.length > 1 && nextIdx === lastVariantIdx) {
          nextIdx = (nextIdx + 1) % flipVariants.length;
        }
        lastVariantIdx = nextIdx;
        activeVariant = flipVariants[nextIdx];
        hoverTl.kill();
        hoverTl = buildHoverTl(activeVariant);
      }
      hoverTl.timeScale(1).play();
    };

    const onLeave = () => {
      hoverTl.timeScale(1.35).reverse();
    };

    card.addEventListener('mouseenter', onEnter);
    card.addEventListener('mouseleave', onLeave);
    hoverCleanups.push(() => {
      card.removeEventListener('mouseenter', onEnter);
      card.removeEventListener('mouseleave', onLeave);
      hoverTl.kill();
    });
  });

  // Exit parallax bab 3 ke OUR STORIES: aktif bersamaan saat tulisan OUR STORIES mulai berjalan; atas lebih cepat ke atas dari bawah
  const cardExitOffsets: Record<number, number> = {
    0: -260, // c1 (16:10)
    1: -300, // c2 (3:4)
    2: -280, // c3 (4:3)
    3: -240, // c4 (16:9)
    4: -275, // c5 (4:3)
    5: -265  // c6 (16:10)
  };
  bab3Cards.forEach((card, idx) => {
    const exitEl = card.querySelector('.card-exit') as HTMLElement | null;
    if (!exitEl) return;
    gsap.fromTo(exitEl,
      { y: 0, opacity: 1 },
      {
        y: () => (cardExitOffsets[idx] ?? -270) * getUiScale(),
        opacity: 0,
        ease: 'none',
        force3D: true,
        immediateRender: false,
        scrollTrigger: {
          trigger: '#stories',
          start: 'top 95%',
          endTrigger: '.stories-stage',
          end: 'top 44%',
          scrub: true,
          invalidateOnRefresh: true
        }
      }
    );
  });

  const bab3Stamp = document.querySelector('#bab3 .stamp') as HTMLElement | null;
  if (bab3Stamp) {
    gsap.set('#bab3 .stamp .ch', { opacity: 0 });
    ScrollTrigger.create({
      trigger: '#bab3',
      start: 'top 8%',
      onEnter: () => {
        gsap.fromTo('#bab3 .stamp .ch', { opacity: 0 }, { opacity: 1, stagger: 0.03, duration: 0.02, ease: 'none', overwrite: true });
      },
      onLeaveBack: () => {
        gsap.set('#bab3 .stamp .ch', { opacity: 0 });
      }
    });
    gsap.fromTo(bab3Stamp,
      { y: 0, opacity: 1 },
      {
        y: () => -320 * getUiScale(),
        opacity: 0,
        ease: 'none',
        force3D: true,
        immediateRender: false,
        scrollTrigger: {
          trigger: '#stories',
          start: 'top 95%',
          endTrigger: '.stories-stage',
          end: 'top 44%',
          scrub: true,
          invalidateOnRefresh: true
        }
      }
    );
  }

  updateCards3D();
}

// ============================================================================
// SECTION: ANIMASI OUR STORIES (OUR STORIES MORPH -> PESAWAT -> 7 PIGURA 3D)
// ============================================================================
// Animasi DrawSVG judul, morph huruf S menjadi pesawat kertas, lintasan MotionPath, dan 23 frame pigura
const storyTrackEl = document.querySelector('#storiesTrack') as SVGPathElement | null;
const storyTrackDashedEl = document.querySelector('#storiesTrackDashed') as SVGPathElement | null;
const storyTrailMaskEl = document.querySelector('#storiesTrailMaskPath') as SVGPathElement | null;
const storyPlaneEl = document.querySelector('#storiesPlane') as SVGPathElement | null;
const storyBridgeEl = document.querySelector('#storyMorphBridge') as SVGPathElement | null;
const storiesSWrapEl = document.querySelector('#storiesSWrap') as SVGGElement | null;
const sMaskPreRectEl = document.querySelector('#sMaskPreRect') as SVGRectElement | null;
const sBridgeMaskPathEl = document.querySelector('#sBridgeMaskPath') as SVGPathElement | null;
const storyIntroWrapEl = document.querySelector('#storiesTitleGroup .story-intro-wrap') as SVGGElement | null;
const storyExitWrapEl = document.querySelector('#storiesTitleGroup .story-exit-wrap') as SVGGElement | null;
const storyIntroStrokeEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-intro-stroke')) as SVGGeometryElement[];
const storyIntroFillEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-intro-fill')) as SVGGeometryElement[];
const storyExitFillEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-exit-fill')) as SVGGeometryElement[];
const storyExitLetterGroups = Array.from(document.querySelectorAll('#storiesTitleGroup .story-exit-letter')) as SVGGElement[];
const storyExitLetterEls = storyExitLetterGroups.map(
  (g) => Array.from(g.querySelectorAll('.story-exit-branch')) as SVGPathElement[]
);
const sEraseTopEl = document.querySelector('#sEraseTop') as SVGPathElement | null;
const sEraseMidEl = document.querySelector('#sEraseMid') as SVGPathElement | null;
const sEraseBotEl = document.querySelector('#sEraseBot') as SVGPathElement | null;

if (storyTrackEl && storyPlaneEl) {
  // Center simetris persis di (0,0) & ukuran 0.1px dengan strokeWidth 2.5 sama persis dengan #storiesTrack sehingga 0% lompatan saat tutup/buka
  const centerSeedData = 'M 0,0 L 0.1,0 L 0,0 L 0,0 L 0,0 L 0,0 Z';
  const planePathData = 'M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z';
  // De Casteljau u=0.35 split dari segmen 1 #storiesTrack (759,372)->(320,480); S terbuka dari sisi kiri ke kanan lalu merentang mulus tanpa menjadi pipih
  const extendedHeadCurve = 'M 918,272 C 880,308 825,342 759,372 C 715.95,391.25 668.3675,408.6625 618.0104,423.723';

  const sUncurlPair = MorphSVGPlugin.normalizeStrings(storyFinalS.morphOpen, extendedHeadCurve, { shapeIndex: 0 });
  const planeEmergePair = MorphSVGPlugin.normalizeStrings(centerSeedData, planePathData, { shapeIndex: 0 });

  // 7 checkpoint pada kelokan kiri-kanan melandai, tiap checkpoint berisi cluster 3 frame tumpang tindih
  const checkpoints = storyClusters.map((c) => ({ x: c.cx, y: c.cy }));

  // Cari progress (0..1) paling dekat di sepanjang path untuk tiap checkpoint
  const totalLen = storyTrackEl.getTotalLength();
  const sampleCount = 700;
  const samples: Array<{ p: number; x: number; y: number }> = [];
  for (let i = 0; i <= sampleCount; i++) {
    const p = i / sampleCount;
    const pt = storyTrackEl.getPointAtLength(p * totalLen);
    samples.push({ p, x: pt.x, y: pt.y });
  }
  const checkpointProgress = checkpoints.map((cp, idx) => {
    const minP = idx === 0 ? 0.04 : 0;
    let bestP = (idx + 1) / checkpoints.length;
    let bestDist = Infinity;
    samples.forEach((s) => {
      if (s.p < minP) return;
      const d = (s.x - cp.x) ** 2 + (s.y - cp.y) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestP = s.p;
      }
    });
    return bestP;
  });

  // Compute exact overlap progress p_ov on #storiesTrack for (618.0104, 423.723)
  const overlapTarget = { x: 618.0104, y: 423.723 };
  let p_ov = 0.03024;
  let bestOvDist = Infinity;
  samples.forEach((s) => {
    if (s.p > checkpointProgress[0]) return;
    const d = (s.x - overlapTarget.x) ** 2 + (s.y - overlapTarget.y) ** 2;
    if (d < bestOvDist) {
      bestOvDist = d;
      p_ov = s.p;
    }
  });
  const ovStep = 1 / sampleCount;
  const ovLo = Math.max(0, p_ov - ovStep);
  const ovHi = Math.min(checkpointProgress[0], p_ov + ovStep);
  for (let i = 0; i <= 100; i++) {
    const p = ovLo + ((ovHi - ovLo) * i) / 100;
    const pt = storyTrackEl.getPointAtLength(p * totalLen);
    const d = (pt.x - overlapTarget.x) ** 2 + (pt.y - overlapTarget.y) ** 2;
    if (d < bestOvDist) {
      bestOvDist = d;
      p_ov = p;
    }
  }
  const measurePathLength = (el: SVGGeometryElement | null, fallback: number): number => {
    if (!el) return fallback;
    try {
      const len = el.getTotalLength();
      return Number.isFinite(len) && len > 1 ? len : fallback;
    } catch {
      return fallback;
    }
  };
  const bridgeTotalLen = measurePathLength(sBridgeMaskPathEl, 188.648 + p_ov * totalLen);
  const bridgeHeadP = Math.max(0, Math.min(1, (bridgeTotalLen - p_ov * totalLen) / bridgeTotalLen));
  const trailMaskEl = document.querySelector('#trailDashMask') as SVGMaskElement | null;
  const trailMaskLen = measurePathLength(storyTrailMaskEl, totalLen);

  const pathRangeCache = new WeakMap<Element, string>();
  const setPathRange = (el: SVGGeometryElement | null, total: number, startP: number, endP: number) => {
    if (!el || total <= 0) return;
    const clampedStart = Math.max(0, Math.min(1, startP));
    const clampedEnd = Math.max(clampedStart, Math.min(1, endP));
    const startLen = clampedStart * total;
    const segLen = Math.max(0, (clampedEnd - clampedStart) * total);
    const gap = total + 20;
    const segStr = segLen.toFixed(2);
    const offVal = segLen > 0 ? -startLen : -startLen + 0.001;
    const offStr = offVal.toFixed(2);
    const key = `${segStr}|${offStr}`;
    if (pathRangeCache.get(el) === key) return;
    pathRangeCache.set(el, key);
    el.style.strokeDasharray = `${segStr}px,${gap.toFixed(2)}px`;
    el.style.strokeDashoffset = `${offStr}px`;
  };

  const visOpacityCache = new WeakMap<Element, boolean>();
  const setElVisOpacity = (el: Element | null, shown: boolean) => {
    if (!el || visOpacityCache.get(el) === shown) return;
    visOpacityCache.set(el, shown);
    const style = (el as HTMLElement | SVGElement).style;
    style.opacity = shown ? '1' : '0';
    style.visibility = shown ? 'visible' : 'hidden';
  };

  const visibilityCache = new WeakMap<Element, boolean>();
  const setElVisibility = (el: Element | null, visible: boolean) => {
    if (!el || visibilityCache.get(el) === visible) return;
    visibilityCache.set(el, visible);
    (el as HTMLElement | SVGElement).style.visibility = visible ? 'visible' : 'hidden';
  };

  let lastMaskBboxKey = '';
  const updateTrailMaskBounds = (startP: number, endP: number) => {
    if (!trailMaskEl) return;
    const clampedStart = Math.max(0, Math.min(1, startP));
    const clampedEnd = Math.max(clampedStart, Math.min(1, endP));
    const i0 = Math.max(0, Math.floor(clampedStart * sampleCount) - 1);
    const i1 = Math.min(sampleCount, Math.ceil(clampedEnd * sampleCount) + 1);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = i0; i <= i1; i++) {
      const s = samples[i];
      if (s.x < minX) minX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.x > maxX) maxX = s.x;
      if (s.y > maxY) maxY = s.y;
    }
    if (minX === Infinity) return;
    const qx = Math.floor((minX - 40) / 64) * 64;
    const qy = Math.floor((minY - 40) / 64) * 64;
    const qx2 = Math.ceil((maxX + 40) / 64) * 64;
    const qy2 = Math.ceil((maxY + 40) / 64) * 64;
    const qw = Math.max(64, qx2 - qx);
    const qh = Math.max(64, qy2 - qy);
    const key = `${qx}|${qy}|${qw}|${qh}`;
    if (key === lastMaskBboxKey) return;
    lastMaskBboxKey = key;
    trailMaskEl.setAttribute('x', String(qx));
    trailMaskEl.setAttribute('y', String(qy));
    trailMaskEl.setAttribute('width', String(qw));
    trailMaskEl.setAttribute('height', String(qh));
  };

  // Initial clean state (restored identically on scrub back to 0 without onLeaveBack snap)
  if (sMaskPreRectEl) gsap.set(sMaskPreRectEl, { opacity: 1 });
  setPathRange(sBridgeMaskPathEl, bridgeTotalLen, 0, 1);
  setElVisOpacity(storiesSWrapEl, true);
  if (storyIntroWrapEl) gsap.set(storyIntroWrapEl, { opacity: 1 });
  if (storyExitWrapEl) gsap.set(storyExitWrapEl, { opacity: 0 });
  gsap.set(storyIntroStrokeEls, { drawSVG: '0% 0%', opacity: 0 });
  gsap.set(storyIntroFillEls, { opacity: 0 });
  gsap.set(storyExitFillEls, { opacity: 1 });
  storyExitLetterEls.forEach((branches) => {
    gsap.set(branches, { drawSVG: '0% 100%', opacity: 1 });
  });
  if (sEraseTopEl) gsap.set(sEraseTopEl, { drawSVG: '0% 100%', opacity: 1 });
  if (sEraseMidEl) gsap.set(sEraseMidEl, { drawSVG: '0% 100%', opacity: 1 });
  if (sEraseBotEl) gsap.set(sEraseBotEl, { drawSVG: '0% 100%', opacity: 1 });
  if (storyBridgeEl) gsap.set(storyBridgeEl, { attr: { d: storyFinalS.morphOpen }, strokeWidth: 3 });
  setPathRange(storyTrackEl, totalLen, p_ov, p_ov);
  setElVisOpacity(storyTrackEl, false);
  setElVisOpacity(storyTrackDashedEl, false);
  setPathRange(storyTrailMaskEl, trailMaskLen, 0, 0);
  const clusterBundles = storyClusterList.map((cl) => {
    const wrapEl = document.querySelector(`#story-cluster-${cl.clusterId}`) as SVGGElement | null;
    const exitGroup = wrapEl?.querySelector('.story-cluster-exit') as SVGGElement | null;
    const groups = wrapEl ? (Array.from(wrapEl.querySelectorAll('.c-pigura-group')) as SVGGElement[]) : [];
    const items = cl.piguras.map((pig, pi) => {
      const group = groups[pi];
      const baseEl = group?.querySelector('.c-pigura-base') as SVGPathElement | null;
      const edgeEl = group?.querySelector('.c-pigura-edge') as SVGPathElement | null;
      const detailEls = group ? (Array.from(group.querySelectorAll('.c-pigura-detail')) as SVGPathElement[]) : [];
      const basePair = MorphSVGPlugin.normalizeStrings(planePathData, pig.rectD, {});
      const itemPairs = pig.items.map((item) => MorphSVGPlugin.normalizeStrings(item.seedD, item.targetD, { shapeIndex: 0 }));
      return { group, baseEl, edgeEl, detailEls, pig, basePair, itemPairs };
    });
    if (exitGroup) gsap.set(exitGroup, { x: 0, y: 0, opacity: 1 });
    gsap.set(groups, { opacity: 0 });
    items.forEach(({ baseEl, edgeEl, detailEls, pig }) => {
      if (baseEl) gsap.set(baseEl, { attr: { d: planePathData }, stroke: '#2b2620', fill: '#f7f2e9', strokeWidth: 3.5, strokeOpacity: 1 });
      if (edgeEl) gsap.set(edgeEl, { opacity: 0 });
      detailEls.forEach((el, i) => gsap.set(el, { attr: { d: pig.items[i].seedD }, opacity: 0 }));
    });
    return { wrapEl, exitGroup, groups, items };
  });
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
      start: p_ov,
      end: p_ov
    }
  });

  const storiesStageEl = document.querySelector('.stories-stage') as HTMLElement | null;
  const storiesViewportEl = document.querySelector('.stories-viewport') as HTMLElement | null;
  const storiesLampStageEl = document.querySelector('.stories-lamp-stage') as HTMLElement | null;
  const storyBlackoutEl = document.querySelector('.stories-blackout') as HTMLElement | null;
  const storyBlackoutBridgeEl = document.querySelector('.stories-blackout-bridge') as HTMLElement | null;
  const storiesDecorClipEl = document.querySelector('.stories-decor-clip') as HTMLElement | null;
  const svgEl = document.querySelector('.stories-svg') as SVGSVGElement | null;
  const storyDecorEl = document.querySelector('.stories-decor') as HTMLElement | null;
  const storyGearWrapEl = document.querySelector('.stories-gear-wrap') as HTMLElement | null;
  const storyGearSpinEl = document.querySelector('.stories-gear-spin') as HTMLElement | null;
  const storyKincirWrapEl = document.querySelector('.stories-kincir-wrap') as HTMLElement | null;
  const storyKincirSpinEl = document.querySelector('.stories-kincir-spin') as HTMLElement | null;
  const storyKincirBlueWrapEl = document.querySelector('.stories-kincir-blue-wrap') as HTMLElement | null;
  const storyKincirBlueSpinEl = document.querySelector('.stories-kincir-blue-spin') as HTMLElement | null;
  const storyCaptionsEl = document.querySelector('.stories-captions') as HTMLElement | null;
  const storyLampLayerEl = document.querySelector('.stories-lamp-layer') as HTMLElement | null;
  const storyLampSlotEl = storyLampLayerEl?.querySelector('.story-lamp-slot') as HTMLElement | null;
  const storyLampExitEl = storyLampLayerEl?.querySelector('.story-lamp-exit') as HTMLElement | null;
  const reduceStoryMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cachedVw = getViewportWidth();
  let cachedVh = window.innerHeight;
  let cachedStageW = 0;
  let cachedStageH = 0;
  let cachedDecorH = 0;
  let cachedWheelSize = 0;
  let cachedClipTopInStage = 0;
  const syncViewportLayout = () => {
    syncRootViewportVars();
    cachedVw = getViewportWidth();
    cachedVh = window.innerHeight;
    const uiScale = getUiScale();
    const isTall = cachedVh > REF_STAGE_H * uiScale + 4;
    storiesStageEl?.classList.toggle('is-tall-viewport', isTall);
    storiesViewportEl?.classList.toggle('is-tall-viewport', isTall);
    storiesLampStageEl?.classList.toggle('is-tall-viewport', isTall);
    cachedStageW = storiesViewportEl?.clientWidth || REF_STAGE_W * uiScale;
    cachedStageH = storiesViewportEl?.clientHeight || REF_STAGE_H * uiScale;
    cachedDecorH = (cachedStageW * 3845) / 1200;
    cachedWheelSize = Math.min(Math.max(0.45 * cachedStageW, 0.85 * cachedVh), 0.50 * cachedVw);
    cachedClipTopInStage = (cachedVh - cachedStageH) * 0.5;
  };
  onLiveResizeSync = () => {
    syncViewportLayout();
    syncKincirPlayback();
  };
  syncViewportLayout();
  ScrollTrigger.addEventListener('refreshInit', syncViewportLayout);
  removeRefreshInitListener = () => ScrollTrigger.removeEventListener('refreshInit', syncViewportLayout);

  if (svgEl) {
    gsap.set(svgEl, { y: 0, force3D: true });
  }
  if (storyDecorEl) {
    gsap.set(storyDecorEl, { y: 0, force3D: true });
  }
  let isStoriesPinned = false;
  const setStoriesPinned = (pinned: boolean) => {
    if (pinned === isStoriesPinned) return;
    isStoriesPinned = pinned;
    storiesStageEl?.classList.toggle('is-pinned', pinned);
  };
  let storiesPinSt: ScrollTrigger | null = null;
  let storiesOuterSt: ScrollTrigger | null = null;

  // Kontrol efek mati lampu mendadak, senter kursor halus, dan pengaman transisi jembatan fixed anti-garis-kotak saat scroll keluar Cluster 7
  const lampSpot = { x: 0, y: 0 };
  const rootStyleRef = document.documentElement.style;
  const applyLampSpotVars = () => {
    rootStyleRef.setProperty('--lamp-fx', `${Math.round(lampSpot.x)}px`);
    rootStyleRef.setProperty('--lamp-fy', `${Math.round(lampSpot.y)}px`);
  };
  const spotQuickX = gsap.quickTo(lampSpot, 'x', {
    duration: reduceStoryMotion ? 0.01 : 0.08,
    ease: 'power2.out',
    onUpdate: applyLampSpotVars
  });
  const spotQuickY = gsap.quickTo(lampSpot, 'y', {
    duration: reduceStoryMotion ? 0.01 : 0.08,
    ease: 'power2.out'
  });
  let isLampPointerAttached = false;
  let blackoutTween: gsap.core.Tween | gsap.core.Timeline | null = null;
  let blackoutBridgeTween: gsap.core.Tween | gsap.core.Timeline | null = null;
  const onLampPointerMove = (e: PointerEvent) => {
    if (!isStoryLampOn.value) return;
    spotQuickX(e.clientX);
    spotQuickY(e.clientY);
  };
  const attachLampPointer = () => {
    if (isLampPointerAttached) return;
    isLampPointerAttached = true;
    window.addEventListener('pointermove', onLampPointerMove, { passive: true });
  };
  const detachLampPointer = () => {
    if (!isLampPointerAttached) return;
    isLampPointerAttached = false;
    window.removeEventListener('pointermove', onLampPointerMove);
  };
  const snapLampSpotToInitial = (clientX?: number, clientY?: number) => {
    let sx = clientX;
    let sy = clientY;
    if (!sx && !sy) {
      const btnRect = storyLampSlotEl?.querySelector('.story-lamp-btn')?.getBoundingClientRect();
      sx = btnRect ? btnRect.left + btnRect.width * 0.5 : window.innerWidth * 0.85;
      sy = btnRect ? btnRect.top + btnRect.height * 0.45 : window.innerHeight * 0.72;
    }
    gsap.killTweensOf(lampSpot);
    lampSpot.x = sx ?? window.innerWidth * 0.85;
    lampSpot.y = sy ?? window.innerHeight * 0.72;
    applyLampSpotVars();
  };
  const isLampAtSettledSpot = () => {
    if (!storiesPinSt || c7Exited) return false;
    const curY = storiesPinSt.scroll();
    return curY >= storiesPinSt.end - Math.round(145 * getUiScale()) && curY <= storiesPinSt.end + 2;
  };
  const triggerOffSpotBlackoutFlash = () => {
    isStoryLampOn.value = false;
    detachLampPointer();
    blackoutTween?.kill();
    blackoutTween = null;
    if (storyBlackoutEl) gsap.set(storyBlackoutEl, { opacity: 0, visibility: 'hidden' });
    if (!storyBlackoutBridgeEl) return;

    storyBlackoutBridgeEl.classList.add('is-flash');
    gsap.set(storyBlackoutBridgeEl, { visibility: 'visible', opacity: 0 });
    blackoutBridgeTween?.kill();
    blackoutBridgeTween = gsap.timeline({
      onComplete: () => {
        storyBlackoutBridgeEl.classList.remove('is-flash');
        gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' });
        blackoutBridgeTween = null;
      }
    })
      // Kilatan cepat putih -> hitam penuh seluruh layar -> kembali terang dalam sekejap
      .to(storyBlackoutBridgeEl, { opacity: 1, duration: reduceStoryMotion ? 0.025 : 0.016, ease: 'none' })
      .to(storyBlackoutBridgeEl, { opacity: 1, duration: reduceStoryMotion ? 0.035 : 0.045, ease: 'none' })
      .to(storyBlackoutBridgeEl, { opacity: 0, duration: reduceStoryMotion ? 0.09 : 0.15, ease: 'power2.out' });
  };
  const restoreBlackoutSmoothAcrossSections = () => {
    if (!isStoryLampOn.value) return;
    isStoryLampOn.value = false;
    detachLampPointer();
    blackoutTween?.kill();
    blackoutTween = null;
    if (storyBlackoutBridgeEl && storyBlackoutEl) {
      storyBlackoutBridgeEl.classList.remove('is-flash');
      gsap.set(storyBlackoutBridgeEl, { visibility: 'visible', opacity: 1 });
      gsap.set(storyBlackoutEl, { opacity: 0, visibility: 'hidden' });
      blackoutBridgeTween?.kill();
      blackoutBridgeTween = gsap.to(storyBlackoutBridgeEl, {
        opacity: 0,
        duration: reduceStoryMotion ? 0.16 : 0.56,
        ease: 'power2.out',
        onComplete: () => {
          gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' });
          blackoutBridgeTween = null;
        }
      });
    } else if (storyBlackoutEl) {
      gsap.to(storyBlackoutEl, {
        opacity: 0,
        duration: reduceStoryMotion ? 0.16 : 0.42,
        ease: 'power2.out',
        onComplete: () => { gsap.set(storyBlackoutEl, { visibility: 'hidden' }); }
      });
    }
  };
  const checkBlackoutScrollSafety = () => {
    if (!isStoryLampOn.value) return;
    if (!isLampAtSettledSpot()) {
      restoreBlackoutSmoothAcrossSections();
    }
  };
  requestStoryBlackoutToggle = (nextOn: boolean, clientX?: number, clientY?: number) => {
    if (nextOn && !isLampAtSettledSpot()) {
      triggerOffSpotBlackoutFlash();
      return;
    }
    if (nextOn === isStoryLampOn.value) return;
    blackoutTween?.kill();
    blackoutTween = null;
    if (nextOn) {
      blackoutBridgeTween?.kill();
      blackoutBridgeTween = null;
      if (storyBlackoutBridgeEl) {
        storyBlackoutBridgeEl.classList.remove('is-flash');
        gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' });
      }
      snapLampSpotToInitial(clientX, clientY);
      isStoryLampOn.value = true;
      attachLampPointer();
      if (storyBlackoutEl) {
        gsap.set(storyBlackoutEl, { visibility: 'visible', opacity: 0 });
        // Jeda kilat mati-lampu mendadak (~85ms) agar langsung terasa seperti sakelar ruangan padam seketika
        blackoutTween = gsap.timeline({
          onComplete: () => { blackoutTween = null; }
        })
          .to(storyBlackoutEl, { opacity: 1, duration: reduceStoryMotion ? 0.05 : 0.032, ease: 'none' })
          .to(storyBlackoutEl, { opacity: 0.82, duration: reduceStoryMotion ? 0.01 : 0.022, ease: 'none' })
          .to(storyBlackoutEl, { opacity: 1, duration: reduceStoryMotion ? 0.01 : 0.034, ease: 'power1.out' });
      }
    } else {
      isStoryLampOn.value = false;
      detachLampPointer();
      if (storyBlackoutEl) {
        blackoutTween = gsap.to(storyBlackoutEl, {
          opacity: 0,
          duration: reduceStoryMotion ? 0.1 : 0.24,
          ease: 'power2.out',
          onComplete: () => {
            gsap.set(storyBlackoutEl, { visibility: 'hidden' });
            blackoutTween = null;
          }
        });
      }
    }
  };
  hoverCleanups.push(() => {
    detachLampPointer();
    blackoutTween?.kill();
    blackoutTween = null;
    blackoutBridgeTween?.kill();
    blackoutBridgeTween = null;
    requestStoryBlackoutToggle = null;
    if (storyBlackoutEl) gsap.set(storyBlackoutEl, { opacity: 0, visibility: 'hidden' });
    if (storyBlackoutBridgeEl) gsap.set(storyBlackoutBridgeEl, { opacity: 0, visibility: 'hidden' });
  });

  const syncPinState = (self: ScrollTrigger) => {
    const curY = self.scroll();
    setStoriesPinned(self.end > self.start && curY >= self.start && curY <= self.end);
    checkBlackoutScrollSafety();
  };
  const kincirWheels: Array<{
    wrapEl: HTMLElement | null;
    spinEl: HTMLElement | null;
    centerRatio: number;
    domVisible: boolean | null;
    spinning: boolean | null;
  }> = [
    { wrapEl: storyGearWrapEl, spinEl: storyGearSpinEl, centerRatio: 0.193, domVisible: null, spinning: null },
    { wrapEl: storyKincirWrapEl, spinEl: storyKincirSpinEl, centerRatio: 0.41092, domVisible: null, spinning: null },
    { wrapEl: storyKincirBlueWrapEl, spinEl: storyKincirBlueSpinEl, centerRatio: 0.82472, domVisible: null, spinning: null }
  ];
  const syncKincirPlayback = () => {
    if (!storiesOuterSt || !storiesPinSt || !storiesDecorClipEl || cachedStageH <= 0) {
      if (reduceStoryMotion) {
        for (const wheel of kincirWheels) {
          if (wheel.spinEl && wheel.spinning !== false) {
            wheel.spinning = false;
            wheel.spinEl.classList.remove('is-spinning');
          }
        }
      }
      return;
    }
    const scrollY = storiesOuterSt.scroll();
    const pinStart = storiesPinSt.start;
    const pinEnd = storiesPinSt.end;
    const stageTop = scrollY < pinStart ? pinStart - scrollY : scrollY <= pinEnd ? 0 : pinEnd - scrollY;
    const clipTop = stageTop;
    const clipBottom = stageTop + cachedVh;
    const visTop = Math.max(0, clipTop);
    const visBottom = Math.min(cachedVh, clipBottom);
    const clipVisible = visBottom > visTop;
    const decorY = storyDecorEl ? Number(gsap.getProperty(storyDecorEl, 'y')) || 0 : 0;
    const padY = cachedWheelSize * 0.03;
    const domPad = cachedWheelSize * 0.12;

    for (const wheel of kincirWheels) {
      let spinVisible = false;
      let domVisible = false;
      if (clipVisible && wheel.wrapEl) {
        const wheelCenterY = stageTop + cachedClipTopInStage + decorY + wheel.centerRatio * cachedDecorH;
        const wheelTop = wheelCenterY - 0.5 * cachedWheelSize;
        const wheelBottom = wheelCenterY + 0.5 * cachedWheelSize;
        spinVisible = wheelBottom - padY > visTop && wheelTop + padY < visBottom;
        domVisible = wheelBottom + domPad > visTop && wheelTop - domPad < visBottom;
      }
      if (wheel.wrapEl && wheel.domVisible !== domVisible) {
        wheel.domVisible = domVisible;
        wheel.wrapEl.style.visibility = domVisible ? 'visible' : 'hidden';
      }
      if (wheel.spinEl) {
        const shouldPlay = !reduceStoryMotion && spinVisible;
        if (wheel.spinning !== shouldPlay) {
          wheel.spinning = shouldPlay;
          wheel.spinEl.classList.toggle('is-spinning', shouldPlay);
        }
      }
    }
  };
  const storyCaptionMap = new Map<number, { slot: HTMLElement; exitEl: HTMLElement | null; side: 'left' | 'right' }>();
  const captionSideById = new Map(storyCaptions.map((c) => [c.clusterId, c.side] as const));
  if (storyCaptionsEl) {
    gsap.set(storyCaptionsEl, { y: 0, force3D: true });
    storyCaptionsEl.querySelectorAll<HTMLElement>('.story-caption-slot').forEach((el) => {
      const cid = Number(el.dataset.cluster);
      const exitEl = el.querySelector<HTMLElement>('.story-caption-exit');
      if (!Number.isNaN(cid)) {
        storyCaptionMap.set(cid, { slot: el, exitEl, side: captionSideById.get(cid) ?? 'right' });
      }
      gsap.set(el, { opacity: 0, y: reduceStoryMotion ? 0 : 12 * getUiScale(), force3D: true });
      if (exitEl) gsap.set(exitEl, { x: 0, y: 0, opacity: 1, force3D: true });
    });
  }
  if (storyLampLayerEl) {
    gsap.set(storyLampLayerEl, { y: 0, force3D: true });
  }
  if (storyLampSlotEl) {
    gsap.set(storyLampSlotEl, { opacity: 0, y: reduceStoryMotion ? 0 : 12 * getUiScale(), force3D: true });
  }
  if (storyLampExitEl) {
    gsap.set(storyLampExitEl, { x: 0, y: 0, opacity: 1, force3D: true });
  }
  const stageLayers = [svgEl, storyDecorEl, storyCaptionsEl, storyLampLayerEl].filter((el): el is SVGSVGElement | HTMLElement => el !== null);
  const getStageY = (svgY: number) => {
    if (!storiesViewportEl) return 0;
    const scale = storiesViewportEl.clientWidth / 1200;
    return Math.min(0, -(svgY * scale - storiesViewportEl.clientHeight * 0.48));
  };

  // Disjoint introTl: draws and fills all 10 letters OUR STORIES by the exact pin start (.stories-stage top top)
  const introTl = gsap.timeline({
    scrollTrigger: {
      trigger: '#storiesTitleGroup',
      start: 'top 85%',
      endTrigger: '.stories-stage',
      end: 'top top',
      scrub: true
    }
  });

  introTl
    .to(storyIntroStrokeEls, {
      opacity: 1,
      drawSVG: '0% 100%',
      stagger: 0.055,
      duration: 0.28,
      ease: 'none'
    })
    .to(storyIntroFillEls, {
      opacity: 1,
      stagger: 0.05,
      duration: 0.24,
      ease: 'power1.out'
    }, '-=0.35')
    .to({}, { duration: 0.08 });

  const clusterWindows: Array<{ el: SVGGElement | null; startT: number; endT: number; isLast: boolean }> = [];
  const captionWindows: Array<{ el: HTMLElement; startT: number; endT: number; isLast: boolean }> = [];
  const planeWindows: Array<{ startT: number; endT: number; isSeg0: boolean }> = [];
  let seg0MorphStartT = Infinity;
  let seg0PlaneShown = false;
  let c7Exited = false;

  const syncStoryVisibility = (t: number) => {
    setElVisibility(storyIntroWrapEl, t < 0.06);

    const showExitWrap = t >= 0.01 && t <= seg0MorphStartT;
    setElVisibility(storyExitWrapEl, showExitWrap);

    const showExitFills = t >= 0.01 && t <= 0.24;
    for (let i = 0; i < storyExitFillEls.length; i++) {
      setElVisibility(storyExitFillEls[i], showExitFills);
    }

    const showExitLetters = t >= 0.01 && t <= 0.68;
    for (let i = 0; i < storyExitLetterGroups.length; i++) {
      setElVisibility(storyExitLetterGroups[i], showExitLetters);
    }
    setElVisibility(sEraseTopEl, showExitLetters);
    setElVisibility(sEraseMidEl, showExitLetters);
    setElVisibility(sEraseBotEl, showExitLetters);

    for (let i = 0; i < clusterWindows.length; i++) {
      const w = clusterWindows[i];
      const vis = w.isLast ? t >= w.startT && !c7Exited : t >= w.startT && t <= w.endT;
      setElVisibility(w.el, vis);
    }

    for (let i = 0; i < captionWindows.length; i++) {
      const w = captionWindows[i];
      const vis = w.isLast ? t >= w.startT && !c7Exited : t >= w.startT && t <= w.endT;
      setElVisibility(w.el, vis);
    }

    let showPlane = false;
    for (let i = 0; i < planeWindows.length; i++) {
      const w = planeWindows[i];
      if (t >= w.startT && t <= w.endT && (!w.isSeg0 || t >= seg0MorphStartT || seg0PlaneShown)) {
        showPlane = true;
        break;
      }
    }
    setElVisibility(storyPlaneEl, showPlane);
  };

  // Pin .stories-stage di checkpoint: exit outline kiri->kanan 2 arah, S buka kiri & merentang, + overlap ke track 100% sinkron maju/mundur
  const storiesTl = gsap.timeline({
    onUpdate: () => syncStoryVisibility(storiesTl.time()),
    scrollTrigger: {
      trigger: '.stories-stage',
      start: 'top top',
      end: () => '+=' + Math.round(6.2 * REF_STAGE_H * getUiScale()),
      scrub: true,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => syncPinState(self),
      onLeave: restoreBlackoutSmoothAcrossSections,
      onLeaveBack: restoreBlackoutSmoothAcrossSections,
      onToggle: (self) => {
        syncPinState(self);
        syncStoryVisibility(storiesTl.time());
      },
      onRefresh: (self) => {
        storiesPinSt = self;
        syncPinState(self);
        syncStoryVisibility(storiesTl.time());
      }
    }
  });
  storiesPinSt = storiesTl.scrollTrigger ?? null;

  storiesOuterSt = ScrollTrigger.create({
    trigger: '#stories',
    start: 'top bottom',
    end: 'bottom top',
    refreshPriority: -1,
    onUpdate: () => {
      syncKincirPlayback();
      checkBlackoutScrollSafety();
    },
    onEnter: syncKincirPlayback,
    onLeave: () => {
      syncKincirPlayback();
      restoreBlackoutSmoothAcrossSections();
    },
    onEnterBack: syncKincirPlayback,
    onLeaveBack: () => {
      syncKincirPlayback();
      restoreBlackoutSmoothAcrossSections();
    },
    onRefresh: syncKincirPlayback
  });

  storiesTl.to({}, { duration: 0.04 });

  if (storyExitWrapEl) {
    storiesTl.fromTo(storyExitWrapEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, 0.025);
  }
  if (storyIntroWrapEl) {
    storiesTl.fromTo(storyIntroWrapEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, 0.026);
  }

  storiesTl.fromTo(storyExitFillEls,
    { opacity: 1 },
    { opacity: 0, stagger: 0.012, duration: 0.07, ease: 'power1.in', immediateRender: false },
    0.04
  );

  // Setiap huruf O U R S T O R I E terputus di sisi kiri lalu 2 cabang gerak ke kanan / kanan bawah sampai bertemu hilang (stagger overlap mulus)
  storyExitLetterEls.forEach((branches, i) => {
    const tStart = 0.18 + i * 0.032;
    storiesTl
      .fromTo(branches,
        { drawSVG: '0% 100%' },
        { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false },
        tStart
      )
      .fromTo(branches,
        { opacity: 1 },
        { opacity: 0, duration: 0.004, immediateRender: false },
        tStart + 0.176
      );
  });

  // Huruf S terakhir: ikut putus dari sisi kiri ke arah kanan lalu merentang lurus jadi kurva lintasan tanpa pernah menjadi pipih
  if (sEraseMidEl && sEraseBotEl) {
    const midBot = [sEraseMidEl, sEraseBotEl];
    storiesTl
      .fromTo(midBot,
        { drawSVG: '0% 100%' },
        { drawSVG: '100% 100%', duration: 0.15, ease: 'power1.in', immediateRender: false },
        0.46
      )
      .fromTo(midBot,
        { opacity: 1 },
        { opacity: 0, duration: 0.004, immediateRender: false },
        0.606
      );
  }
  if (sEraseTopEl) {
    storiesTl
      .fromTo(sEraseTopEl,
        { drawSVG: '0% 100%' },
        { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false },
        0.46
      )
      .fromTo(sEraseTopEl,
        { opacity: 1 },
        { opacity: 0, duration: 0.004, immediateRender: false },
        0.636
      );
  }

  if (storyBridgeEl) {
    storiesTl.fromTo(storyBridgeEl,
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
    );
  }

  if (sMaskPreRectEl) {
    storiesTl.fromTo(sMaskPreRectEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, 1.22);
  }

  const syncTrailWindow = (head: number, segStart: number, progressInSeg: number, powerExp: number, isFirstSeg: boolean) => {
    const solidLen = 0.046;
    const dashSpan = 0.022;

    if (isFirstSeg && head <= solidLen) {
      const w = Math.max(0, Math.min(1, (head - p_ov) / Math.max(0.0001, solidLen - p_ov)));
      const bridgeStartP = w * bridgeHeadP;
      const bridgeEndP = 1 - w * (1 - bridgeHeadP);
      const trackStartP = p_ov * (1 - w);

      setPathRange(sBridgeMaskPathEl, bridgeTotalLen, bridgeStartP, bridgeEndP);
      setElVisOpacity(storiesSWrapEl, w < 0.995);
      const hasFirstTrack = head - trackStartP > 0.0005;
      setElVisOpacity(storyTrackEl, hasFirstTrack);
      setPathRange(storyTrackEl, totalLen, hasFirstTrack ? trackStartP : 0, hasFirstTrack ? head : 0);
      setElVisOpacity(storyTrackDashedEl, false);
      setPathRange(storyTrailMaskEl, trailMaskLen, 0, 0);
      return;
    }

    setElVisOpacity(storiesSWrapEl, false);
    if (isFirstSeg) {
      setPathRange(sBridgeMaskPathEl, bridgeTotalLen, bridgeHeadP, bridgeHeadP);
    }

    const traveled = Math.max(0, head - segStart);
    const solidStart = traveled <= solidLen ? segStart : head - solidLen;
    const hasSolid = head - solidStart > 0.0005;

    setElVisOpacity(storyTrackEl, hasSolid);
    setPathRange(storyTrackEl, totalLen, hasSolid ? solidStart : 0, hasSolid ? head : 0);

    if (storyTrailMaskEl && storyTrackDashedEl) {
      if (traveled <= solidLen) {
        setElVisOpacity(storyTrackDashedEl, false);
        setPathRange(storyTrailMaskEl, trailMaskLen, segStart, segStart);
      } else {
        const minDashStart = Math.max(segStart, solidStart - dashSpan);
        const eased = Math.pow(Math.max(0, Math.min(1, progressInSeg)), powerExp);
        const dashStart = minDashStart + (solidStart - minDashStart) * eased * 0.45;
        const hasDash = solidStart - dashStart > 0.001;
        setElVisOpacity(storyTrackDashedEl, hasDash);
        setPathRange(storyTrailMaskEl, trailMaskLen, dashStart, solidStart);
        if (hasDash) updateTrailMaskBounds(dashStart, solidStart);
      }
    }
  };

  // Terbang langsung mulai dari ujung extendedHeadCurve (618.0104, 423.723) sambil membuka sayap
  let prevP = p_ov;
  let prevCaptionWin: { el: HTMLElement; startT: number; endT: number; isLast: boolean } | null = null;
  checkpointProgress.forEach((nextP, idx) => {
    const cp = checkpoints[idx];
    const clusterBundle = clusterBundles[idx];
    const segOrigin = prevP;
    const segStart = idx === 0 ? 0 : segOrigin;
    const segLen = Math.max(0.001, nextP - segOrigin);
    const flightDur = idx === 0 ? 0.64 : 1.25;
    const powerExp = idx % 2 === 0 ? 2.2 : 2.6;
    const flightProxy = { t: 0 };

    if (idx === 0) {
      storiesTl.fromTo(storyPlaneEl,
        { attr: { d: centerSeedData }, strokeWidth: 2.5 },
        {
          morphSVG: { shape: planePathData, precompile: planeEmergePair },
          strokeWidth: 3.5,
          duration: 0.28,
          ease: 'power2.out',
          immediateRender: false
        },
        1.23
      );
    }

    const segFlightStartT = idx === 0 ? 1.22 : storiesTl.duration();
    if (idx >= 1) {
      const prevExitDoneT = segFlightStartT + flightDur * 0.72 + 0.05;
      clusterWindows[idx - 1].endT = prevExitDoneT;
      if (prevCaptionWin) prevCaptionWin.endT = prevExitDoneT;
    }
    storiesTl
      .to(flightProxy, {
        t: 1,
        duration: flightDur,
        ease: 'none',
        onUpdate: () => {
          const curP = segOrigin + segLen * flightProxy.t;
          if (idx === 0) {
            const showPlane = flightProxy.t > 0.01 && curP >= p_ov + 0.0005;
            seg0PlaneShown = showPlane;
            gsap.set(storyPlaneEl, { opacity: showPlane ? 1 : 0 });
            setElVisibility(storyPlaneEl, showPlane);
          }
          syncTrailWindow(curP, segStart, flightProxy.t, powerExp, idx === 0);
        }
      }, idx === 0 ? 1.22 : undefined)
      .to(storyPlaneEl, {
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
      }, '<');

    if (stageLayers.length) {
      storiesTl.to(stageLayers, {
        y: () => getStageY(cp.y),
        duration: flightDur,
        ease: 'none'
      }, '<');
    }

    // Cross-parallax diagonal exit untuk cluster sebelumnya (1->2..6->7): sisi kiri terbang kiri-atas, sisi kanan terbang kanan-atas
    if (idx >= 1) {
      const prevIdx = idx - 1;
      const prevCluster = storyClusterList[prevIdx];
      const prevBundle = clusterBundles[prevIdx];
      const exitDur = flightDur * 0.72;
      if (prevBundle?.exitGroup && prevCluster) {
        const frameDir = prevCluster.cx < 600 ? -1 : 1;
        storiesTl.fromTo(
          prevBundle.exitGroup,
          { x: 0, y: 0, opacity: 1 },
          {
            x: reduceStoryMotion ? 0 : frameDir * 260,
            y: reduceStoryMotion ? 0 : -340,
            opacity: 0,
            duration: exitDur,
            ease: 'power1.in',
            immediateRender: false
          },
          segFlightStartT
        );
      }
      const prevCaption = prevCluster ? storyCaptionMap.get(prevCluster.clusterId) : undefined;
      if (prevCaption?.exitEl) {
        const capDir = prevCaption.side === 'left' ? -1 : 1;
        storiesTl.fromTo(
          prevCaption.exitEl,
          { x: 0, y: 0, opacity: 1 },
          {
            x: () => (reduceStoryMotion ? 0 : capDir * 300 * getUiScale()),
            y: () => (reduceStoryMotion ? 0 : -360 * getUiScale()),
            opacity: 0,
            duration: exitDur,
            ease: 'power1.in',
            immediateRender: false
          },
          segFlightStartT
        );
      }
    }

    // 2. Stop di checkpoint: garis solid dipecah bertahap jadi garis putus-putus sambil menghabiskan diri masuk ke pesawat yang morphing jadi pigura
    const arriveSolidStart = Math.max(segStart, nextP - 0.046);
    const arriveDashStart = Math.max(segStart, arriveSolidStart - 0.012);
    const arriveProxy = { p: 0 };

    storiesTl.to({}, { duration: 0.15 });

    const morphStartT = Math.max(0, storiesTl.duration() - 0.15);
    const isLastCluster = idx === checkpointProgress.length - 1;
    if (idx === 0) {
      seg0MorphStartT = morphStartT;
      planeWindows.push({ startT: 1.21, endT: morphStartT + 0.02, isSeg0: true });
    } else {
      planeWindows[planeWindows.length - 1].endT = morphStartT + 0.02;
    }
    clusterWindows.push({ el: clusterBundle.wrapEl, startT: morphStartT - 0.05, endT: Infinity, isLast: isLastCluster });

    storiesTl.to(arriveProxy, {
      p: 1,
      duration: 0.52,
      ease: 'power2.in',
      onUpdate: () => {
        const t = arriveProxy.p;
        const curSolidStart = arriveSolidStart + (nextP - arriveSolidStart) * Math.min(1, t * 1.12);
        const curDashStart = arriveDashStart + (nextP - arriveDashStart) * Math.pow(t, 1.35);
        const hasSolid = nextP - curSolidStart > 0.001;
        const hasDash = curSolidStart - curDashStart > 0.001;

        setElVisOpacity(storyTrackEl, hasSolid);
        setPathRange(storyTrackEl, totalLen, hasSolid ? curSolidStart : 0, hasSolid ? nextP : 0);
        if (storyTrailMaskEl && storyTrackDashedEl) {
          setElVisOpacity(storyTrackDashedEl, hasDash);
          setPathRange(storyTrailMaskEl, trailMaskLen, curDashStart, curSolidStart);
          if (hasDash) updateTrailMaskBounds(curDashStart, curSolidStart);
        }
      }
    }, morphStartT);

    // Setiap checkpoint 1..7 independen: swap atomik pesawat -> 3 kotak bergradasi warna -> ekstrusi bingkai 3D & placeholder hijau
    storiesTl
      .fromTo(storyPlaneEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, morphStartT)
      .fromTo(clusterBundle.groups, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, morphStartT);

    clusterBundle.items.forEach(({ baseEl, edgeEl, detailEls, pig, basePair, itemPairs }, pi) => {
      const tA = morphStartT + pi * 0.025;
      const tB = tA + 0.34;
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
          );
      }
      if (edgeEl) {
        storiesTl.fromTo(edgeEl, { opacity: 0 }, { opacity: 1, duration: 0.04, ease: 'none', immediateRender: false }, tB + 0.02);
      }
      detailEls.forEach((el, ki) => {
        const item = pig.items[ki];
        const isDetail = item.phaseGroup === 'detail';
        const tItem = isDetail ? tB + 0.09 : tB;
        const dur = item.phaseGroup === 'bg' ? 0.28 : isDetail ? 0.26 : 0.36;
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
          );
      });
    });

    const framesDoneOffset = (Math.max(1, clusterBundle.items.length) - 1) * 0.025 + 0.71;
    const captionEntry = storyCaptionMap.get(storyClusterList[idx]?.clusterId ?? -1);
    if (captionEntry) {
      const capWin = {
        el: captionEntry.slot,
        startT: morphStartT + framesDoneOffset - 0.05,
        endT: Infinity,
        isLast: isLastCluster
      };
      captionWindows.push(capWin);
      prevCaptionWin = capWin;
      storiesTl.fromTo(
        captionEntry.slot,
        { opacity: 0, y: () => (reduceStoryMotion ? 0 : 12 * getUiScale()) },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          ease: 'power2.out',
          immediateRender: false
        },
        morphStartT + framesDoneOffset
      );
      storiesTl.to({}, { duration: 0.52 }, morphStartT + framesDoneOffset);
    } else {
      prevCaptionWin = null;
      storiesTl.to({}, { duration: 0.35 }, morphStartT + framesDoneOffset);
    }
    if (isLastCluster && storyLampSlotEl) {
      captionWindows.push({
        el: storyLampSlotEl,
        startT: morphStartT + framesDoneOffset - 0.05,
        endT: Infinity,
        isLast: true
      });
      storiesTl.fromTo(
        storyLampSlotEl,
        { opacity: 0, y: () => (reduceStoryMotion ? 0 : 12 * getUiScale()) },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          ease: 'power2.out',
          immediateRender: false
        },
        morphStartT + framesDoneOffset
      );
    }

    // 3. Scroll lanjut: pesawat muncul di jalur keluar kotak (mulai jejak baru dari outP)
    if (idx < checkpointProgress.length - 1) {
      const outP = Math.min(1, nextP + 0.018);
      const departStartT = storiesTl.duration();
      planeWindows.push({ startT: departStartT - 0.02, endT: Infinity, isSeg0: false });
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
      );
      prevP = outP;
    } else {
      prevP = nextP;
    }
  });

  syncKincirPlayback();
  syncStoryVisibility(storiesTl.time());

  // Parallax exit cepat untuk Cluster 7 (#stories) saat masuk #bab4: font kiri-atas, tengah ke atas, kanan ke kanan-atas
  const c7ExitMap: Record<string, { x: number; y: number }> = {
    'c7-left': { x: -220, y: -420 },
    'c7-top-left': { x: 0, y: -460 },
    'c7-bottom-left': { x: 0, y: -420 },
    'c7-top-right': { x: 220, y: -440 },
    'c7-bottom-right': { x: 200, y: -400 }
  };
  Object.entries(c7ExitMap).forEach(([pid, vec]) => {
    const el = document.querySelector(`.c-pigura-exit[data-pigura-exit="${pid}"]`) as SVGGElement | null;
    if (!el) return;
    gsap.set(el, { x: 0, y: 0, opacity: 1 });
    gsap.fromTo(
      el,
      { x: 0, y: 0, opacity: 1 },
      {
        x: reduceStoryMotion ? 0 : vec.x,
        y: reduceStoryMotion ? 0 : vec.y,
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
    );
  });
  const syncC7Exited = (self: ScrollTrigger) => {
    const done = self.progress >= 0.999;
    if (done !== c7Exited) {
      c7Exited = done;
      syncStoryVisibility(storiesTl.time());
    }
  };
  const c7CaptionExit = document.querySelector('.story-caption-slot[data-cluster="7"] .story-caption-exit') as HTMLElement | null;
  if (c7CaptionExit) {
    gsap.fromTo(
      c7CaptionExit,
      { x: 0, y: 0, opacity: 1 },
      {
        x: () => (reduceStoryMotion ? 0 : -240 * getUiScale()),
        y: () => (reduceStoryMotion ? 0 : -440 * getUiScale()),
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
    );
  } else {
    ScrollTrigger.create({
      trigger: '#bab4',
      start: 'top 98%',
      end: 'top 44%',
      onUpdate: syncC7Exited,
      onRefresh: syncC7Exited
    });
  }
  if (storyLampExitEl) {
    gsap.fromTo(
      storyLampExitEl,
      { x: 0, y: 0, opacity: 1 },
      {
        x: () => (reduceStoryMotion ? 0 : 240 * getUiScale()),
        y: () => (reduceStoryMotion ? 0 : -440 * getUiScale()),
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
    );
  }
}
// Transisi background mulus dari #stories (cerah) ke #bab4 (gelap), identik seperti bab 2 -> bab 3
// Transisi background mulus dari #stories (cerah) ke #bab4 (Warm Sand #ebe3d3), identik seperti bab 2 -> bab 3
gsap.fromTo(
  'body, #smooth-wrapper',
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
);
// Transisi background mulus dari #bab4 (Warm Sand #ebe3d3) ke #bab5 / Our Member (#141414)
gsap.fromTo(
  'body, #smooth-wrapper',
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
);
// Transisi background mulus dari #bab5 / Our Member (#141414) ke #thankyou (#0b0a09, lebih gelap tapi bukan hitam pekat)
gsap.fromTo(
  'body, #smooth-wrapper',
  { backgroundColor: '#141414' },
  {
    backgroundColor: '#0b0a09',
    ease: 'none',
    immediateRender: false,
    scrollTrigger: {
      trigger: '#thankyou',
      start: 'top 95%',
      end: 'bottom 100%',
      scrub: true
    }
  }
);
// Transisi background lebih cepat & mulus dari #thankyou (#0b0a09) kembali ke warna Our Member (#141414) saat THANK YOU naik menuju footer ELCIONE (footer tetap terang tanpa transisi warna)
gsap.fromTo(
  'body, #smooth-wrapper',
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
);
// ============================================================================
// SECTION: ANIMASI BAB 4 (SEE VIDEO & 4 KARTU VIDEO STACKED CARDS)
// ============================================================================
// Pin kartu video landscape 16:9 naik bertumpuk dengan recoil dorong, auto-pause video tertimpa, & parallax keluar
const bab4El = document.querySelector('#bab4') as HTMLElement | null;
const vcards = Array.from(document.querySelectorAll('#bab4 .vcard')) as HTMLElement[];
if (bab4El && vcards.length > 1) {
  const vcardDims = vcards.map((card) => card.querySelector('.vcard-dim') as HTMLElement | null);
  const getBaseY = () => 28 * getUiScale();
  const getStopStepY = () => 6 * getUiScale();
  const getRecoilY = (depth: number) => (depth === 1 ? 8 : depth === 2 ? 15 : 21) * getUiScale();
  const getOffscreenY = () => window.innerHeight;

  const pauseBab4VideoById = (id: string) => {
    const vid = videoElMap.get(id);
    if (vid && !vid.paused) {
      vid.pause();
    }
    const st = videoStates[id];
    if (st) {
      st.controlsVisible = false;
    }
    clearVideoIdleTimer(id);
  };

  const syncBab4VideoPlayback = () => {
    let hasActiveVideo = false;
    videoElMap.forEach((vid) => {
      if (!vid.paused) hasActiveVideo = true;
    });
    if (!hasActiveVideo) return;

    const bab4Rect = bab4El.getBoundingClientRect();
    const isBab4Visible = bab4Rect.bottom > 60 && bab4Rect.top < window.innerHeight - 60;
    const rects = vcards.map((el) => el.getBoundingClientRect());

    bab4Videos.forEach((item, i) => {
      if (fullscreenVideoId.value === item.id) return;
      const vid = videoElMap.get(item.id);
      if (!vid || vid.paused) return;

      const r = rects[i];
      const isOffscreen = !isBab4Visible || r.bottom <= 40 || r.top >= window.innerHeight * 0.9;
      let isCoveredByUpperCard = false;
      for (let j = i + 1; j < rects.length; j++) {
        // Hanya stop otomatis jika kartu di atasnya sudah menutup hampir seluruh kartu ini (strip tipis atas saja)
        if (rects[j].top <= r.top + r.height * 0.08) {
          isCoveredByUpperCard = true;
          break;
        }
      }
      if (isOffscreen || isCoveredByUpperCard) {
        pauseBab4VideoById(item.id);
      }
    });
  };

  // Jeda otomatis video #bab4 yang sedang berjalan saat tab browser disembunyikan
  const handleBab4VisibilityChange = () => {
    if (!document.hidden) return;
    bab4Videos.forEach((item) => {
      const vid = videoElMap.get(item.id);
      if (vid && !vid.paused) {
        pauseBab4VideoById(item.id);
      }
    });
  };
  document.addEventListener('visibilitychange', handleBab4VisibilityChange);
  hoverCleanups.push(() => {
    document.removeEventListener('visibilitychange', handleBab4VisibilityChange);
  });

  // Muat metadata video Bab 4 secara malas saat pengguna mulai mencapai area #stories
  ScrollTrigger.create({
    trigger: '#stories',
    start: 'top bottom',
    once: true,
    onEnter: () => {
      videoElMap.forEach((vid) => {
        if (vid.preload !== 'metadata') {
          vid.preload = 'metadata';
          vid.load();
        }
      });
    }
  });

  vcards.forEach((card, i) => {
    gsap.set(card, {
      zIndex: i + 1,
      transformOrigin: '50% 0%',
      y: getOffscreenY(),
      scale: 1,
      force3D: true
    });
    if (vcardDims[i]) {
      gsap.set(vcardDims[i], { opacity: 0 });
    }
  });

  // Judul SEE VIDEO: gambar outline -> fill sempurna sebelum pin, lalu keluar cepat 2 arah kiri->kanan sambil Video 1 naik menimpa
  const bab4IntroWrapEl = bab4El.querySelector('#bab4TitleGroup .bab4-intro-wrap') as SVGGElement | null;
  const bab4ExitWrapEl = bab4El.querySelector('#bab4TitleGroup .bab4-exit-wrap') as SVGGElement | null;
  const bab4IntroStrokeEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-intro-stroke')) as SVGGeometryElement[];
  const bab4IntroFillEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-intro-fill')) as SVGGeometryElement[];
  const bab4ExitFillEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-exit-fill')) as SVGGeometryElement[];
  const bab4ExitLetterEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-exit-letter')).map(
    (g) => Array.from(g.querySelectorAll('.bab4-exit-branch')) as SVGPathElement[]
  );

  if (bab4IntroWrapEl) gsap.set(bab4IntroWrapEl, { opacity: 1 });
  if (bab4ExitWrapEl) gsap.set(bab4ExitWrapEl, { opacity: 0 });
  gsap.set(bab4IntroStrokeEls, { drawSVG: '0% 0%', opacity: 0 });
  gsap.set(bab4IntroFillEls, { opacity: 0 });
  gsap.set(bab4ExitFillEls, { opacity: 1 });
  bab4ExitLetterEls.forEach((branches) => {
    gsap.set(branches, { drawSVG: '0% 100%', opacity: 1 });
  });

  if (bab4IntroStrokeEls.length) {
    const bab4IntroTl = gsap.timeline({
      scrollTrigger: {
        trigger: bab4El,
        start: 'top 46%',
        end: 'top top',
        scrub: true
      }
    });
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
      .to({}, { duration: 0.05 });
  }

  const bab4Tl = gsap.timeline({
    scrollTrigger: {
      trigger: bab4El,
      start: 'top top',
      end: () => '+=' + Math.round(vcards.length * 1.12 * REF_STAGE_H * getUiScale()),
      scrub: true,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: syncBab4VideoPlayback,
      onLeave: syncBab4VideoPlayback,
      onLeaveBack: syncBab4VideoPlayback
    }
  });

  // Diam sebentar di SEE VIDEO yang sudah sempurna, lalu saat scroll lagi Video 1 naik menimpa & teks out lebih cepat
  bab4Tl.to({}, { duration: 0.04 });

  if (bab4ExitWrapEl) {
    bab4Tl.fromTo(bab4ExitWrapEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, 0.025);
  }
  if (bab4IntroWrapEl) {
    bab4Tl.fromTo(bab4IntroWrapEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, 0.026);
  }

  bab4Tl.fromTo(
    bab4ExitFillEls,
    { opacity: 1 },
    { opacity: 0, stagger: 0.008, duration: 0.055, ease: 'power1.in', immediateRender: false },
    0.04
  );

  bab4ExitLetterEls.forEach((branches, i) => {
    const tStart = 0.075 + i * 0.024;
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
      );
  });

  bab4Tl.fromTo(
    vcards[0],
    { y: () => getOffscreenY() },
    { y: () => getBaseY(), duration: 0.54, ease: 'none' },
    0.04
  );

  bab4Tl.to({}, { duration: 0.14 });

  for (let i = 1; i < vcards.length; i++) {
    const segLabel = `card-${i}`;
    bab4Tl.addLabel(segLabel);

    bab4Tl.fromTo(
      vcards[i],
      { y: () => getOffscreenY() },
      {
        y: () => getBaseY() + i * getStopStepY(),
        duration: 1,
        ease: 'none'
      },
      segLabel
    );

    for (let prev = 0; prev < i; prev++) {
      const depth = i - prev;
      const targetScale = 1 - depth * 0.055;
      const targetDim = Math.min(0.52, depth * 0.18);

      bab4Tl.to(
        vcards[prev],
        {
          y: () => getBaseY() + prev * getStopStepY() - getRecoilY(depth),
          scale: targetScale,
          duration: 1,
          ease: 'none'
        },
        segLabel
      );

      if (vcardDims[prev]) {
        bab4Tl.to(
          vcardDims[prev],
          {
            opacity: targetDim,
            duration: 1,
            ease: 'none'
          },
          segLabel
        );
      }
    }

    bab4Tl.to({}, { duration: 0.18 });
  }

  // Animasi pergi bab 4 -> bab 5 (Our Member): seluruh tumpukan .stack bergerak naik lebih cepat secara serempak tanpa memudar
  const bab4StackEl = bab4El.querySelector('.stack') as HTMLElement | null;
  if (bab4StackEl) {
    gsap.set(bab4StackEl, { transformOrigin: '50% 0%', force3D: true });
    gsap.fromTo(
      bab4StackEl,
      { y: 0, scale: 1 },
      {
        y: () => -Math.round(0.62 * window.innerHeight),
        scale: 0.92,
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
    );
  }
}
// ============================================================================
// SECTION: ANIMASI BAB 5 (OUR MEMBER LIQUID DRAIN -> TALI -> 13 NAMA + BREATHING)
// ============================================================================
// DrawSVG garis hijau #drawPath, air surut diagonal huruf Our Member, tali bergelombang morph ke nama, & stepper touchpad anti-skip
const bab5El = document.querySelector('#bab5') as HTMLElement | null;
const bab5StageEl = bab5El?.querySelector('.bab5-stage') as HTMLElement | null;
const bab5DrawPathEl = document.querySelector('#drawPath') as SVGPathElement | null;
const bab5MaskTopGapEl = document.querySelector('#bab5MaskTopGap') as SVGRectElement | null;
const bab5MaskMidGapEl = document.querySelector('#bab5MaskMidGap') as SVGRectElement | null;
const bab5MaskBotGapEl = document.querySelector('#bab5MaskBotGap') as SVGRectElement | null;
const bab5BranchDotEl = document.querySelector('#bab5BranchDot') as SVGCircleElement | null;
const bab5TitleSvgEl = document.querySelector('.bab5-title-svg') as SVGSVGElement | null;
const bab5LetterGroups = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-letter-group')) as SVGGElement[]) : [];
const bab5HollowBaseEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-hollow-base')) as SVGPathElement[]) : [];
const bab5WaterFillEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-water-fill')) as SVGPathElement[]) : [];
const bab5WaterShapeEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-water-shape')) as SVGPathElement[]) : [];
const bab5HalfOuterEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-half-outer')) as SVGPathElement[]) : [];
const bab5HalfInnerEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-half-inner')) as SVGPathElement[]) : [];
const bab5UnifiedThreadEl = document.querySelector('#bab5UnifiedThread') as SVGPathElement | null;
const bab5LeadCurtainWrapEl = document.querySelector('#bab5LeadCurtainWrap') as SVGGElement | null;
const bab5LeadLoremGroupEl = document.querySelector('#bab5LeadLoremGroup') as SVGGElement | null;
const bab5LeadCurtainRectEl = document.querySelector('#bab5LeadCurtainRect') as SVGRectElement | null;
const bab5LoremGlyphEls = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-lorem-glyph')) as SVGPathElement[]) : [];
const bab5BranchSlots = bab5El ? (Array.from(bab5El.querySelectorAll('.bab5-branch-slot')) as HTMLElement[]) : [];

if (bab5El && bab5DrawPathEl) {
  const bab5Style = window.getComputedStyle(bab5El);
  const drawPathStyle = window.getComputedStyle(bab5DrawPathEl);
  bab5El.style.setProperty('--member-cream', bab5Style.color);
  bab5El.style.setProperty('--member-green', drawPathStyle.stroke);
}

if (bab5El && bab5StageEl && bab5DrawPathEl && bab5UnifiedThreadEl) {
  const reduceMemberMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const waterPairs = memberTitleLetters.map((l) => MorphSVGPlugin.normalizeStrings(l.waterStartD, l.waterEndD, { shapeIndex: 0 }));
  const outerPairs = memberTitleLetters.map((l) => MorphSVGPlugin.normalizeStrings(l.halfOuterD, l.flowOuterD, {}));
  const innerPairs = memberTitleLetters.map((l) => MorphSVGPlugin.normalizeStrings(l.halfInnerD, l.flowInnerD, {}));
  const streamStepPairs = memberTitleLetters.slice(0, 8).map((l) =>
    MorphSVGPlugin.normalizeStrings(l.streamToHereD, l.streamMorphNextD, { shapeIndex: 0 })
  );
  const flowCenterPairs = [
    MorphSVGPlugin.normalizeStrings(memberStreamFlowKeyframes[0], memberStreamFlowKeyframes[1], { shapeIndex: 0 }),
    MorphSVGPlugin.normalizeStrings(memberStreamFlowKeyframes[1], memberStreamFlowKeyframes[2], { shapeIndex: 0 })
  ];
  const leadGlyphPairs = memberLeadGlyphs.map((lg) => MorphSVGPlugin.normalizeStrings(lg.ribbonSliceD, lg.targetAbsD, {}));

  // Kompilasi pasangan MorphSVG ternormalisasi menjadi interpolator deterministik agar #bab5UnifiedThread bebas glitch spike (0,0) saat scrub pelan maju/mundur
  const compileMorphInterpolator = (pair: string[]): ((u: number) => string) => {
    const startStr = pair[0] || '';
    const endStr = pair[1] || startStr;
    const numRe = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
    const sNums: number[] = [];
    const eNums: number[] = [];
    const parts: string[] = [];
    let lastIdx = 0;
    let m: RegExpExecArray | null;
    while ((m = numRe.exec(startStr)) !== null) {
      parts.push(startStr.slice(lastIdx, m.index));
      sNums.push(Number(m[0]));
      lastIdx = numRe.lastIndex;
    }
    parts.push(startStr.slice(lastIdx));
    numRe.lastIndex = 0;
    while ((m = numRe.exec(endStr)) !== null) {
      eNums.push(Number(m[0]));
    }
    if (!sNums.length || sNums.length !== eNums.length) {
      return (u: number) => (u >= 0.5 ? endStr : startStr);
    }
    const a = Float64Array.from(sNums);
    const b = Float64Array.from(eNums);
    const n = a.length;
    return (u: number) => {
      if (u <= 0) return startStr;
      if (u >= 1) return endStr;
      let out = parts[0];
      for (let k = 0; k < n; k++) {
        out += (a[k] + (b[k] - a[k]) * u).toFixed(2) + parts[k + 1];
      }
      return out;
    };
  };
  const compiledStreamSteps = streamStepPairs.map(compileMorphInterpolator);
  const compiledFlowCenter = flowCenterPairs.map(compileMorphInterpolator);
  const easeFlowCenter0 = gsap.parseEase('power1.inOut');
  const easeFlowCenter1 = gsap.parseEase('power2.out');
  const letterStep = 0.036;
  const drainDur = 0.130;
  const crackDur = 0.042;
  const meltDur = 0.075;
  const tJoin0 = 0.015 + drainDur + 0.012 + 0.022 + 0.048 + meltDur;
  const tFlowCenter = 0.59;
  const tMorphLead = 0.85;
  let lastThreadShown: boolean | null = null;
  let lastThreadD = '';
  const syncBab5UnifiedThread = (t: number) => {
    const shown = t >= tJoin0 && t < tMorphLead;
    if (lastThreadShown !== shown) {
      lastThreadShown = shown;
      bab5UnifiedThreadEl.style.opacity = shown ? '1' : '0';
      bab5UnifiedThreadEl.style.visibility = shown ? 'visible' : 'hidden';
    }
    if (!shown) return;
    let nextD = memberUnifiedThreadFullD;
    if (reduceMemberMotion) {
      if (t < tFlowCenter) {
        const idx = Math.max(0, Math.min(memberTitleLetters.length - 1, Math.floor((t - tJoin0) / letterStep)));
        nextD = memberTitleLetters[idx].streamToHereD;
      } else {
        nextD = memberStreamFlowKeyframes[2];
      }
    } else if (t < tFlowCenter) {
      const rawIdx = Math.floor((t - tJoin0) / letterStep);
      const idx = Math.max(0, Math.min(compiledStreamSteps.length - 1, rawIdx));
      const u = Math.max(0, Math.min(1, (t - (tJoin0 + idx * letterStep)) / letterStep));
      nextD = compiledStreamSteps[idx](u);
    } else if (t < tFlowCenter + 0.14) {
      const u = easeFlowCenter0(Math.max(0, Math.min(1, (t - tFlowCenter) / 0.14)));
      nextD = compiledFlowCenter[0](u);
    } else {
      const u = easeFlowCenter1(Math.max(0, Math.min(1, (t - (tFlowCenter + 0.14)) / 0.12)));
      nextD = compiledFlowCenter[1](u);
    }
    if (nextD !== lastThreadD) {
      lastThreadD = nextD;
      bab5UnifiedThreadEl.setAttribute('d', nextD);
    }
  };

  gsap.set(bab5DrawPathEl, { drawSVG: '0% 0%', strokeWidth: 5, opacity: 1 });
  if (bab5MaskTopGapEl) gsap.set(bab5MaskTopGapEl, { attr: { y: 233, height: 0 } });
  if (bab5MaskMidGapEl) gsap.set(bab5MaskMidGapEl, { attr: { y: 275, height: 0 } });
  if (bab5MaskBotGapEl) gsap.set(bab5MaskBotGapEl, { attr: { y: 308, height: 0 } });
  if (bab5BranchDotEl) gsap.set(bab5BranchDotEl, { attr: { r: 0 } });
  if (bab5TitleSvgEl) gsap.set(bab5TitleSvgEl, { y: 0, opacity: 1, filter: 'blur(0px)', force3D: true });

  bab5LetterGroups.forEach((grp) => {
    gsap.set(grp, {
      y: reduceMemberMotion ? 0 : 42,
      scale: reduceMemberMotion ? 1 : 0.88,
      opacity: 0,
      filter: reduceMemberMotion ? 'blur(0px)' : 'blur(10px)',
      transformOrigin: '50% 50%'
    });
  });
  bab5HollowBaseEls.forEach((el, i) => {
    const l = memberTitleLetters[i];
    if (l) gsap.set(el, { attr: { d: l.fillD }, opacity: 0, strokeWidth: 2.1 });
  });
  bab5WaterFillEls.forEach((el, i) => {
    const l = memberTitleLetters[i];
    if (l) gsap.set(el, { attr: { d: l.fillD }, opacity: 1 });
  });
  bab5WaterShapeEls.forEach((el, i) => {
    const l = memberTitleLetters[i];
    if (l) gsap.set(el, { attr: { d: l.waterStartD } });
  });
  bab5HalfOuterEls.forEach((el, i) => {
    const l = memberTitleLetters[i];
    if (l) gsap.set(el, { attr: { d: l.halfOuterD }, x: 0, y: 0, rotation: 0, opacity: 0, transformOrigin: '50% 50%' });
  });
  bab5HalfInnerEls.forEach((el, i) => {
    const l = memberTitleLetters[i];
    if (l) gsap.set(el, { attr: { d: l.halfInnerD }, x: 0, y: 0, rotation: 0, opacity: 0, transformOrigin: '50% 50%' });
  });
  gsap.set(bab5UnifiedThreadEl, {
    attr: { d: memberTitleLetters[0]?.streamToHereD || memberUnifiedThreadFullD },
    y: 0,
    opacity: 0,
    filter: 'blur(0px)',
    force3D: true
  });
  if (bab5LeadCurtainWrapEl) gsap.set(bab5LeadCurtainWrapEl, { opacity: 1 });
  if (bab5LeadLoremGroupEl) {
    gsap.set(bab5LeadLoremGroupEl, {
      y: 0,
      opacity: 0,
      force3D: true
    });
  }
  if (bab5LeadCurtainRectEl) {
    gsap.set(bab5LeadCurtainRectEl, { attr: { x: 490, width: 540 } });
  }
  bab5LoremGlyphEls.forEach((el, j) => {
    const lg = memberLeadGlyphs[j];
    if (lg) gsap.set(el, { attr: { d: lg.ribbonSliceD }, fillOpacity: 0, strokeWidth: 1.8 });
  });
  bab5BranchSlots.forEach((slot) => {
    gsap.set(slot, { y: 0, opacity: 0, force3D: true });
    slot.querySelectorAll('.member-name').forEach((node) => {
      const nameEl = node as HTMLElement;
      const isLeft = nameEl.classList.contains('is-left');
      gsap.set(nameEl, {
        x: () => (reduceMemberMotion ? 0 : (isLeft ? 48 : -48) * getUiScale()),
        clipPath: reduceMemberMotion ? 'inset(0% 0% 0% 0%)' : isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)',
        opacity: 0,
        force3D: true
      });
    });
  });

  // 1a. Sebelum pin: garis hijau menggambar lengkungan awal 0% -> origEnd% tepat saat masuk layar
  gsap.fromTo(
    bab5DrawPathEl,
    { drawSVG: '0% 0%' },
    {
      drawSVG: `0% ${memberDrawOrigEndPct}%`,
      ease: 'none',
      scrollTrigger: {
        trigger: bab5El,
        start: 'top 80%',
        end: 'top 2%',
        scrub: true,
        invalidateOnRefresh: true
      }
    }
  );

  // 1b. Sebelum pin: judul Our Member masuk lembut agar tampil solid utuh tepat saat ter-pin
  if (bab5LetterGroups.length) {
    const bab5IntroTl = gsap.timeline({
      scrollTrigger: {
        trigger: bab5El,
        start: 'top 58%',
        end: 'top 2%',
        scrub: true
      }
    });
    bab5LetterGroups.forEach((grp, i) => {
      bab5IntroTl.fromTo(
        grp,
        {
          y: reduceMemberMotion ? 0 : 42,
          scale: reduceMemberMotion ? 1 : 0.88,
          opacity: 0,
          filter: reduceMemberMotion ? 'blur(0px)' : 'blur(10px)'
        },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.56,
          ease: 'power2.out'
        },
        i * 0.048
      );
    });
  }

  // 2. Ter-pin di background hitam:
  //    (a) Air isian solid huruf surut miring bergelombang kiri-atas -> kanan-bawah berurutan kiri -> kanan (sisa outline bolong)
  //    (b) Outline pecah asimetris (sisi luar patah dulu, lalu sisi dalam ikut patah)
  //    (c) Langsung luntur ke kanan menyambung huruf ke huruf (O -> u -> r -> M ...) dan terus ke bawah
  // Ruang scroll Zone A (Our Member -> Lead #1) tetap ringan (~417px), sementara Zone B (Lead #1 -> 4-4 g1/g2/g3)
  // memakai stepper anti-skip yang sinkron dengan ScrollSmoother & meredam ekor inersia touchpad agar tidak pernah loncat cluster.
  const ZONE_B_START = 1.07 / 4.60; // ~0.2326 -> ~417px scroll untuk Our Member -> Lorem Ipsum #1
  const CLUSTER_SNAP_P = [0.325, 0.520, 0.710, 0.900] as const;
  const CLUSTER_BOUNDS: ReadonlyArray<readonly [number, number]> = [
    [ZONE_B_START - 0.01, 0.425],
    [0.405, 0.615],
    [0.595, 0.805],
    [0.785, 1.01]
  ];
  let activeClusterIdx = 0;
  let desiredClusterIdx = 0;
  let snapTargetClusterIdx: number | null = null;
  let snapResetTimer = 0;
  let prevBab5Progress = 0;
  let wheelLockMinUntil = 0;
  let wheelInertiaTailUntil = 0;
  let lastWheelTs = -Infinity;
  let lastWheelAbsDelta = 0;
  let lastStepDir = 0;
  let wheelAccum = 0;
  let clusterAnimTl: gsap.core.Timeline | null = null;
  hoverCleanups.push(() => {
    clusterAnimTl?.kill();
    clusterAnimTl = null;
    if (snapResetTimer) {
      window.clearTimeout(snapResetTimer);
      snapResetTimer = 0;
    }
  });

  const hideBranchImmediate = (slot: HTMLElement) => {
    gsap.set(slot, { y: 0, opacity: 0 });
    slot.querySelectorAll('.member-name').forEach((node) => {
      const el = node as HTMLElement;
      const isLeft = el.classList.contains('is-left');
      gsap.set(el, {
        x: reduceMemberMotion ? 0 : (isLeft ? 48 : -48) * getUiScale(),
        clipPath: reduceMemberMotion ? 'inset(0% 0% 0% 0%)' : isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)',
        opacity: 0
      });
    });
  };

  const resetToLeadForTitleZone = () => {
    clusterAnimTl?.kill();
    clusterAnimTl = null;
    activeClusterIdx = 0;
    desiredClusterIdx = 0;
    bab5BranchSlots.forEach(hideBranchImmediate);
    if (bab5DrawPathEl) gsap.set(bab5DrawPathEl, { strokeWidth: 1.5 });
    if (bab5BranchDotEl) gsap.set(bab5BranchDotEl, { attr: { r: 0 } });
    if (bab5LeadCurtainWrapEl) gsap.set(bab5LeadCurtainWrapEl, { opacity: 1 });
    if (bab5LeadCurtainRectEl) gsap.set(bab5LeadCurtainRectEl, { attr: { x: 490, width: 540 } });
  };

  const animateBranchSlotDiscrete = (tl: gsap.core.Timeline, slot: HTMLElement, atTime: number, mode: 'enter' | 'exit') => {
    const names = Array.from(slot.querySelectorAll('.member-name')) as HTMLElement[];
    if (mode === 'enter') {
      tl.set(slot, { opacity: 1 }, atTime);
      names.forEach((nameEl) => {
        const isLeft = nameEl.classList.contains('is-left');
        const isRow2 = nameEl.classList.contains('is-row2');
        const startX = (isLeft ? 48 : -48) * getUiScale();
        const startClip = isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
        if (reduceMemberMotion) {
          tl.fromTo(nameEl, { x: 0, clipPath: 'inset(0% 0% 0% 0%)', opacity: 0 }, { opacity: 1, duration: 0.14 }, atTime);
        } else {
          tl.fromTo(
            nameEl,
            { x: startX, clipPath: startClip, opacity: 0.2 },
            { x: 0, clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 0.28, ease: 'power3.out' },
            atTime + (isRow2 ? 0.055 : 0)
          );
        }
      });
    } else {
      names.forEach((nameEl) => {
        const isLeft = nameEl.classList.contains('is-left');
        const isRow2 = nameEl.classList.contains('is-row2');
        const endX = (isLeft ? 44 : -44) * getUiScale();
        const endClip = isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
        if (reduceMemberMotion) {
          tl.to(nameEl, { opacity: 0, duration: 0.12 }, atTime);
        } else {
          tl.to(
            nameEl,
            { x: endX, clipPath: endClip, opacity: 0, duration: 0.18, ease: 'power2.in' },
            atTime + (isRow2 ? 0.025 : 0)
          );
        }
      });
      tl.set(slot, { opacity: 0 }, atTime + (reduceMemberMotion ? 0.13 : 0.21));
    }
  };

  const stepClusterQueue = () => {
    if (clusterAnimTl || activeClusterIdx === desiredClusterIdx) return;
    const step = desiredClusterIdx > activeClusterIdx ? 1 : -1;
    transitionToCluster(activeClusterIdx + step);
  };

  const transitionToCluster = (nextIdx: number) => {
    if (nextIdx === activeClusterIdx) return;
    const prevIdx = activeClusterIdx;
    activeClusterIdx = nextIdx;
    clusterAnimTl?.kill();

    // Amankan slot lain yang tidak terlibat agar langsung bersih
    bab5BranchSlots.forEach((slot, k) => {
      if (k + 1 !== prevIdx && k + 1 !== nextIdx) hideBranchImmediate(slot);
    });
    if (prevIdx !== 0 && nextIdx !== 0 && bab5LeadCurtainWrapEl) {
      gsap.set(bab5LeadCurtainWrapEl, { opacity: 0 });
    }

    const tl = gsap.timeline({
      onComplete: () => {
        if (clusterAnimTl === tl) {
          clusterAnimTl = null;
          stepClusterQueue();
        }
      }
    });
    clusterAnimTl = tl;

    // 1. Tutup cluster sebelumnya ke sumbu pusat
    if (prevIdx === 0) {
      if (bab5LeadCurtainRectEl && !reduceMemberMotion) {
        tl.to(bab5LeadCurtainRectEl, { attr: { x: 760, width: 0 }, duration: 0.17, ease: 'power2.in' }, 0);
      }
      if (bab5LeadCurtainWrapEl) {
        tl.set(bab5LeadCurtainWrapEl, { opacity: 0 }, reduceMemberMotion ? 0.12 : 0.17);
      }
    } else if (bab5BranchSlots[prevIdx - 1]) {
      animateBranchSlotDiscrete(tl, bab5BranchSlots[prevIdx - 1], 0, 'exit');
    }

    // 2. Sesuaikan garis hijau + titik tengah sesuai target (Lead 1 nama vs Cabang 4-4)
    //    Saat pindah antar klaster 4-4: Breathing Split (celah tengah melebar halus, stroke tipis 1.5 -> 0.85 -> 1.5 di tempat)
    const isLeadTarget = nextIdx === 0;
    const tOpen = reduceMemberMotion ? 0.13 : 0.21;
    if (!isLeadTarget && prevIdx > 0 && !reduceMemberMotion) {
      if (bab5MaskTopGapEl && bab5MaskBotGapEl) {
        tl.set(bab5MaskTopGapEl, { attr: { y: 233, height: 0 } }, 0.02)
          .set(bab5MaskBotGapEl, { attr: { y: 308, height: 0 } }, 0.02);
      }
      if (bab5MaskMidGapEl) {
        tl.to(bab5MaskMidGapEl, { attr: { y: 256, height: 38 }, duration: 0.17, ease: 'sine.inOut' }, 0.02)
          .to(bab5MaskMidGapEl, { attr: { y: 266, height: 18 }, duration: 0.28, ease: 'power2.out' }, tOpen);
      }
      if (bab5DrawPathEl) {
        tl.to(bab5DrawPathEl, { strokeWidth: 0.85, duration: 0.17, ease: 'sine.inOut' }, 0.02)
          .to(bab5DrawPathEl, { strokeWidth: 1.5, duration: 0.28, ease: 'power2.out' }, tOpen);
      }
      if (bab5BranchDotEl) {
        tl.to(bab5BranchDotEl, { attr: { r: 2.4 }, duration: 0.17, ease: 'sine.inOut' }, 0.02)
          .to(bab5BranchDotEl, { attr: { r: 3.2 }, duration: 0.28, ease: 'power2.out' }, tOpen);
      }
    } else {
      if (bab5MaskTopGapEl && bab5MaskMidGapEl && bab5MaskBotGapEl) {
        tl.to(bab5MaskTopGapEl, { attr: { y: 233, height: isLeadTarget ? 9 : 0 }, duration: 0.16, ease: 'power2.inOut' }, 0.04)
          .to(bab5MaskBotGapEl, { attr: { y: 308, height: isLeadTarget ? 9 : 0 }, duration: 0.16, ease: 'power2.inOut' }, 0.04)
          .to(bab5MaskMidGapEl, { attr: { y: isLeadTarget ? 248 : 266, height: isLeadTarget ? 54 : 18 }, duration: 0.18, ease: 'power2.inOut' }, 0.04);
      }
      if (bab5DrawPathEl) {
        tl.to(bab5DrawPathEl, { strokeWidth: 1.5, duration: 0.16, ease: 'power2.out' }, 0.04);
      }
      if (bab5BranchDotEl) {
        tl.to(bab5BranchDotEl, { attr: { r: isLeadTarget ? 0 : 3.2 }, duration: 0.16, ease: 'power2.out' }, 0.08);
      }
    }

    // 3. Buka tuntas 100% cluster baru setelah cluster lama bersih menutup (0 overlap)
    if (nextIdx === 0) {
      if (bab5LeadCurtainWrapEl) tl.set(bab5LeadCurtainWrapEl, { opacity: 1 }, tOpen);
      if (bab5LeadCurtainRectEl && !reduceMemberMotion) {
        tl.fromTo(
          bab5LeadCurtainRectEl,
          { attr: { x: 760, width: 0 } },
          { attr: { x: 490, width: 540 }, duration: 0.24, ease: 'power3.out' },
          tOpen
        );
      }
    } else if (bab5BranchSlots[nextIdx - 1]) {
      animateBranchSlotDiscrete(tl, bab5BranchSlots[nextIdx - 1], tOpen, 'enter');
    }
  };

  let bab5St: ScrollTrigger | null = null;
  let bab5WheelAttached = false;

  const getClusterScrollY = (idx: number) => {
    if (!bab5St) return 0;
    return Math.round(bab5St.start + (bab5St.end - bab5St.start) * CLUSTER_SNAP_P[idx]);
  };

  const snapScrollToCluster = (idx: number) => {
    const targetY = getClusterScrollY(idx);
    snapTargetClusterIdx = idx;
    window.clearTimeout(snapResetTimer);
    snapResetTimer = window.setTimeout(() => {
      snapTargetClusterIdx = null;
    }, 1600);
    if (smoother) {
      smoother.scrollTo(targetY, true);
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const onBab5Wheel = (e: WheelEvent) => {
    const now = performance.now();
    const dy = e.deltaY;
    if (Math.abs(dy) >= 0.5) {
      if (isMusicOpen.value || fullscreenVideoId.value !== null) return;
      if ((e.target as HTMLElement | null)?.closest('.music-popover')) return;
      const st = bab5St;
      if (!st || !st.isActive) return;
      const gap = now - lastWheelTs;
      lastWheelTs = now;
      const prevAbs = lastWheelAbsDelta;
      lastWheelAbsDelta = Math.abs(dy);
      const p = st.progress;
      if (p < ZONE_B_START || p > 0.995) return;

      const dir = dy > 0 ? 1 : -1;

      if (now < wheelLockMinUntil) {
        if (gap <= 140 && dir === lastStepDir) {
          wheelInertiaTailUntil = now + 180;
        }
        e.preventDefault();
        return;
      }

      const isReaccelSwipe = Math.abs(dy) >= 28 && Math.abs(dy) > prevAbs * 1.5;
      if (now < wheelInertiaTailUntil && gap <= 140 && dir === lastStepDir && !isReaccelSwipe) {
        wheelInertiaTailUntil = now + 180;
        e.preventDefault();
        return;
      }

      if ((dir > 0 && activeClusterIdx >= 3) || (dir < 0 && activeClusterIdx <= 0)) {
        wheelAccum = 0;
        return;
      }

      e.preventDefault();
      wheelAccum += dy;
      if (Math.abs(wheelAccum) < 8) return;
      wheelAccum = 0;

      const nextIdx = Math.max(0, Math.min(3, activeClusterIdx + dir));
      if (nextIdx !== activeClusterIdx) {
        desiredClusterIdx = nextIdx;
        lastStepDir = dir;
        wheelLockMinUntil = now + 560;
        wheelInertiaTailUntil = now + 220;
        stepClusterQueue();
        snapScrollToCluster(nextIdx);
      }
    }
  };

  const attachBab5Wheel = () => {
    if (bab5WheelAttached) return;
    bab5WheelAttached = true;
    window.addEventListener('wheel', onBab5Wheel, { passive: false });
  };

  const detachBab5Wheel = () => {
    if (!bab5WheelAttached) return;
    bab5WheelAttached = false;
    window.removeEventListener('wheel', onBab5Wheel);
  };
  hoverCleanups.push(detachBab5Wheel);

  // Total pin 2.45x tinggi layar agar Zone A tetap ringan (~417px) dan tiap cluster di Zone B punya ~340px
  const bab5MainTl = gsap.timeline({
    onUpdate: () => syncBab5UnifiedThread(bab5MainTl.time()),
    scrollTrigger: {
      trigger: bab5StageEl,
      start: 'top top',
      end: () => '+=' + Math.round(2.45 * REF_STAGE_H * getUiScale()),
      scrub: true,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onEnter: attachBab5Wheel,
      onEnterBack: attachBab5Wheel,
      onLeave: detachBab5Wheel,
      onLeaveBack: detachBab5Wheel,
      onRefresh: (self) => {
        bab5St = self;
        if (self.isActive) attachBab5Wheel();
        else detachBab5Wheel();
        syncBab5UnifiedThread(bab5MainTl.time());
      },
      onUpdate: (self) => {
        const p = self.progress;
        const prevP = prevBab5Progress;
        prevBab5Progress = p;
        const now = performance.now();

        if (p < ZONE_B_START) {
          if (snapTargetClusterIdx === 0 && p >= ZONE_B_START - 0.015) return;
          if (snapTargetClusterIdx !== null) {
            snapTargetClusterIdx = null;
            window.clearTimeout(snapResetTimer);
          }
          if (clusterAnimTl || activeClusterIdx !== 0 || desiredClusterIdx !== 0) resetToLeadForTitleZone();
          return;
        }
        if (!bab5BranchSlots.length) return;

        // Cegah momentum ScrollSmoother yang tersisa saat baru masuk Zone B dari Zone A (Our Member -> Lead #1)
        if (prevP < ZONE_B_START && p <= 0.99 && now - lastWheelTs < 1200) {
          const leadY = Math.round(self.start + (self.end - self.start) * CLUSTER_SNAP_P[0]);
          wheelLockMinUntil = now + 560;
          wheelInertiaTailUntil = now + 220;
          lastStepDir = 1;
          wheelAccum = 0;
          desiredClusterIdx = 0;
          if (window.scrollY > leadY + 40) {
            snapTargetClusterIdx = 0;
            window.clearTimeout(snapResetTimer);
            snapResetTimer = window.setTimeout(() => { snapTargetClusterIdx = null; }, 1600);
            if (smoother) smoother.scrollTo(leadY, true);
            else window.scrollTo({ top: leadY, behavior: 'smooth' });
          }
          if (activeClusterIdx !== 0) stepClusterQueue();
          return;
        }

        // Cegah momentum ScrollSmoother meloncati Cluster 3 saat kembali masuk dari Footer
        if (prevP >= 0.995 && p < 0.995 && activeClusterIdx === 3 && now - lastWheelTs < 1200) {
          const g3Y = Math.round(self.start + (self.end - self.start) * CLUSTER_SNAP_P[3]);
          wheelLockMinUntil = now + 560;
          wheelInertiaTailUntil = now + 220;
          lastStepDir = -1;
          wheelAccum = 0;
          desiredClusterIdx = 3;
          if (window.scrollY < g3Y - 40) {
            snapTargetClusterIdx = 3;
            window.clearTimeout(snapResetTimer);
            snapResetTimer = window.setTimeout(() => { snapTargetClusterIdx = null; }, 1600);
            if (smoother) smoother.scrollTo(g3Y, true);
            else window.scrollTo({ top: g3Y, behavior: 'smooth' });
          }
          return;
        }

        if (snapTargetClusterIdx !== null) {
          const [minB, maxB] = CLUSTER_BOUNDS[snapTargetClusterIdx];
          if (p >= minB + 0.025 && p <= maxB - 0.025) {
            snapTargetClusterIdx = null;
            window.clearTimeout(snapResetTimer);
          } else {
            desiredClusterIdx = snapTargetClusterIdx;
            stepClusterQueue();
            return;
          }
        }

        const t1 = desiredClusterIdx >= 1 ? 0.405 : 0.425;
        const t2 = desiredClusterIdx >= 2 ? 0.595 : 0.615;
        const t3 = desiredClusterIdx >= 3 ? 0.785 : 0.805;
        desiredClusterIdx = p < t1 ? 0 : p < t2 ? 1 : p < t3 ? 2 : 3;
        stepClusterQueue();
      }
    }
  });
  bab5St = bab5MainTl.scrollTrigger ?? null;
  if (bab5St?.isActive) attachBab5Wheel();

  // Jeda awal super singkat supaya huruf solid terlihat utuh lalu langsung merespons scroll
  bab5MainTl.to({}, { duration: 0.015 });

  memberTitleLetters.forEach((l, i) => {
    const hollowEl = bab5HollowBaseEls[i];
    const waterFillEl = bab5WaterFillEls[i];
    const waterShapeEl = bab5WaterShapeEls[i];
    const outerEl = bab5HalfOuterEls[i];
    const innerEl = bab5HalfInnerEls[i];
    if (!hollowEl || !waterFillEl || !waterShapeEl || !outerEl || !innerEl) return;

    const tStart = 0.015 + i * letterStep;
    const tEmpty = tStart + drainDur;
    const tCrackOut = tEmpty + 0.012;
    const tCrackIn = tCrackOut + 0.022;
    const tMelt = tCrackIn + 0.048;
    const tJoin = tMelt + meltDur;

    const outDx = reduceMemberMotion ? 0 : -5.5;
    const outDy = reduceMemberMotion ? 0 : 4.2;
    const outRot = reduceMemberMotion ? 0 : -5.5;
    const inDx = reduceMemberMotion ? 0 : 5.5;
    const inDy = reduceMemberMotion ? 0 : -3.8;
    const inRot = reduceMemberMotion ? 0 : 8.5;

    bab5MainTl
      // Langkah 1: Munculkan outline di balik isian + surutkan isian padat seperti air miring bergelombang kiri atas -> kanan bawah
      .fromTo(hollowEl, { opacity: 0 }, { opacity: 1, duration: 0.014, ease: 'none', immediateRender: false }, tStart)
      .to(
        waterShapeEl,
        { morphSVG: { shape: l.waterEndD, precompile: waterPairs[i] }, duration: drainDur, ease: 'none', immediateRender: false },
        tStart
      )
      .fromTo(waterFillEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tEmpty)
      // Langkah 2: Setelah isian habis (sisa outline bolong), tukar atomik ke sisi luar & sisi dalam terpisah lalu pecahkan bertahap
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
      // Langkah 3: Kedua sisi luntur mulus tepat menyambung ke #bab5UnifiedThread di tJoin (bebas diagonal berundak & bebas konflik attr.d)
      .fromTo(
        outerEl,
        { x: outDx, y: outDy, rotation: outRot },
        { morphSVG: { shape: l.flowOuterD, precompile: outerPairs[i] }, x: 0, y: 0, rotation: 0, duration: meltDur, ease: 'power2.in', immediateRender: false },
        tMelt
      )
      .fromTo(
        innerEl,
        { x: inDx, y: inDy, rotation: inRot },
        { morphSVG: { shape: l.flowInnerD, precompile: innerPairs[i] }, x: 0, y: 0, rotation: 0, duration: meltDur, ease: 'power2.in', immediateRender: false },
        tMelt
      )
      .fromTo(outerEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tJoin)
      .fromTo(innerEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tJoin);
  });

  // 3. Aliran luntur O..r langsung terus mengarah mulus ke tengah layar [524..996, y=385] lalu me-morph menjadi huruf LOREM IPSUM ke-1
  //    + garis hijau #drawPath bergerak cepat paralel sesuai lintasan menyilang -> loop kiri -> atas -> lurus tengah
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
    );

  if (reduceMemberMotion) {
    bab5MainTl.fromTo(bab5LeadLoremGroupEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tMorphLead);
    bab5LoremGlyphEls.forEach((el, j) => {
      const lg = memberLeadGlyphs[j];
      if (lg) gsap.set(el, { attr: { d: lg.targetAbsD }, fillOpacity: 0.74, strokeWidth: 0 });
    });
  } else {
    // Tukar atomik pita pusat -> 22 segmen huruf LOREM IPSUM (pita pusat dikendalikan penuh oleh syncBab5UnifiedThread)
    bab5MainTl.fromTo(bab5LeadLoremGroupEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tMorphLead - 0.001);

    bab5LoremGlyphEls.forEach((el, j) => {
      const lg = memberLeadGlyphs[j];
      if (!lg) return;
      const tL = tMorphLead + j * 0.003;
      bab5MainTl
        .fromTo(
          el,
          { fillOpacity: 0, strokeWidth: 1.8 },
          { morphSVG: { shape: lg.targetAbsD, precompile: leadGlyphPairs[j] }, duration: 0.14, ease: 'power2.inOut', immediateRender: false },
          tL
        )
        .fromTo(
          el,
          { fillOpacity: 0, strokeWidth: 1.8 },
          { fillOpacity: 0.74, strokeWidth: 0, duration: 0.10, ease: 'power1.out', immediateRender: false },
          tL + 0.07
        );
    });
  }
  syncBab5UnifiedThread(0);

  // 4. Garis hijau sudah di tengah -> membuka celah & titik atas/bawah lebih awal agar tidak menabrak huruf LOREM IPSUM yang sedang me-morph
  const tMaskLead = 0.86;

  // Parallax-out lembut & berarah untuk kloter terakhir #bab5 saat memasuki #thankyou:
  // pembungkus luar (.member-exit-box) bebas clip-path sehingga huruf utuh tidak terpotong;
  // teks mengikuti garis hijau namun sedikit lebih cepat saat melayang ke atas-kiri / atas-kanan & memudar mulus
  const bab5NextEl = document.querySelector('#thankyou') ?? document.querySelector('footer.end');
  if (bab5NextEl && !reduceMemberMotion) {
    const bab5LeftExitEls = Array.from(
      document.querySelectorAll('#bab5 .member-exit-box.is-left')
    ) as HTMLElement[];
    const bab5RightExitEls = Array.from(
      document.querySelectorAll('#bab5 .member-exit-box.is-right')
    ) as HTMLElement[];
    const bab5ExitTl = gsap.timeline({
      scrollTrigger: {
        trigger: bab5NextEl,
        start: 'top bottom',
        end: 'top 20%',
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    if (bab5LeftExitEls.length) {
      bab5ExitTl
        .fromTo(
          bab5LeftExitEls,
          { x: 0, y: 0 },
          {
            x: () => -Math.round(64 * getUiScale()),
            y: () => -Math.round(0.30 * REF_STAGE_H * getUiScale()),
            duration: 1,
            ease: 'none',
            force3D: true
          },
          0
        )
        .fromTo(
          bab5LeftExitEls,
          { opacity: 1 },
          { opacity: 0, duration: 0.78, ease: 'sine.inOut' },
          0
        );
    }
    if (bab5RightExitEls.length) {
      bab5ExitTl
        .fromTo(
          bab5RightExitEls,
          { x: 0, y: 0 },
          {
            x: () => Math.round(64 * getUiScale()),
            y: () => -Math.round(0.30 * REF_STAGE_H * getUiScale()),
            duration: 1,
            ease: 'none',
            force3D: true
          },
          0
        )
        .fromTo(
          bab5RightExitEls,
          { opacity: 1 },
          { opacity: 0, duration: 0.78, ease: 'sine.inOut' },
          0
        );
    }
    bab5ExitTl
      .fromTo(
        '#bab5 .bab5-line-svg',
        { y: 0 },
        {
          y: () => -Math.round(0.26 * REF_STAGE_H * getUiScale()),
          duration: 1,
          ease: 'none',
          force3D: true
        },
        0
      )
      .fromTo(
        '#bab5 .bab5-line-svg',
        { opacity: 1 },
        { opacity: 0, duration: 0.90, ease: 'sine.inOut' },
        0
      );
  }

  if (bab5MaskMidGapEl && bab5MaskTopGapEl && bab5MaskBotGapEl) {
    bab5MainTl
      .fromTo(
        bab5MaskMidGapEl,
        { attr: { y: 275, height: 0 } },
        { attr: { y: 248, height: 54 }, duration: 0.20, ease: 'power2.out', immediateRender: false },
        tMaskLead
      )
      .fromTo(
        bab5MaskTopGapEl,
        { attr: { y: 233, height: 0 } },
        { attr: { y: 233, height: 9 }, duration: 0.20, ease: 'power2.out', immediateRender: false },
        tMaskLead
      )
      .fromTo(
        bab5MaskBotGapEl,
        { attr: { y: 308, height: 0 } },
        { attr: { y: 308, height: 9 }, duration: 0.20, ease: 'power2.out', immediateRender: false },
        tMaskLead
      );
  }

  // Ruang scroll akhir pin setelah t=1.07 hingga t=4.60 untuk bantalan Lead #1 + cluster 1 -> 2 -> 3
  bab5MainTl.to({}, { duration: 3.53 }, 1.07);
}

// ============================================================================
// SECTION: ANIMASI HALAMAN THANK YOU (PENUTUP GELAP SEBELUM FOOTER)
// ============================================================================
const thankYouEl = document.querySelector('#thankyou') as HTMLElement | null;
const thankYouTitleEl = thankYouEl?.querySelector('.thankyou-title') as HTMLElement | null;
const thankYouExitEl = thankYouEl?.querySelector('.thankyou-exit') as HTMLElement | null;
if (thankYouEl && thankYouTitleEl) {
  const reduceThankYouMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tyFooterEl = document.querySelector('footer.end') as HTMLElement | null;

  // Kecepatan keluar vertikal gabungan scroll normal + parallax lembut batang hijau (0.28 * stageH sepanjang 0.80 * vh)
  const getBab5ExitRate = () => {
    const vh = window.innerHeight || REF_STAGE_H;
    const stageH = REF_STAGE_H * getUiScale();
    return 1 + (0.28 * stageH) / Math.max(1, 0.8 * vh);
  };

  // Hitung posisi top #thankyou (px) saat ujung bawah garis hijau & teks LOREM IPSUM #bab5 benar-benar keluar dari atas layar
  const getBab5ClearTopPx = () => {
    const vh = window.innerHeight || REF_STAGE_H;
    const u = getUiScale();
    // Ujung bawah #drawPath berada di +120.3u dari tengah layar (+8u margin tutup garis)
    const yBottom0 = vh * 0.5 + 128 * u;
    const deltaClear = yBottom0 / getBab5ExitRate();
    return Math.max(0, Math.round(vh - deltaClear));
  };

  // Mulai memunculkan THANK YOU. secara halus begitu baris atas LOREM IPSUM mencapai tepi atas layar (tinggal sedikit lagi keluar)
  const getBab5TitleRevealTopPx = () => {
    const vh = window.innerHeight || REF_STAGE_H;
    const u = getUiScale();
    const yTrigger = Math.max(0, vh * 0.5 - 45 * u);
    const deltaStart = yTrigger / getBab5ExitRate();
    return Math.min(
      Math.round(vh * 0.88),
      Math.max(getBab5ClearTopPx() + Math.round(90 * u), Math.round(vh - deltaStart))
    );
  };

  if (reduceThankYouMotion) {
    gsap.set(thankYouTitleEl, { opacity: 1, y: 0, scale: 1 });
  } else {
    const thankYouEnterTl = gsap.timeline({
      scrollTrigger: {
        trigger: thankYouEl,
        start: () => 'top ' + getBab5TitleRevealTopPx() + 'px',
        end: 'bottom 100%',
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    thankYouEnterTl
      .fromTo(
        thankYouTitleEl,
        { opacity: 0 },
        { opacity: 1, duration: 1, ease: 'sine.inOut' },
        0
      )
      .fromTo(
        thankYouTitleEl,
        {
          y: () => Math.round(96 * getUiScale()),
          scale: 0.94
        },
        {
          y: 0,
          scale: 1,
          duration: 1,
          ease: 'power1.out',
          force3D: true
        },
        0
      );
  }
  if (tyFooterEl && !reduceThankYouMotion) {
    // Tambah ruang gelap ~1cm (+38u) di bawah THANK YOU sebelum footer naik, lalu paralaks footer naik lebih cepat 1cm (y: +38u -> 0) hingga mendarat pas di bawah layar tanpa celah
    gsap.fromTo(
      tyFooterEl,
      { y: () => Math.round(38 * getUiScale()) },
      {
        y: 0,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: thankYouEl,
          start: 'bottom 88%',
          end: () => 'bottom ' + Math.round(window.innerHeight - tyFooterEl.offsetHeight * 0.96) + 'px',
          scrub: true,
          invalidateOnRefresh: true
        }
      }
    );
  }
  if (thankYouExitEl && tyFooterEl && !reduceThankYouMotion) {
    gsap.fromTo(
      thankYouExitEl,
      { y: 0, opacity: 1 },
      {
        y: () => -Math.round(0.46 * REF_STAGE_H * getUiScale()),
        opacity: 0,
        ease: 'power1.in',
        force3D: true,
        immediateRender: false,
        scrollTrigger: {
          trigger: thankYouEl,
          start: 'bottom 98%',
          end: () => 'bottom ' + Math.round(window.innerHeight - tyFooterEl.offsetHeight * 0.92) + 'px',
          scrub: true,
          invalidateOnRefresh: true
        }
      }
    );
  }

  // Kembang api kanvas latar belakang khusus #thankyou (aktif penuh di area gelap, mati total di luar area)
  const fireworksCanvasEl = thankYouFireworksEl.value;
  if (fireworksCanvasEl) {
    const reduceFireworksMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fireworks = createThankYouFireworks(fireworksCanvasEl, {
      getUiScale,
      getViewportWidth,
      initialAlpha: 0
    });

    const winWithDebug = window as Window & {
      __elcioneFireworksDebug?: () => FireworksDebugState;
    };
    if (import.meta.env.DEV) {
      winWithDebug.__elcioneFireworksDebug = () => fireworks.getDebugState();
    }

    let cachedThankYouHeight = thankYouEl.offsetHeight;

    // Memperbarui kotak zona aman teks THANK YOU. agar percikan di belakang huruf meredup lembut
    const syncThankYouSafeRect = (force = false) => {
      if (!force && !fireworks.getDebugState().active) return;
      const rect = thankYouTitleEl.getBoundingClientRect();
      fireworks.setSafeRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      });
    };

    // Posisi top #thankyou (px) saat mulai memicu kembang api ketika scroll turun:
    // begitu baris atas #bab5 sudah lewat dan THANK YOU. mulai naik ke layar (~0.15 opacity), kembang api langsung menyala
    const getBab5FireworksDownStartTopPx = () => {
      const u = getUiScale();
      const clearTop = getBab5ClearTopPx();
      const revealTop = getBab5TitleRevealTopPx();
      return Math.min(revealTop - Math.round(24 * u), clearTop + Math.round(72 * u));
    };

    // Hitung posisi top #thankyou (px) saat scroll naik hingga baris pertama (paling atas) LOREM IPSUM masuk layar dari atas
    const getBab5Row1EnterTopPx = () => {
      const vh = window.innerHeight || REF_STAGE_H;
      const u = getUiScale();
      const yRow1InStage = vh * 0.5 + 8 * u;
      const deltaRow1 = yRow1InStage / getBab5ExitRate();
      return Math.max(getBab5FireworksDownStartTopPx() + Math.round(44 * u), Math.round(vh - deltaRow1));
    };

    // Menyelaraskan amplop opasitas masuk/keluar & status spawn terhadap posisi scroll #thankyou
    // - Saat scroll turun: menyala lebih awal begitu THANK YOU. mulai naik memasuki area bawah layar (clearTop + 72u)
    // - Saat scroll naik: tetap menyala melewati batang hijau & baris kedua, baru padam saat baris pertama LOREM IPSUM masuk layar
    const syncFireworksEnvelope = (self: ScrollTrigger) => {
      if (reduceFireworksMotion.matches) {
        fireworks.stop();
        return;
      }
      const vh = window.innerHeight || REF_STAGE_H;
      const u = getUiScale();
      const downStartTop = getBab5FireworksDownStartTopPx();
      const row1EnterTop = getBab5Row1EnterTopPx();
      const totalSpan = Math.max(1, self.end - self.start);
      const scrollOffset = gsap.utils.clamp(0, totalSpan, self.scroll() - self.start);
      const tyTop = row1EnterTop - scrollOffset;
      const isActiveFw = fireworks.getDebugState().active;

      if (!isActiveFw) {
        // Saat turun dari #bab5, tunggu hingga melampaui titik nyala awal (baris atas #bab5 sudah lewat & THANK YOU. mulai masuk)
        if (self.direction >= 0 && tyTop > downStartTop) {
          return;
        }
        // Saat baru masuk zona dari atas sambil scroll naik sebelum titik nyala, tetap padam
        if (self.direction < 0 && tyTop > downStartTop) {
          return;
        }
        if (self.isActive) {
          syncThankYouSafeRect(true);
          fireworks.start({ burstNow: true });
        }
      }

      const downOffset = Math.max(0, downStartTop - tyTop);
      const exitStartOffset = Math.max(1, row1EnterTop + cachedThankYouHeight - 0.98 * vh);
      const enterSpan = Math.max(1, Math.round(28 * u));
      const downEnterAlpha = gsap.utils.clamp(0, 1, downOffset / enterSpan);
      const upFadeSpan = Math.max(1, Math.round(24 * u));
      const upFadeAlpha = gsap.utils.clamp(0, 1, scrollOffset / upFadeSpan);
      const enterAlpha = tyTop <= downStartTop ? downEnterAlpha : upFadeAlpha;

      const exitSpan = Math.max(1, totalSpan - exitStartOffset);
      const exitT = gsap.utils.clamp(0, 1, (scrollOffset - exitStartOffset) / exitSpan);
      const exitAlpha = Math.cos(exitT * Math.PI * 0.5);

      fireworks.setMasterAlpha(Math.min(enterAlpha, exitAlpha));
      fireworks.setSpawning(exitT < 0.58 && enterAlpha > 0.05);
      syncThankYouSafeRect(true);
    };

    let fireworksResizeTimer: number | null = null;
    const handleFireworksResize = () => {
      if (fireworksResizeTimer !== null) {
        window.clearTimeout(fireworksResizeTimer);
      }
      fireworksResizeTimer = window.setTimeout(() => {
        fireworksResizeTimer = null;
        cachedThankYouHeight = thankYouEl.offsetHeight;
        fireworks.resize();
        syncThankYouSafeRect(false);
      }, 140);
    };
    window.addEventListener('resize', handleFireworksResize, { passive: true });

    ScrollTrigger.create({
      trigger: thankYouEl,
      start: () => 'top ' + getBab5Row1EnterTopPx() + 'px',
      end: () =>
        'bottom ' +
        Math.round(
          window.innerHeight -
            (tyFooterEl?.offsetHeight || Math.round(340 * getUiScale())) * 0.92
        ) +
        'px',
      invalidateOnRefresh: true,
      onEnter: (self) => {
        syncFireworksEnvelope(self);
      },
      onEnterBack: (self) => {
        if (reduceFireworksMotion.matches) return;
        syncThankYouSafeRect(true);
        fireworks.start({ burstNow: false });
        syncFireworksEnvelope(self);
      },
      onUpdate: (self) => {
        if (!self.isActive) return;
        syncFireworksEnvelope(self);
      },
      onLeave: () => {
        fireworks.stop();
      },
      onLeaveBack: () => {
        fireworks.stop();
      },
      onRefresh: (self) => {
        cachedThankYouHeight = thankYouEl.offsetHeight;
        fireworks.resize();
        if (self.isActive && !reduceFireworksMotion.matches) {
          syncFireworksEnvelope(self);
        } else {
          fireworks.stop();
        }
      }
    });

    hoverCleanups.push(() => {
      if (fireworksResizeTimer !== null) {
        window.clearTimeout(fireworksResizeTimer);
        fireworksResizeTimer = null;
      }
      window.removeEventListener('resize', handleFireworksResize);
      if (import.meta.env.DEV) {
        delete winWithDebug.__elcioneFireworksDebug;
      }
      fireworks.destroy();
    });
  }
}

})
  let isUnmounted = false
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (!isUnmounted) ScrollTrigger.refresh()
    })
  }
  hoverCleanups.push(() => {
    isUnmounted = true
    mediaGuardObserver.disconnect()
    document.removeEventListener('contextmenu', onGuardContextMenu, true)
    document.removeEventListener('dragstart', onGuardDragStart, true)
    document.removeEventListener('selectstart', onGuardSelectStart, true)
    window.removeEventListener('resize', handleWindowResize)
    if (resizeRafId !== null) {
      window.cancelAnimationFrame(resizeRafId)
      resizeRafId = null
    }
    removeRefreshInitListener?.()
  })
})
// ============================================================================
// SECTION: LIFECYCLE ONUNMOUNTED (PEMBERSIHAN EVENT, TIMER, & AUDIO)
// ============================================================================
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  videoIdleTimers.forEach((timer) => window.clearTimeout(timer))
  videoIdleTimers.clear()
  hoverCleanups.splice(0).forEach((fn) => fn())
  stopAudioEngine()
  cancelAutoClose()
  if (audioEl) {
    gsap.killTweensOf(audioEl)
    audioEl.src = ''
    audioEl = null
  }
  if (ambienceEl) {
    gsap.killTweensOf(ambienceEl)
    ambienceEl.pause()
    ambienceEl.src = ''
    ambienceEl = null
  }
  ctx?.revert()
})
</script>



<!-- ======================================================================== -->
<!-- SECTION TEMPLATE: STRUKTUR HALAMAN ELCIONE (NAVBAR + 7 SECTION + FOOTER) -->
<!-- ======================================================================== -->
<template>

<!-- Header Navbar & Floating Dynamic Island + Pop-over Musik -->
<header id="island" :class="{ 'is-island': isIsland, 'is-hidden': isHidden }">
  <button type="button" class="nav-brand" @click="scrollToTop">ELCIONE</button>
  <div class="nav-right">
    <nav class="nav-links" aria-label="Primary">
      <button type="button" @click="scrollToPictures">Pictures</button>
      <button type="button" @click="scrollToStories">Stories</button>
      <button type="button" @click="scrollToMember">Our Member</button>
    </nav>
    <div
      class="music-anchor"
      :class="{ 'is-visible': isIsland }"
      @mouseenter="cancelAutoClose"
      @mouseleave="scheduleAutoClose"
    >
      <button
        type="button"
        class="island-play-btn"
        :class="{ 'is-playing': isPlaying && currentTrack }"
        :aria-label="isMusicOpen ? 'Tutup pemutar musik' : 'Buka pemutar musik'"
        :aria-expanded="isMusicOpen"
        :tabindex="isIsland ? 0 : -1"
        @click="toggleMusicPopover"
      >
        <span v-if="currentTrack && isPlaying" class="nav-disc-wrap" aria-hidden="true">
          <img v-if="currentTrack.cover" :src="currentTrack.cover" alt="" class="nav-disc-img" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true" />
          <span v-else class="nav-disc-fallback">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M6.5 11.75V4.2L13 3V10.55" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="4.75" cy="11.75" r="1.75" stroke="currentColor" stroke-width="1.5"/>
              <circle cx="11.25" cy="10.55" r="1.75" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </span>
        </span>
        <svg v-else width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4.5 3.2L13 8L4.5 12.8V3.2Z" fill="currentColor"/>
        </svg>
      </button>

      <div
        class="music-popover"
        :class="{ 'is-open': isMusicOpen && isIsland }"
        role="dialog"
        aria-label="Pilihan lagu"
      >
        <div class="music-search-wrap">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="4.8" stroke="currentColor" stroke-width="1.6"/>
            <path d="M10.8 10.8L14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
          <input
            v-model="searchQuery"
            type="search"
            class="music-search"
            placeholder="Cari lagu..."
            aria-label="Cari lagu"
          />
        </div>

        <div class="music-toolbar">
          <span class="music-total">Total Music: {{ filteredTracks.length }}</span>
          <div class="shuffle-wrap">
            <span class="shuffle-tip" role="tooltip">
              {{ isShuffle ? 'Klik for sequential' : 'Klik for shuffle' }}
            </span>
            <button
              type="button"
              class="shuffle-btn"
              :class="{ 'is-active': isShuffle }"
              :aria-label="isShuffle ? 'Matikan acak lagu' : 'Acak lagu'"
              :aria-pressed="isShuffle"
              @click="isShuffle = !isShuffle"
            >
              <svg v-if="isShuffle" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M11.5 2.5L14 4.75L11.5 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2 4.75H5.2C6.4 4.75 7.2 5.4 8 6.5L9.2 8.2C10 9.3 10.8 11.25 12.2 11.25H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M11.5 9L14 11.25L11.5 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2 11.25H5.2C6.2 11.25 7 10.7 7.7 9.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M8.8 6.2C9.5 5.3 10.4 4.75 11.8 4.75H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
              </svg>
              <svg v-else width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2.5 5H13.5M13.5 5L11 2.8M13.5 5L11 7.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2.5 11H13.5M13.5 11L11 8.8M13.5 11L11 13.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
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
              <img v-if="track.cover" :src="track.cover" :alt="track.title" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true" />
              <svg v-else class="track-cover-fallback" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6.5 11.75V4.2L13 3V10.55" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="4.75" cy="11.75" r="1.75" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="11.25" cy="10.55" r="1.75" stroke="currentColor" stroke-width="1.5"/>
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
                  @click="skipTrack(-1)"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M3.5 3.5V12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M12.5 3.8L5.8 8L12.5 12.2V3.8Z" fill="currentColor"/>
                  </svg>
                </button>
                <button
                  type="button"
                  class="mini-ctrl-btn is-primary"
                  :aria-label="isPlaying ? 'Jeda lagu' : 'Putar lagu'"
                  @click="toggleTrackPlay(track)"
                >
                  <svg v-if="isPlaying" width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <rect x="4" y="3.2" width="2.8" height="9.6" rx="1" fill="currentColor"/>
                    <rect x="9.2" y="3.2" width="2.8" height="9.6" rx="1" fill="currentColor"/>
                  </svg>
                  <svg v-else width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M4.5 3.2L13 8L4.5 12.8V3.2Z" fill="currentColor"/>
                  </svg>
                </button>
                <button
                  type="button"
                  class="mini-ctrl-btn"
                  aria-label="Lagu berikutnya"
                  @click="skipTrack(1)"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M12.5 3.5V12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M3.5 3.8L10.2 8L3.5 12.2V3.8Z" fill="currentColor"/>
                  </svg>
                </button>
              </template>
              <button
                v-else
                type="button"
                class="mini-ctrl-btn is-primary"
                :aria-label="'Putar ' + track.title"
                @click="toggleTrackPlay(track)"
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M4.5 3.2L13 8L4.5 12.8V3.2Z" fill="currentColor"/>
                </svg>
              </button>
            </div>
          </li>
        </ul>

        <div v-else class="music-empty">Lagu tidak ditemukan</div>
      </div>
    </div>
  </div>
</header>



<!-- Pembungkus ScrollSmoother Seluruh Konten Halaman -->
<div id="smooth-wrapper">
  <canvas
    ref="thankYouFireworksEl"
    class="thankyou-fireworks"
    aria-hidden="true"
  ></canvas>
  <div id="smooth-content">


<!-- SECTION 1: Hero ELCIONE & 4 Foto Grid Penuh Layar -->
<section class="hero is-in-view" id="hero">
<div class="grid"><img :src="`${baseUrl}photos/01-hero/hero-01.jpg`" alt="" fetchpriority="high" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"><img :src="`${baseUrl}photos/01-hero/hero-02.jpg`" alt="" fetchpriority="high" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"><img :src="`${baseUrl}photos/01-hero/hero-03.jpg`" alt="" fetchpriority="high" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"><img :src="`${baseUrl}photos/01-hero/hero-04.jpg`" alt="" fetchpriority="high" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div>
<div class="shade"></div>
<div class="mid"><div class="hero-copy"><h1>ELCIONE</h1><svg class="hero-wave" width="136" height="14" viewBox="0 0 136 14" fill="none" aria-hidden="true"><path d="M4,7 Q20,2.5 36,7 T68,7 T100,7 T132,7" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg><div class="sub">OURS MEMORY</div></div></div>
<div class="scroll"><span class="scroll-bob">Scroll<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11.293 17.707L7.293 13.707C6.902 13.317 6.902 12.683 7.293 12.293C7.683 11.902 8.317 11.902 8.707 12.293L11 14.586V7C11 6.448 11.448 6 12 6C12.552 6 13 6.448 13 7V14.586L15.293 12.293C15.683 11.902 16.317 11.902 16.707 12.293C17.098 12.683 17.098 13.317 16.707 13.707L12.707 17.707C12.317 18.098 11.683 18.098 11.293 17.707Z" fill="currentColor"/></svg></span></div>
</section>



<!-- SECTION 2: Halaman Intro ("Hey everyone.") + Deskripsi + 4 Foto Tumpuk -->
<section class="intro" id="intro" aria-label="Pengenalan ELCIONE">
  <div class="intro-viewport">
    <div class="intro-inner">
      <div class="intro-hi-exit">
        <h2 class="intro-hi" :aria-label="introHiText">
          <span v-for="word in introHiWords" :key="word.key" class="intro-word" aria-hidden="true"><span v-for="(ch, ci) in word.chars" :key="ci" class="intro-hi-ch">{{ ch }}</span></span>
        </h2>
      </div>
      <div class="intro-desc-exit">
        <p class="intro-desc" :aria-label="introDescText">
          <span v-for="word in introDescWords" :key="word.key" class="intro-word" aria-hidden="true"><span v-for="(ch, ci) in word.chars" :key="ci" class="intro-desc-ch">{{ ch }}</span></span>
        </p>
      </div>
      <div
        v-for="p in introStackPhotos"
        :key="p.id"
        :id="p.id"
        class="intro-stack-item"
        data-media-guard="intro-photo"
      >
        <div class="intro-stack-roll">
          <img :src="p.src" alt="Kenangan hangat ELCIONE" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true" />
        </div>
      </div>
    </div>
  </div>
</section>



<!-- SECTION 3: Bab 2 — SEE ALL & Kolase 7 Foto + Suara Ambience -->
<section class="bab2" id="bab2">
<div class="bab2-viewport">
<div class="bab2-inner">
<div class="ph" id="p1"><div class="ph-roll"><img :src="`${baseUrl}photos/03-see-all/see-all-01.jpg`" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div></div>
<div class="ph" id="p2"><div class="ph-roll"><img :src="`${baseUrl}photos/03-see-all/see-all-02.jpg`" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div></div>
<div class="ph" id="p3"><div class="ph-roll"><img :src="`${baseUrl}photos/03-see-all/see-all-03.jpg`" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div></div>
<div class="ph" id="p4"><div class="ph-roll"><img :src="`${baseUrl}photos/03-see-all/see-all-04.jpg`" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div></div>
<div class="ph" id="p5"><div class="ph-roll"><img :src="`${baseUrl}photos/03-see-all/see-all-05.jpg`" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div></div>
<div class="ph" id="p6"><div class="ph-roll"><img :src="`${baseUrl}photos/03-see-all/see-all-06.jpg`" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div></div>
<div class="ph" id="p8"><div class="ph-roll"><img :src="`${baseUrl}photos/03-see-all/see-all-07.jpg`" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"></div></div>
<div class="title2-wrap"><h2 id="title2">SEE ALL</h2></div>
<button
  type="button"
  class="speaker-icon"
  :class="{ 'is-active': isAmbiencePlaying }"
  :aria-label="isAmbiencePlaying ? 'Jeda suara ambience' : 'Putar suara ambience'"
  :aria-pressed="isAmbiencePlaying"
  @click="toggleAmbience"
>
  <span class="speaker-roll">
    <svg v-if="isAmbiencePlaying" width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="19" y="15" width="9" height="34" rx="4.5" fill="#2b2620"/>
      <rect x="36" y="15" width="9" height="34" rx="4.5" fill="#2b2620"/>
    </svg>
    <svg v-else class="speaker-idle-svg" width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 25.5C12 23.567 13.567 22 15.5 22H21.5L32.8 13.5C34.45 12.26 36.8 13.44 36.8 15.5V48.5C36.8 50.56 34.45 51.74 32.8 50.5L21.5 42H15.5C13.567 42 12 40.433 12 38.5V25.5Z" fill="#2b2620"/>
      <path class="wave-1" d="M43.5 24C46 26.8 47.2 29.5 47.2 32C47.2 34.5 46 37.2 43.5 40" stroke="#2b2620" stroke-width="4" stroke-linecap="round"/>
      <path class="wave-2" d="M49.5 18C53.5 22.5 55 27.2 55 32C55 36.8 53.5 41.5 49.5 46" stroke="#2b2620" stroke-width="4" stroke-linecap="round"/>
    </svg>
  </span>
</button>
<div class="stamp" aria-label="ordinary days, laughter we keep">
  <div class="stamp-roll">
    <span v-for="(line, li) in stampLines" :key="li" class="stamp-line">
      <span v-for="(ch, ci) in line" :key="ci" class="ch">{{ ch === ' ' ? '\u00A0' : ch }}</span>
    </span>
  </div>
</div>
</div>
</div>
</section>



<!-- SECTION 4: Bab 3 — Galeri Horizontal Foto 3D Flip Kertas Foto -->
<section class="bab3" id="bab3"><div id="track">
<div v-for="item in bab3CardsData" :key="item.id" :class="['card', item.cls]" :style="{ aspectRatio: item.ratio }">
  <div class="card-exit"><div class="card-enter"><div class="card-3d"><div class="card-flip">
    <div class="card-face card-front"><img :src="item.src" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-nosnippet data-media-noindex="true"><div class="card-shade"></div></div>
    <div class="card-face card-back">
      <div class="card-back-note">
        <span class="card-back-rule" aria-hidden="true"></span>
        <p class="card-back-text">{{ item.note }}</p>
      </div>
    </div>
  </div></div></div></div>
</div>
</div><div class="stamp" aria-label="into the dark, still laughing"><span v-for="(line, li) in bab3StampLines" :key="'b3-' + li" class="stamp-line"><span v-for="(ch, ci) in line" :key="ci" class="ch">{{ ch === ' ' ? '\u00A0' : ch }}</span></span></div></section>



<!-- SECTION 5: Our Stories — Animasi Pesawat, Jalur SVG, Kincir, & 23 Pigura -->
<section class="stories" id="stories">
  <h2 class="sr-only">Our Stories</h2>
  <div class="stories-stage">
    <div class="stories-decor-clip">
      <div class="stories-decor">
        <StoriesGearTrigger :is-open="isCatSettingsOpen" @open="openCatSettings" />
        <div class="stories-kincir-wrap" aria-hidden="true">
          <div class="stories-kincir-spin">
            <img
              class="stories-kincir"
              src="/kincir-merah.svg"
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
        <div class="stories-kincir-blue-wrap" aria-hidden="true">
          <div class="stories-kincir-blue-spin">
            <img
              class="stories-kincir-blue"
              src="/kincir-biru.svg"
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
    <svg class="stories-svg" viewBox="0 0 1200 3845" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      <defs>
        <!-- Mask DrawSVG untuk jejak putus-putus di belakang bagian solid pesawat (mulai tepat di ujung trackHeadCurve 759,372) -->
        <mask id="trailDashMask" maskUnits="userSpaceOnUse" x="240" y="340" width="700" height="3270" style="mask-type: alpha">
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
        <mask id="sBridgeConsumeMask" maskUnits="userSpaceOnUse" x="570" y="170" width="420" height="290" style="mask-type: alpha">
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

      <!-- Jejak ekor putus-putus yang memudar hilang mengikuti arah gerak pesawat -->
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

      <!-- Track tipis solid di bagian depan tepat di belakang pesawat -->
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

      <!-- Judul OUR STORIES memakai vektor asli Bagel Fat One; intro menggambar outline+fill, exit memutus outline sisi kiri ke kanan 2 arah lalu S terbuka & merentang ke jalur pesawat -->
      <g id="storiesTitleGroup" stroke="#2b2620" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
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

      <!-- 7 Checkpoint independen: masing-masing berisi 3 pigura 3D kombinasi warna, ukuran & slot foto terpisah -->
      <g
        v-for="cl in storyClusterList"
        :key="'cl-' + cl.clusterId"
        :id="'story-cluster-' + cl.clusterId"
        class="story-frame-wrap"
        :transform="`translate(${cl.cx}, ${cl.cy})`"
      >
        <g class="story-cluster-exit">
        <g v-for="p in cl.piguras" :key="p.id" class="c-pigura-exit" :data-pigura-exit="p.id">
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

      <!-- Pesawat kertas yang menyusuri track & berubah morph jadi frame kosong -->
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
          <span
            v-for="(line, li) in cap.lines"
            :key="li"
            class="story-caption-line"
          >{{ line }}<template v-if="li === 0">{{ ' ' }}</template></span>
        </p>
        </div>
      </li>
    </ol>
    </div>

    <!-- Lapisan gelap mati lampu & cahaya senter kursor (di atas pigura & kincir, di bawah lampu bersinar) -->
    <div class="stories-blackout" :class="{ 'is-active': isStoryLampOn }" aria-hidden="true"></div>

    <!-- Panggung khusus lampu Cluster 7 di atas lapisan gelap agar lampu & gradasi cahayanya selalu bersinar -->
    <div class="stories-lamp-stage">
    <div class="stories-lamp-layer">
      <div class="story-lamp-slot">
        <div class="story-lamp-exit">
          <button
            type="button"
            class="story-lamp-btn"
            :class="{ 'is-on': isStoryLampOn }"
            :aria-pressed="isStoryLampOn"
            :aria-label="isStoryLampOn ? 'Matikan lampu tidur dan nyalakan ruangan' : 'Tarik tali untuk mati lampu dan menyalakan lampu tidur'"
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
                <!-- Gradasi sebaran cahaya ruang yang luas & meluruh mulus ke gelap tanpa tepi potongan -->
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
                <!-- Gradasi kain kap lampu trapesium bersinar dari bohlam tengah bawah -->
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
                <!-- Gradasi badan lampu gemuk masuk ke bayangan hitam (chiaroscuro atas terang -> bawah gelap) -->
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

              <!-- Pendaran cahaya hangat hanya muncul saat lampu dinyalakan -->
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

              <!-- Badan lampu gemuk membulat (terang ke hitam saat menyala), leher gagang atas, & alas dudukan -->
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

              <!-- Kap lampu trapesium ember terbalik & detail atas/bohlam -->
              <g class="story-lamp-shade-group">
                <path class="story-lamp-shade-fill" d="M 66 26 Q 90 22 114 26 L 147 92 Q 90 101 33 92 Z" />
                <path d="M 90 17 L 90 23" />
                <circle cx="90" cy="15.5" r="2.2" />
                <path d="M 66 26 Q 90 22 114 26 L 147 92 Q 90 101 33 92 Z" />
                <path d="M 66 26 Q 90 30 114 26" stroke-width="1.5" opacity="0.72" />
                <path class="story-lamp-bulb" d="M 82 97 C 82 104 98 104 98 97" />
              </g>

              <!-- Sinar cahaya tipis keluar dari tepi kap lampu saat menyala -->
              <g class="story-lamp-rays">
                <path d="M 48 104 L 41 113" />
                <path d="M 132 104 L 139 113" />
                <path d="M 27 83 L 18 87" />
                <path d="M 153 83 L 162 87" />
                <path d="M 90 113 L 90 123" stroke-width="1.6" opacity="0.72" />
              </g>

              <!-- Tali kabel tarik sakelar & bandul di kanan kap lampu -->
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
  <svg class="bab4-title-svg" viewBox="0 0 1200 320" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g id="bab4TitleGroup" stroke="#2b2620" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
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
    <article
      v-for="vid in bab4Videos"
      :key="vid.id"
      class="vcard"
    >
      <div
        :ref="(el) => setPlayerEl(vid.id, el)"
        class="vcard-player"
        :class="{
          'is-playing': videoStates[vid.id]?.isPlaying,
          'is-controls-visible': videoStates[vid.id]?.controlsVisible,
          'is-fullscreen': fullscreenVideoId === vid.id
        }"
        @pointerenter="revealVideoControls(vid.id)"
        @pointermove="revealVideoControls(vid.id)"
        @pointerleave="hideVideoControlsOnLeave(vid.id)"
        @click="toggleVideoPlay(vid.id)"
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
          :src="videoStates[vid.id]?.hasActivated ? vid.src : undefined"
          @play="onVideoPlayState(vid.id, true)"
          @pause="onVideoPlayState(vid.id, false)"
          @ended="onVideoPlayState(vid.id, false)"
          @loadedmetadata="onVideoLoadedMeta(vid.id, $event)"
          @timeupdate="onVideoTimeUpdate(vid.id, $event)"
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
          <svg v-if="videoStates[vid.id]?.isPlaying" width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
            <rect x="6.6" y="5.2" width="4.8" height="15.6" rx="2.4" fill="currentColor"/>
            <rect x="14.6" y="5.2" width="4.8" height="15.6" rx="2.4" fill="currentColor"/>
          </svg>
          <svg v-else width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
            <path d="M8.8 7.1C8.8 5.5 10.6 4.5 12 5.3L20.1 10.2C21.5 11 21.5 13 20.1 13.8L12 18.7C10.6 19.5 8.8 18.5 8.8 16.9V7.1Z" fill="currentColor"/>
            <path d="M12.2 7.5C13.6 8.3 15.1 9.2 16.4 10" stroke="var(--surface-dark)" stroke-width="1.4" stroke-linecap="round" stroke-opacity="0.3"/>
          </svg>
        </button>

        <div
          class="vcard-controls"
          :class="{ 'is-visible': (videoStates[vid.id]?.isPlaying || fullscreenVideoId === vid.id) && videoStates[vid.id]?.controlsVisible }"
          @click.stop
        >
          <span class="vcard-time">{{ formatVideoTime(videoStates[vid.id]?.currentTime ?? 0) }}</span>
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
          >
            <div class="vcard-scrub-rail">
              <div class="vcard-scrub-fill" :style="{ width: getVideoProgressPct(vid.id) + '%' }"></div>
              <div class="vcard-scrub-thumb" :style="{ left: getVideoProgressPct(vid.id) + '%' }"></div>
            </div>
          </div>
          <span class="vcard-time">{{ formatVideoTime(videoStates[vid.id]?.duration ?? 0) }}</span>
          <button
            type="button"
            class="vcard-fs-btn"
            :aria-label="fullscreenVideoId === vid.id ? 'Keluar layar penuh' : 'Perbesar video'"
            @click.stop="toggleVideoFullscreen(vid.id)"
          >
            <svg v-if="fullscreenVideoId === vid.id" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M9.5 4.5V7.5C9.5 8.6 8.6 9.5 7.5 9.5H4.5M14.5 4.5V7.5C14.5 8.6 15.4 9.5 16.5 9.5H19.5M9.5 19.5V16.5C9.5 15.4 8.6 14.5 7.5 14.5H4.5M14.5 19.5V16.5C14.5 15.4 15.4 14.5 16.5 14.5H19.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4.5 9.5V6.5C4.5 5.4 5.4 4.5 6.5 4.5H9.5M19.5 9.5V6.5C19.5 5.4 18.6 4.5 17.5 4.5H14.5M4.5 14.5V17.5C4.5 18.6 5.4 19.5 6.5 19.5H9.5M19.5 14.5V17.5C19.5 18.6 18.6 19.5 17.5 19.5H14.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="vcard-dim" aria-hidden="true"></div>
    </article>
  </div>
</section>



<!-- SECTION 7: Bab 5 — Our Member & Daftar 13 Nama Anggota -->
<section class="bab5" id="bab5">
  <h2 class="sr-only">Our Member</h2>
  <div class="bab5-stage">
    <div class="bab5-viewport">
      <svg class="bab5-line-svg" viewBox="0 0 1000 520" aria-hidden="true">
        <defs>
          <mask id="bab5GreenMask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="1000" height="520">
            <rect x="0" y="0" width="1000" height="520" fill="white"/>
            <rect id="bab5MaskTopGap" x="488" y="233" width="24" height="0" fill="black"/>
            <rect id="bab5MaskMidGap" x="488" y="275" width="24" height="0" fill="black"/>
            <rect id="bab5MaskBotGap" x="488" y="308" width="24" height="0" fill="black"/>
          </mask>
        </defs>
        <path id="drawPath" :d="memberDrawPathExtendedD" fill="none" stroke="#35d461" stroke-width="5" stroke-linecap="round" mask="url(#bab5GreenMask)"/>
        <circle id="bab5BranchDot" cx="500" cy="275" r="0" fill="currentColor"/>
      </svg>

      <svg class="bab5-title-svg" viewBox="0 0 1520 731" aria-hidden="true">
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
        <g
          v-for="ltr in memberTitleLetters"
          :key="ltr.id"
          class="bab5-letter-group"
        >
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
          <div class="member-exit-box is-left is-row1"><p class="member-name is-left is-row1">{{ grp.left[0] }}</p></div>
          <div class="member-exit-box is-left is-row2"><p class="member-name is-left is-row2">{{ grp.left[1] }}</p></div>
          <div class="member-exit-box is-right is-row1"><p class="member-name is-right is-row1">{{ grp.right[0] }}</p></div>
          <div class="member-exit-box is-right is-row2"><p class="member-name is-right is-row2">{{ grp.right[1] }}</p></div>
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
      <span class="footer-left">© 2026 ELCIONE</span>
      <span class="footer-center">thank you for scrolling</span>
      <button type="button" class="footer-right" @click="scrollToTop">back to top</button>
    </div>
  </div>
</footer>
</div></div>

<!-- Jembatan gelap fullscreen anti-garis-potong saat user scroll keluar dari mode lampu mati -->
<div class="stories-blackout-bridge" aria-hidden="true"></div>

<!-- Jendela pengaturan kursor kucing khusus desktop (dipicu tombol gerigi Our Stories) -->
<CatCursorSettingsModal :open="isCatSettingsOpen" @close="closeCatSettings" />

</template>



<!-- ======================================================================== -->
<!-- SECTION CSS: STYLING GLOBAL, NAVBAR, SKALA STAGE 1520x731, & TIAP SECTION -->
<!-- ======================================================================== -->
<style>
@font-face { font-family:'Bagel Fat One'; src:url('/BagelFatOne-Regular.ttf') format('truetype'); font-weight:400; font-display:swap; }
@font-face {
  font-family:'Kalam';
  font-style:normal;
  font-weight:400;
  font-display:swap;
  src:url('/fonts/kalam-400-latin-ext.woff2') format('woff2');
  unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF;
}
@font-face {
  font-family:'Kalam';
  font-style:normal;
  font-weight:400;
  font-display:swap;
  src:url('/fonts/kalam-400-latin.woff2') format('woff2');
  unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}

/* ============================================================================
   SECTION CSS: VARIABEL VIEWPORT AMAN (1520x731), RESET, & PELINDUNG MEDIA
   ============================================================================ */
/* Keamanan viewport desktop (patokan 1520x731 CSS px = 1900x914 fisik @ 125% DPI, wajib untuk semua section saat ini & pengembangan selanjutnya) */
:root{
  --ref-w:1520;
  --ref-h:731;
  --vw:100vw;
  --vh:100vh;
  --u:min(calc(var(--vw) / 1520), calc(var(--vh) / 731));
  --stage-w:calc(1520 * var(--u));
  --stage-h:calc(731 * var(--u));
  --lamp-fx:85vw;
  --lamp-fy:72vh;
  --lamp-fr:max(220px,calc(295 * var(--u)));
}

*{margin:0;box-sizing:border-box}
*,*::before,*::after{-webkit-user-select:none;user-select:none}
html,body{-webkit-touch-callout:none}
input,textarea,select,[contenteditable="true"],[contenteditable=""],[data-allow-select]{-webkit-user-select:text;user-select:text}
img,video,picture,canvas,svg,image,.ph,.card,.vcard,.track-cover,.nav-disc-wrap,.stories-kincir,.stories-kincir-blue,.c-pigura-group,[data-media-guard]{-webkit-user-drag:none;-webkit-touch-callout:none}
body{background:#f7f2e9;color:#2b2620;font-family:'Space Mono',monospace;overflow-x:hidden}



/* ============================================================================
   SECTION CSS: NAVBAR ISLAND & JENDELA PEMUTAR MUSIK
   ============================================================================ */
/* Bar navigasi utama & status mengecil menjadi floating pill island */
#island{position:fixed;top:0;left:calc(var(--vw) / 2);transform:translate3d(-50%,0,0);width:var(--vw);z-index:90;display:flex;justify-content:space-between;align-items:center;padding:max(18px,calc(28 * var(--u))) max(26px,calc(44 * var(--u)));border-radius:0;background:transparent;border:1px solid transparent;box-shadow:none;color:#fff;font-size:max(13px,calc(17 * var(--u)));white-space:nowrap;transition:top .55s cubic-bezier(.22,1,.36,1),width .55s cubic-bezier(.22,1,.36,1),padding .55s cubic-bezier(.22,1,.36,1),border-radius .55s cubic-bezier(.22,1,.36,1),background .55s cubic-bezier(.22,1,.36,1),-webkit-backdrop-filter .55s cubic-bezier(.22,1,.36,1),backdrop-filter .55s cubic-bezier(.22,1,.36,1),border-color .55s cubic-bezier(.22,1,.36,1),box-shadow .55s cubic-bezier(.22,1,.36,1),color .45s ease,transform .45s cubic-bezier(.22,1,.36,1),opacity .4s ease}
#island.is-island{top:max(14px,calc(22 * var(--u)));width:min(max(620px,calc(820 * var(--u))),calc(0.92 * var(--vw)));padding:max(9px,calc(12 * var(--u))) max(18px,calc(26 * var(--u))) max(9px,calc(12 * var(--u))) max(24px,calc(34 * var(--u)));border-radius:999px;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(20px) saturate(1.6);backdrop-filter:blur(20px) saturate(1.6);border-color:rgba(255,255,255,.85);box-shadow:0 calc(14 * var(--u)) calc(36 * var(--u)) rgba(43,38,32,.14);color:#2b2620}
#island.is-hidden{transform:translate3d(-50%,-140%,0);opacity:0;pointer-events:none}
#island button{font-family:inherit;color:inherit;background:none;border:none;padding:0;cursor:pointer}
#island button:focus-visible,#island input:focus-visible{outline:none}
#island .nav-links button:focus-visible{text-decoration:underline;text-underline-offset:calc(6 * var(--u))}
#island .nav-brand{font-family:'Bagel Fat One';font-size:max(22px,calc(30 * var(--u)));font-weight:400;line-height:1;transition:font-size .55s cubic-bezier(.22,1,.36,1)}
#island.is-island .nav-brand{font-size:max(20px,calc(26 * var(--u)))}
#island .nav-right{display:flex;align-items:center;justify-content:flex-end}
#island .nav-links{display:flex;gap:max(20px,calc(36 * var(--u)));align-items:center;transition:gap .55s cubic-bezier(.22,1,.36,1)}
#island.is-island .nav-links{gap:max(18px,calc(28 * var(--u)))}
#island .nav-links button{font-size:max(13px,calc(17 * var(--u)));transition:opacity .2s ease}
#island .nav-links button:hover{opacity:.68}


/* Tombol musik piringan berputar & anchor pop-over di island */
.music-anchor{position:relative;display:flex;align-items:center;max-width:0;opacity:0;margin-left:0;transform:scale(.6);pointer-events:none;transition:max-width .5s cubic-bezier(.22,1,.36,1),opacity .4s ease,margin-left .5s cubic-bezier(.22,1,.36,1),transform .5s cubic-bezier(.22,1,.36,1)}
.music-anchor.is-visible{max-width:max(42px,calc(48 * var(--u)));opacity:1;margin-left:max(12px,calc(18 * var(--u)));transform:scale(1);pointer-events:auto}
#island .island-play-btn{width:max(30px,calc(34 * var(--u)));height:max(30px,calc(34 * var(--u)));border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#2b2620;color:#fdfaf3;box-shadow:0 calc(4 * var(--u)) calc(12 * var(--u)) rgba(43,38,32,.18);transition:transform .25s cubic-bezier(.22,1,.36,1),background .25s ease}
#island .island-play-btn svg{width:max(12px,calc(14 * var(--u)));height:max(12px,calc(14 * var(--u)))}
#island .island-play-btn:hover{transform:scale(1.08)}
#island .island-play-btn.is-playing{background:transparent;padding:0;overflow:hidden}
.nav-disc-wrap{position:relative;width:max(30px,calc(34 * var(--u)));height:max(30px,calc(34 * var(--u)));border-radius:50%;display:block;animation:vinylSpin 6s linear infinite}
.nav-disc-img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}
.nav-disc-fallback{width:100%;height:100%;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#2b2620;color:#fdfaf3}


/* Jendela daftar musik, pencarian lagu, shuffle, & kontrol track */
.music-popover{position:absolute;top:calc(100% + max(10px,calc(14 * var(--u))));right:0;width:min(max(310px,calc(380 * var(--u))),calc(0.9 * var(--vw)));padding:max(11px,calc(14 * var(--u)));border-radius:max(16px,calc(20 * var(--u)));background:rgba(255,255,255,.97);color:#2b2620;border:1px solid rgba(43,38,32,.08);box-shadow:0 calc(20 * var(--u)) calc(44 * var(--u)) rgba(43,38,32,.18);transform-origin:top right;opacity:0;transform:translate3d(0,calc(-10 * var(--u)),0) scale(.62);pointer-events:none;transition:opacity .28s cubic-bezier(.22,1,.36,1),transform .34s cubic-bezier(.22,1,.36,1)}
.music-popover.is-open{opacity:1;transform:translate3d(0,0,0) scale(1);pointer-events:auto;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
.music-search-wrap{display:flex;align-items:center;gap:max(6px,calc(8 * var(--u)));padding:max(7px,calc(8 * var(--u))) max(10px,calc(12 * var(--u)));border-radius:max(8px,calc(10 * var(--u)));background:#f4f4f5;border:1px solid rgba(43,38,32,.08);margin-bottom:max(6px,calc(8 * var(--u)));color:#5f5549;transition:border-color .2s ease,box-shadow .2s ease}
.music-search-wrap svg{width:max(13px,calc(14 * var(--u)));height:max(13px,calc(14 * var(--u)));flex-shrink:0}
.music-search-wrap:focus-within{border-color:rgba(43,38,32,.42);box-shadow:0 0 0 2px rgba(43,38,32,.1)}
.music-search{width:100%;border:none;background:transparent;font-family:inherit;font-size:max(11px,calc(12 * var(--u)));color:#2b2620}
#island .music-search:focus,#island .music-search:focus-visible{outline:none}
.music-search::placeholder{color:#7a6f61}
.music-toolbar{display:flex;align-items:center;justify-content:space-between;padding:0 max(4px,calc(4 * var(--u))) max(6px,calc(8 * var(--u)));font-size:max(10px,calc(11 * var(--u)));color:#6b6052}
.music-total{letter-spacing:.03em}
.shuffle-wrap{position:relative;display:inline-flex;align-items:center}
.shuffle-tip{position:absolute;right:calc(100% + max(6px,calc(8 * var(--u))));top:50%;transform:translate3d(calc(8 * var(--u)),-50%,0) scale(.86);transform-origin:right center;padding:max(4px,calc(4 * var(--u))) max(8px,calc(9 * var(--u)));border-radius:max(6px,calc(8 * var(--u)));background:#2b2620;color:#fff;font-size:max(9.5px,calc(10 * var(--u)));white-space:nowrap;opacity:0;pointer-events:none;box-shadow:0 calc(6 * var(--u)) calc(14 * var(--u)) rgba(43,38,32,.18);transition:opacity .2s ease,transform .24s cubic-bezier(.22,1,.36,1)}
.shuffle-wrap:hover .shuffle-tip,.shuffle-wrap:has(.shuffle-btn:focus-visible) .shuffle-tip{opacity:1;transform:translate3d(0,-50%,0) scale(1)}
#island .shuffle-btn{width:max(24px,calc(26 * var(--u)));height:max(24px,calc(26 * var(--u)));border-radius:max(7px,calc(8 * var(--u)));display:inline-flex;align-items:center;justify-content:center;color:#6b6052;background:transparent;transition:background .2s ease,color .2s ease,transform .15s ease}
#island .shuffle-btn svg{width:max(12px,calc(13 * var(--u)));height:max(12px,calc(13 * var(--u)))}
#island .shuffle-btn:hover{background:rgba(43,38,32,.08);color:#2b2620}
#island .shuffle-btn.is-active{background:#2b2620;color:#fff}
.music-list{list-style:none;padding:max(4px,calc(4 * var(--u))) max(6px,calc(6 * var(--u))) max(6px,calc(6 * var(--u))) 2px;margin:0;display:flex;flex-direction:column;gap:max(6px,calc(8 * var(--u)));max-height:max(128px,calc(136 * var(--u)));overflow-y:scroll}
.music-list::-webkit-scrollbar{width:5px}
.music-list::-webkit-scrollbar-track{background:rgba(43,38,32,.05);border-radius:999px}
.music-list::-webkit-scrollbar-thumb{background:rgba(43,38,32,.32);border-radius:999px}
.music-list::-webkit-scrollbar-button:single-button{display:block;height:10px;width:7px;background-color:transparent;background-repeat:no-repeat;background-position:center;background-size:6px 6px}
.music-list::-webkit-scrollbar-button:single-button:vertical:decrement{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M4 1.5L7.2 6H.8L4 1.5z' fill='%236b6052'/%3E%3C/svg%3E")}
.music-list::-webkit-scrollbar-button:single-button:vertical:increment{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M4 6.5L.8 2h6.4L4 6.5z' fill='%236b6052'/%3E%3C/svg%3E")}
.music-item{display:flex;align-items:center;gap:max(8px,calc(10 * var(--u)));padding:max(7px,calc(8 * var(--u))) max(8px,calc(10 * var(--u)));border-radius:max(11px,calc(14 * var(--u)));background:#fff;border:1px solid rgba(43,38,32,.08);box-shadow:0 calc(4 * var(--u)) calc(10 * var(--u)) rgba(43,38,32,.08),0 2px 0 rgba(43,38,32,.06),inset 0 1px 0 rgba(255,255,255,.95);transition:transform .2s ease,box-shadow .2s ease}
.music-item:hover,.music-item.is-active{background:#fff;transform:translateY(-1px);box-shadow:0 calc(7 * var(--u)) calc(16 * var(--u)) rgba(43,38,32,.12),0 2px 0 rgba(43,38,32,.08),inset 0 1px 0 #fff}
.track-cover{position:relative;width:max(34px,calc(40 * var(--u)));height:max(34px,calc(40 * var(--u)));flex-shrink:0;border-radius:max(5px,calc(6 * var(--u)));overflow:hidden;border:1px solid rgba(43,38,32,.1);display:flex;align-items:center;justify-content:center;background:#f7f2e9;color:#2b2620;transition:border-radius .4s cubic-bezier(.22,1,.36,1)}
.track-cover.is-circle{border-radius:50%}
.track-cover.is-spinning{animation:vinylSpin 7s linear infinite}
.track-cover img{width:100%;height:100%;object-fit:cover;display:block}
.track-cover-fallback{display:block;flex-shrink:0;width:max(14px,calc(16 * var(--u)));height:max(14px,calc(16 * var(--u)))}
.track-meta{flex:1;min-width:0;text-align:left}
.track-title{font-size:max(11px,calc(12 * var(--u)));font-weight:700;color:#2b2620;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.track-artist{font-size:max(9.5px,calc(10 * var(--u)));color:#6b6052;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.track-controls{display:flex;align-items:center;gap:max(3px,calc(4 * var(--u)));flex-shrink:0}
#island .mini-ctrl-btn{width:max(24px,calc(26 * var(--u)));height:max(24px,calc(26 * var(--u)));border-radius:max(7px,calc(8 * var(--u)));display:inline-flex;align-items:center;justify-content:center;color:#2b2620;background:transparent;transition:opacity .2s ease,transform .15s ease}
#island .mini-ctrl-btn svg{width:max(11px,calc(12 * var(--u)));height:max(11px,calc(12 * var(--u)))}
#island .mini-ctrl-btn:hover{opacity:.65;transform:scale(1.08)}
#island .mini-ctrl-btn.is-primary{background:#2b2620;color:#fff;border-radius:50%;opacity:1}
#island .mini-ctrl-btn.is-primary:hover{background:#433c33;opacity:1}
.music-empty{padding:max(14px,calc(18 * var(--u))) max(8px,calc(8 * var(--u)));text-align:center;font-size:max(11px,calc(12 * var(--u)));color:#6b6052}
@keyframes vinylSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.nav-disc-wrap,.track-cover.is-spinning{animation:none}}
section{position:relative;overflow:hidden}



/* ============================================================================
   SECTION CSS: HERO FULLSCREEN (ELCIONE UTAMA & 4 FOTO GRID)
   ============================================================================ */
.hero{height:100vh;height:100dvh;background:#111}
.hero .grid{position:absolute;inset:0;width:100%;height:100%;display:grid;grid-template-columns:58% 42%;grid-template-rows:52% 48%}
.hero .grid img{display:block;width:100%;height:100%;min-width:0;min-height:0;object-fit:cover;object-position:center 26%}
.hero .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.3),rgba(0,0,0,.62) 55%,rgba(0,0,0,.68))}
.hero .mid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;z-index:4}
.hero .hero-copy{display:flex;flex-direction:column;align-items:center}
.hero h1{font-family:'Bagel Fat One';font-size:calc(200 * var(--u));line-height:1}
.hero .hero-wave{width:calc(136 * var(--u));height:calc(14 * var(--u));margin:calc(18 * var(--u)) 0;display:block}
.hero .sub{font-family:'Bagel Fat One';font-size:calc(34 * var(--u));letter-spacing:.14em}
.hero .scroll{position:absolute;bottom:max(22px,calc(34 * var(--u)));left:50%;transform:translateX(-50%);color:#fff;font-size:max(13px,calc(16 * var(--u)));text-align:center;z-index:5}
.hero .scroll-bob{display:inline-block;animation:pulse 1.6s ease-in-out infinite;animation-play-state:paused}
.hero.is-in-view .scroll-bob{animation-play-state:running}
.hero .scroll svg{display:block;width:max(16px,calc(20 * var(--u)));height:max(16px,calc(20 * var(--u)));margin:calc(6 * var(--u)) auto 0}
@keyframes pulse{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(calc(8 * var(--u)));opacity:.55}}



/* ============================================================================
   SECTION CSS: HALAMAN INTRO ("Hey everyone.") & 4 FOTO KANAN
   ============================================================================ */
/* halaman intro tepat di atas SEE ALL, turun serentak ~1.5cm tanpa merubah proporsi & rapat tanpa garis pemisah ke SEE ALL */
.intro{height:100vh;padding-bottom:4px;margin-bottom:-4px;z-index:10;background:#f7f2e9;color:#2b2620}
.intro-viewport{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.intro-inner{position:relative;width:var(--stage-w);height:var(--stage-h);transform:translateY(calc(27 * var(--u)))}
.intro-hi-exit{position:absolute;left:7%;top:29%;width:43%;will-change:transform,opacity}
.intro-hi{font-family:'Bagel Fat One';font-size:calc(74 * var(--u));font-weight:400;line-height:1.06;color:#2b2620;margin:0}
.intro-hi-ch{display:inline-block}
.intro-desc-exit{position:absolute;left:7%;top:49%;width:39%;will-change:transform,opacity}
.intro-desc{font-family:'Space Mono',monospace;font-size:max(13px,calc(15 * var(--u)));line-height:1.74;color:#5f5549}
.intro-word{display:inline-block;white-space:nowrap}
.intro-desc-ch{display:inline-block}
.intro-stack-item{position:absolute;cursor:pointer;will-change:transform,opacity}
.intro-stack-roll{width:100%;height:100%;overflow:hidden;box-shadow:0 calc(16 * var(--u)) calc(40 * var(--u)) rgba(43,38,32,.22);transition:box-shadow .42s cubic-bezier(.22,1,.36,1)}
.intro-stack-item:hover .intro-stack-roll{box-shadow:0 calc(26 * var(--u)) calc(54 * var(--u)) rgba(43,38,32,.36)}
.intro-stack-roll img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .55s cubic-bezier(.22,1,.36,1)}
.intro-stack-item:hover img{transform:scale(1.06)}
#ip1{left:54%;top:24%;width:17%;aspect-ratio:4/3;z-index:1}
#ip2{left:73%;top:26%;width:19%;aspect-ratio:16/10;z-index:2}
#ip3{left:60%;top:45%;width:22%;aspect-ratio:16/10;z-index:4}
#ip4{left:75%;top:57%;width:16%;aspect-ratio:4/3;z-index:3}



/* ============================================================================
   SECTION CSS: BAB 2 ("SEE ALL" & 7 FOTO BERANTAKAN)
   ============================================================================ */
/* bab 2 Pictures, susunan acc rusdi tanpa foto 7 dan 9, terkunci pada rasio stage 1520x731 CSS px */
.bab2{height:calc(100vh + 150 * var(--u));z-index:10;background:#f7f2e9}
.bab2-viewport{position:relative;width:100%;height:100vh;display:flex;align-items:center;justify-content:center}
.bab2-inner{position:relative;width:var(--stage-w);height:var(--stage-h);transform:translateY(calc(-0.04 * var(--stage-h)))}
.speaker-icon{position:absolute;left:4%;bottom:4%;z-index:40;background:none;border:none;padding:0;cursor:pointer;transition:transform .25s cubic-bezier(.22,1,.36,1)}
.speaker-icon svg{display:block;width:max(44px,calc(64 * var(--u)));height:max(44px,calc(64 * var(--u)))}
.speaker-icon:hover{transform:scale(1.12) rotate(-6deg)}
.speaker-icon:focus-visible{outline:2px solid #2b2620;outline-offset:6px;border-radius:12px}
.speaker-idle-svg{animation:speakerNudge 2.6s ease-in-out infinite;animation-play-state:paused}
.speaker-idle-svg .wave-1{animation:wavePulse 1.6s ease-in-out infinite;animation-play-state:paused}
.speaker-idle-svg .wave-2{animation:wavePulse 1.6s ease-in-out .3s infinite;animation-play-state:paused}
.bab2.is-in-view .speaker-idle-svg,.bab2.is-in-view .speaker-idle-svg .wave-1,.bab2.is-in-view .speaker-idle-svg .wave-2{animation-play-state:running}
@keyframes speakerNudge{0%,72%,100%{transform:scale(1) rotate(0deg)}78%{transform:scale(1.08) rotate(-6deg)}84%{transform:scale(1.08) rotate(5deg)}90%{transform:scale(1.03) rotate(-2deg)}}
@keyframes wavePulse{0%,100%{opacity:.45}50%{opacity:1}}
.stamp-line{display:block}
.stamp .ch{display:inline-block}
.speaker-roll,.stamp-roll{display:inline-block}
/* Kolase 7 foto + koordinat masing-masing foto #p1..#p8 & judul SEE ALL */
.ph{position:absolute;cursor:pointer}
.ph-roll{width:100%;height:100%;overflow:hidden;box-shadow:0 calc(18 * var(--u)) calc(44 * var(--u)) rgba(43,38,32,.24);transition:box-shadow .42s cubic-bezier(.22,1,.36,1)}
.ph:hover{z-index:30}
.ph:hover .ph-roll{box-shadow:0 calc(28 * var(--u)) calc(60 * var(--u)) rgba(43,38,32,.4)}
.ph img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .55s cubic-bezier(.22,1,.36,1),filter .4s ease}
.ph:hover img{transform:scale(1.07);filter:brightness(1.05) contrast(1.03)}
#p1{left:40%;top:18%;width:15%;aspect-ratio:4/3;z-index:1}
#p2{left:15%;top:21%;width:28%;aspect-ratio:16/10;z-index:2}
#p3{left:54%;top:20%;width:26%;aspect-ratio:16/10;z-index:3}
#p4{left:46%;top:60%;width:29%;aspect-ratio:16/9;z-index:4}
#p5{left:71%;top:38%;width:19%;aspect-ratio:4/3;z-index:5}
#p6{left:13%;top:54%;width:32%;aspect-ratio:16/10;z-index:6}
#p8{left:34%;top:34%;width:32%;aspect-ratio:16/10;z-index:8}


/* Judul tengah "SEE ALL" dan stamp kanan bawah Bab 2 */
.title2-wrap{position:absolute;left:50%;top:47%;z-index:20;pointer-events:none}
.bab2 h2{font-family:'Bagel Fat One';font-size:calc(161 * var(--u));line-height:1;margin:0}
.stamp{position:absolute;right:4%;bottom:4%;z-index:40;font-size:max(10px,calc(11 * var(--u)));letter-spacing:.14em;line-height:1.9;text-transform:uppercase;color:#6f6455;text-align:right;background:transparent;padding:max(5px,calc(6 * var(--u))) max(8px,calc(10 * var(--u)))}



/* ============================================================================
   SECTION CSS: BAB 3 (GALERI HORIZONTAL & HOVER 3D KERTAS FOTO)
   ============================================================================ */
/* bab 3 horizontal, background gelap dibedakan */
.bab3{height:100vh;background:transparent;color:#f5f0e6;overflow:hidden}
#track{display:flex;align-items:center;gap:calc(0.06 * var(--stage-w));height:100%;padding:0 calc(0.08 * var(--stage-w));width:max-content;will-change:transform}
.card{flex:0 0 auto;position:relative;transform:rotate(-2deg);cursor:pointer;perspective:1400px}
.card:hover{z-index:20}
.card-exit,.card-enter,.card-3d,.card-flip{width:100%;height:100%;transform-style:preserve-3d}
.card-flip{will-change:transform}
.card-face{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;backface-visibility:hidden;outline:1px solid transparent;box-shadow:0 calc(24 * var(--u)) calc(54 * var(--u)) rgba(0,0,0,.5)}
.card-front img{display:block;width:100%;height:100%;object-fit:cover}
.card-shade{position:absolute;inset:0;background:#17140f;opacity:0;pointer-events:none}
.card-back{
  transform:rotateY(180deg);
  background-color:#fdfdfa;
  background-image:linear-gradient(135deg,#ffffff 0%,#fdfdfa 45%,#f4f4ef 70%,#ffffff 100%);
  box-shadow:
    0 calc(24 * var(--u)) calc(54 * var(--u)) rgba(0,0,0,.5),
    inset 0 0 0 1px #e3e3da,
    inset 0 1px 0 rgba(255,255,255,.95),
    inset 0 -1.5px 3px rgba(60,62,56,.09);
}
.card-back::before{
  content:'';
  position:absolute;
  inset:0;
  background-image:url('/photo-paper-backprint.svg');
  background-size:calc(170 * var(--u)) calc(130 * var(--u));
  background-repeat:repeat;
  pointer-events:none;
  z-index:1;
}
.card-back::after{
  content:'';
  position:absolute;
  inset:0;
  background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.35) 42%,rgba(255,255,255,.08) 55%,rgba(255,255,255,0) 100%);
  pointer-events:none;
  z-index:2;
}
.card-back-note{
  position:absolute;
  right:7%;
  bottom:8%;
  max-width:66%;
  text-align:right;
  z-index:3;
  pointer-events:none;
}
.c2 .card-back-note{max-width:78%;bottom:7%}
.card-back-rule{
  display:block;
  width:calc(28 * var(--u));
  height:1px;
  margin-left:auto;
  margin-bottom:calc(8 * var(--u));
  background:rgba(92,98,92,.32);
}
.card-back-text{
  margin:0;
  font-family:'Kalam',cursive;
  font-weight:400;
  font-size:max(12px,calc(15.5 * var(--u)));
  line-height:1.45;
  letter-spacing:.01em;
  color:#433b33;
  transform:rotate(-.8deg);
  transform-origin:bottom right;
  text-wrap:balance;
}
.c1{width:calc(0.36 * var(--stage-w));aspect-ratio:16/10;transform:rotate(-2deg)}
.c2{width:calc(0.24 * var(--stage-w));aspect-ratio:3/4;transform:rotate(2deg)}
.c3{width:calc(0.32 * var(--stage-w));aspect-ratio:4/3;transform:rotate(-1deg)}
.c4{width:calc(0.38 * var(--stage-w));aspect-ratio:16/9;transform:rotate(1.5deg)}
.c5{width:calc(0.26 * var(--stage-w));aspect-ratio:4/3;transform:rotate(-1.5deg)}
.c6{width:calc(0.34 * var(--stage-w));aspect-ratio:16/10;transform:rotate(1deg)}
.bab3 .stamp{right:calc(0.04 * var(--stage-w));bottom:calc(0.04 * var(--stage-h));background:transparent;color:#a89b8c}



/* ============================================================================
   SECTION CSS: BAB 4 (SEE VIDEO & 4 KARTU VIDEO STACKED CARDS)
   ============================================================================ */
/* bab 4 stacked cards 4 video */
.bab4{position:relative;width:100%;height:100vh;margin-bottom:calc(120 * var(--u));background:transparent;overflow-x:clip;overflow-y:visible}
.bab4-title-svg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:var(--stage-w);height:auto;pointer-events:none;z-index:1;overflow:visible}
.stack{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;z-index:2}
.vcard{
  position:absolute;
  width:min(calc(1000 * var(--u)),calc(var(--stage-w) * 0.68));
  aspect-ratio:16/9;
  border-radius:calc(20 * var(--u));
  overflow:hidden;
  background:var(--surface-dark);
  border:1px solid color-mix(in srgb,var(--surface-light) 14%,transparent);
  will-change:transform;
  box-shadow:0 calc(20 * var(--u)) calc(48 * var(--u)) color-mix(in srgb,var(--surface-dark) 58%,transparent);
}
.vcard-player{position:relative;width:100%;height:100%;background:var(--surface-dark);cursor:pointer;user-select:none}
.vcard-player.is-fullscreen{width:100vw;height:100vh;border-radius:0}
.vcard-player.is-fullscreen.is-playing:not(.is-controls-visible){cursor:none}
.vcard-player video{width:100%;height:100%;object-fit:cover;display:block}
.vcard-player.is-fullscreen video{object-fit:contain}
.vcard-center-btn{
  position:absolute;
  top:50%;
  left:50%;
  transform:translate(-50%,-50%) scale(.82);
  width:max(58px,calc(72 * var(--u)));
  height:max(58px,calc(72 * var(--u)));
  border-radius:36%;
  border:max(2px,calc(2.5 * var(--u))) solid color-mix(in srgb,var(--surface-light) 36%,transparent);
  outline:max(2px,calc(2.5 * var(--u))) solid color-mix(in srgb,var(--surface-dark) 52%,transparent);
  background:color-mix(in srgb,var(--surface-dark) 78%,transparent);
  color:var(--surface-light);
  display:inline-flex;
  align-items:center;
  justify-content:center;
  padding:0;
  cursor:pointer;
  opacity:0;
  pointer-events:none;
  z-index:3;
  box-shadow:0 calc(12 * var(--u)) calc(26 * var(--u)) color-mix(in srgb,var(--surface-dark) 48%,transparent);
  transition:opacity .26s ease,transform .32s cubic-bezier(.16,1,.3,1),background .2s ease,border-radius .3s ease;
}
.vcard-center-btn.is-visible{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
.vcard-center-btn:hover{
  transform:translate(-50%,-50%) scale(1.1) rotate(-4deg);
  border-radius:42%;
  background:color-mix(in srgb,var(--surface-dark) 92%,transparent);
}
.vcard-center-btn:active{transform:translate(-50%,-50%) scale(.93) rotate(0deg)}
.vcard-center-btn:focus-visible{outline:2px solid var(--surface-light);outline-offset:4px}
.vcard-center-btn svg{width:max(24px,calc(28 * var(--u)));height:max(24px,calc(28 * var(--u)))}
.vcard-controls{
  position:absolute;
  left:max(14px,calc(20 * var(--u)));
  right:max(14px,calc(20 * var(--u)));
  bottom:max(12px,calc(16 * var(--u)));
  display:flex;
  align-items:center;
  gap:max(10px,calc(13 * var(--u)));
  padding:max(7px,calc(9 * var(--u))) max(10px,calc(12 * var(--u))) max(7px,calc(9 * var(--u))) max(14px,calc(18 * var(--u)));
  border-radius:999px;
  border:1px solid color-mix(in srgb,var(--surface-light) 20%,transparent);
  background:color-mix(in srgb,var(--surface-dark) 80%,transparent);
  -webkit-backdrop-filter:blur(10px);
  backdrop-filter:blur(10px);
  color:var(--surface-light);
  opacity:0;
  transform:translateY(calc(12 * var(--u))) scale(.96);
  pointer-events:none;
  z-index:3;
  box-shadow:0 calc(10 * var(--u)) calc(24 * var(--u)) color-mix(in srgb,var(--surface-dark) 44%,transparent);
  transition:opacity .26s ease,transform .3s cubic-bezier(.16,1,.3,1);
}
.vcard-controls.is-visible{opacity:1;transform:translateY(0) scale(1);pointer-events:auto}
.vcard-time{
  font-size:max(11px,calc(12 * var(--u)));
  font-variant-numeric:tabular-nums;
  letter-spacing:.04em;
  color:color-mix(in srgb,var(--surface-light) 90%,transparent);
  flex-shrink:0;
}
.vcard-scrub{
  position:relative;
  flex:1;
  height:max(24px,calc(28 * var(--u)));
  display:flex;
  align-items:center;
  cursor:pointer;
  touch-action:none;
}
.vcard-scrub:focus-visible{outline:2px solid var(--surface-light);outline-offset:2px;border-radius:999px}
.vcard-scrub-rail{
  position:relative;
  width:100%;
  height:max(5px,calc(6 * var(--u)));
  border-radius:999px;
  background:color-mix(in srgb,var(--surface-light) 24%,transparent);
  transition:height .22s cubic-bezier(.16,1,.3,1);
}
.vcard-scrub:hover .vcard-scrub-rail{height:max(7px,calc(8 * var(--u)))}
.vcard-scrub-fill{
  position:absolute;
  top:0;
  left:0;
  bottom:0;
  border-radius:999px;
  background:var(--surface-light);
}
.vcard-scrub-thumb{
  position:absolute;
  top:50%;
  width:max(15px,calc(17 * var(--u)));
  height:max(15px,calc(17 * var(--u)));
  border-radius:50%;
  background:var(--surface-light);
  border:max(2px,calc(2.5 * var(--u))) solid var(--surface-dark);
  transform:translate(-50%,-50%) scale(1);
  box-shadow:0 2px 8px color-mix(in srgb,var(--surface-dark) 55%,transparent);
  transition:transform .24s cubic-bezier(.16,1,.3,1);
}
.vcard-scrub-thumb::after{
  content:'';
  position:absolute;
  top:50%;
  left:50%;
  width:max(4px,calc(5 * var(--u)));
  height:max(4px,calc(5 * var(--u)));
  border-radius:50%;
  background:var(--surface-dark);
  transform:translate(-50%,-50%);
}
.vcard-scrub:hover .vcard-scrub-thumb{transform:translate(-50%,-50%) scale(1.26)}
.vcard-fs-btn{
  width:max(32px,calc(36 * var(--u)));
  height:max(32px,calc(36 * var(--u)));
  border-radius:50%;
  border:none;
  background:color-mix(in srgb,var(--surface-light) 12%,transparent);
  color:var(--surface-light);
  display:inline-flex;
  align-items:center;
  justify-content:center;
  padding:0;
  flex-shrink:0;
  cursor:pointer;
  transition:background .2s ease,transform .26s cubic-bezier(.16,1,.3,1);
}
.vcard-fs-btn:hover{background:color-mix(in srgb,var(--surface-light) 22%,transparent);transform:scale(1.12) rotate(6deg)}
.vcard-fs-btn:active{transform:scale(.92)}
.vcard-fs-btn:focus-visible{outline:2px solid var(--surface-light);outline-offset:2px}
.vcard-fs-btn svg{width:max(16px,calc(18 * var(--u)));height:max(16px,calc(18 * var(--u)))}
.vcard-dim{position:absolute;inset:0;background:var(--surface-dark);opacity:0;pointer-events:none;z-index:4}



/* ============================================================================
   SECTION CSS: OUR STORIES (PESAWAT, KINCIR, 23 PIGURA, & SUBJUDUL)
   ============================================================================ */
/* bab OUR STORIES */
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.stories{position:relative;background:transparent;color:#2b2620}
.stories-stage{position:relative;width:100%;height:100vh;overflow:hidden;display:flex;align-items:center;justify-content:center}
.stories-viewport{position:relative;width:var(--stage-w);height:var(--stage-h);overflow-x:visible;overflow-y:hidden;overflow-y:clip;pointer-events:none;z-index:2}
.stories-decor-clip{--kincir-size:clamp(calc(0.45 * var(--stage-w)),calc(0.85 * var(--vh)),calc(0.50 * var(--vw)));position:absolute;inset:0;height:100%;overflow:hidden;pointer-events:none;z-index:1}
.stories-viewport.is-tall-viewport{-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 3%,#000 97%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0%,#000 3%,#000 97%,transparent 100%)}
.stories-svg{display:block;width:100%;height:auto;overflow:visible;pointer-events:none;will-change:transform}
.stories-svg .c-pigura-group{pointer-events:auto}
.stories-decor{position:relative;top:calc((var(--vh) - var(--stage-h)) * 0.5);width:100%;height:calc(var(--stage-w) * 3845 / 1200);pointer-events:none;overflow:visible;will-change:transform}
.stories-kincir-wrap{position:absolute;right:calc(-7 / 18 * var(--kincir-size));top:41.092%;transform:translateY(-50%);width:var(--kincir-size);aspect-ratio:1/1;transform-origin:50% 50%;overflow:visible;contain:layout style}
.stories-kincir-spin{width:100%;height:100%;transform-origin:50% 50%;overflow:visible;will-change:transform;backface-visibility:hidden;animation:storyWheelSpinCCW 9s linear infinite;animation-play-state:paused}
.stories-kincir-spin.is-spinning{animation-play-state:running}
.stories-kincir{display:block;width:100%;height:100%;object-fit:contain;transform:scaleX(-1);transform-origin:50% 50%}
.stories-kincir-blue-wrap{position:absolute;left:calc(-7 / 18 * var(--kincir-size));top:82.472%;transform:translateY(-50%);width:var(--kincir-size);aspect-ratio:1/1;transform-origin:50% 50%;overflow:visible;contain:layout style}
.stories-kincir-blue-spin{width:100%;height:100%;transform-origin:50% 50%;overflow:visible;will-change:transform;backface-visibility:hidden;animation:storyWheelSpinCW 9s linear infinite;animation-play-state:paused}
.stories-kincir-blue-spin.is-spinning{animation-play-state:running}
.stories-kincir-blue{display:block;width:100%;height:100%;object-fit:contain;transform-origin:50% 50%}
@keyframes storyWheelSpinCCW{from{transform:rotate(0deg) translateZ(0)}to{transform:rotate(-360deg) translateZ(0)}}
@keyframes storyWheelSpinCW{from{transform:rotate(0deg) translateZ(0)}to{transform:rotate(360deg) translateZ(0)}}
@media (prefers-reduced-motion:reduce){.stories-kincir-spin,.stories-kincir-blue-spin{animation:none}}
.stories-captions{position:absolute;top:0;left:0;width:100%;aspect-ratio:1200/3845;list-style:none;padding:0;margin:0;pointer-events:none;will-change:transform;z-index:2}
.story-caption-slot{position:absolute}
.story-caption{margin:0;font-family:'Bagel Fat One';font-weight:400;font-size:calc(59.9 * var(--u));line-height:1.12;letter-spacing:.015em;color:#2b2620;transform:translateY(-50%)}
.story-caption-line{display:block;white-space:nowrap}
.stories-blackout,.stories-blackout-bridge{
  inset:0;
  pointer-events:none;
  opacity:0;
  visibility:hidden;
  will-change:opacity;
  background:radial-gradient(
    circle var(--lamp-fr) at var(--lamp-fx) var(--lamp-fy),
    rgba(6,6,6,0) 0%,
    rgba(6,6,6,0.05) 12%,
    rgba(6,6,6,0.18) 28%,
    rgba(22,17,5,0.44) 47%,
    rgba(25,19,5,0.74) 68%,
    rgba(18,14,4,0.93) 86%,
    #060606 100%
  );
}
.stories-blackout{position:absolute;z-index:5}
.stories-blackout-bridge{position:fixed;z-index:48}
.stories-blackout-bridge.is-flash{background:#060606}
.stories-blackout-bridge.is-flash::after{opacity:0}
.stories-blackout::after,.stories-blackout-bridge::after{
  content:'';
  position:absolute;
  inset:0;
  pointer-events:none;
  background:radial-gradient(
    circle calc(var(--lamp-fr) * 1.42) at var(--lamp-fx) var(--lamp-fy),
    rgba(255,232,166,0.065) 0%,
    rgba(255,222,118,0.09) 28%,
    rgba(255,208,78,0.145) 44%,
    rgba(250,194,60,0.155) 58%,
    rgba(224,166,44,0.095) 70%,
    rgba(182,128,30,0.045) 80%,
    rgba(134,90,20,0.015) 89%,
    rgba(92,60,14,0) 96%,
    rgba(92,60,14,0) 100%
  );
}
.stories-lamp-stage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:var(--stage-w);height:var(--stage-h);overflow:visible;pointer-events:none;z-index:6}
.stories-lamp-stage.is-tall-viewport{-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 3%,#000 97%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0%,#000 3%,#000 97%,transparent 100%)}
.stories-lamp-layer{position:absolute;top:0;left:0;width:100%;aspect-ratio:1200/3845;pointer-events:none;will-change:transform}
.story-lamp-slot{position:absolute;left:84.8%;top:98.15%;width:10.8%;transform:translateY(-50%);pointer-events:none}
.story-lamp-exit{width:100%;pointer-events:none}
.story-lamp-btn{
  position:relative;
  display:block;
  width:100%;
  aspect-ratio:180/210;
  padding:0;
  border:none;
  background:transparent;
  cursor:pointer;
  pointer-events:auto;
  border-radius:calc(16 * var(--u));
  transition:transform .28s cubic-bezier(.22,1,.36,1);
}
.story-lamp-btn:hover{transform:translateY(calc(-3 * var(--u)))}
.story-lamp-btn:focus-visible{outline:2px solid #b56550;outline-offset:calc(4 * var(--u))}
.story-lamp-btn.is-on:focus-visible{outline-color:#ffd86e}
.story-lamp-svg{display:block;width:100%;height:100%;overflow:visible}
.story-lamp-glow{opacity:0;pointer-events:none;transition:opacity .26s cubic-bezier(.16,1,.3,1)}
.story-lamp-shade-fill{fill:url(#storyLampShadeLitGrad);opacity:0;transition:opacity .22s ease}
.story-lamp-body-fill{fill:url(#storyLampBodyLitFill);opacity:0;transition:opacity .22s ease}
.story-lamp-shade-group path,.story-lamp-shade-group circle{
  stroke:#b56550;
  stroke-width:2.2;
  stroke-linecap:round;
  stroke-linejoin:round;
  transition:stroke .22s ease;
}
.story-lamp-body-group path{
  stroke:#4d7858;
  stroke-width:2.2;
  stroke-linecap:round;
  stroke-linejoin:round;
  transition:stroke .22s ease;
}
.story-lamp-cord-group path,.story-lamp-cord-group circle{
  stroke:#5b6e8c;
  stroke-width:2.1;
  stroke-linecap:round;
  stroke-linejoin:round;
  transition:stroke .22s ease;
}
.story-lamp-rays{
  opacity:0;
  transform:scale(.88);
  transform-origin:90px 95px;
  transition:opacity .26s ease,transform .32s cubic-bezier(.16,1,.3,1);
}
.story-lamp-rays path{
  stroke:#ffd86b;
  stroke-width:2;
  stroke-linecap:round;
}
.story-lamp-btn.is-on .story-lamp-glow{opacity:1}
.story-lamp-btn.is-on .story-lamp-shade-fill{opacity:1}
.story-lamp-btn.is-on .story-lamp-body-fill{opacity:1}
.story-lamp-btn.is-on .story-lamp-shade-group path,.story-lamp-btn.is-on .story-lamp-shade-group circle{stroke:url(#storyLampShadeLitStroke)}
.story-lamp-btn.is-on .story-lamp-bulb{fill:rgba(255,248,216,.92);stroke:#fff7d6}
.story-lamp-btn.is-on .story-lamp-body-group path{stroke:url(#storyLampBodyLitStroke)}
.story-lamp-btn.is-on .story-lamp-cord-group path,.story-lamp-btn.is-on .story-lamp-cord-group circle{stroke:url(#storyLampCordLitStroke)}
.story-lamp-btn.is-on .story-lamp-rays{opacity:1;transform:scale(1)}



/* ============================================================================
   SECTION CSS: BAB 5 (OUR MEMBER, DRAW PATH HIJAU, & 13 NAMA ANGGOTA)
   ============================================================================ */
/* bab DrawSVG & Our Member */
.bab5{
  position:relative;
  width:100%;
  min-height:100vh;
  padding-bottom:0;
  background:transparent;
  color:#f5f0e6;
}
.bab5-stage{
  position:relative;
  width:100%;
  height:100vh;
  display:flex;
  align-items:center;
  justify-content:center;
  overflow:hidden;
}
.bab5-viewport{
  position:relative;
  width:var(--stage-w);
  height:var(--stage-h);
  display:flex;
  align-items:center;
  justify-content:center;
}
.bab5-line-svg{
  position:relative;
  width:calc(0.86 * var(--stage-w));
  height:auto;
  color:var(--member-green);
  overflow:visible;
  z-index:1;
}
.bab5-title-svg{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  color:inherit;
  overflow:visible;
  pointer-events:none;
  will-change:transform,opacity;
  z-index:2;
}
.bab5-names-stage{
  position:absolute;
  left:0;
  right:0;
  top:calc(385 * var(--u));
  transform:translateY(-50%);
  display:flex;
  align-items:center;
  justify-content:center;
  pointer-events:none;
  z-index:3;
}
.bab5-name-slot{
  position:absolute;
  will-change:transform,opacity;
}
.bab5-branch-slot{
  width:var(--stage-w);
  padding:0 calc(56 * var(--u));
  display:grid;
  grid-template-columns:minmax(0,1fr) minmax(0,1fr);
  grid-template-rows:auto auto;
  column-gap:calc(108 * var(--u));
  row-gap:calc(54 * var(--u));
  align-items:center;
}
.member-name{
  margin:0;
  font-family:'Space Mono',monospace;
  font-weight:400;
  font-size:max(13px,calc(26 * var(--u)));
  line-height:1.25;
  letter-spacing:.16em;
  text-transform:uppercase;
  color:color-mix(in srgb,var(--member-cream) 74%,transparent);
  white-space:nowrap;
}
.member-exit-box.is-left{
  grid-column:1;
  justify-self:end;
}
.member-exit-box.is-right{
  grid-column:2;
  justify-self:start;
}
.member-exit-box.is-row1{grid-row:1}
.member-exit-box.is-row2{grid-row:2}
.member-name.is-left{
  text-align:right;
}
.member-name.is-right{
  text-align:left;
}



/* ============================================================================
   SECTION CSS: THANK YOU (PENUTUP GELAP SEBELUM FOOTER)
   ============================================================================ */
#smooth-content{
  position:relative;
  z-index:1;
}
.thankyou-fireworks{
  position:fixed;
  top:0;
  left:0;
  width:var(--vw);
  height:var(--vh);
  display:block;
  z-index:0;
  pointer-events:none;
  opacity:0;
  visibility:hidden;
  will-change:opacity;
}
.thankyou{
  position:relative;
  width:100%;
  padding-top:calc(16 * var(--u) + max(0px,(var(--vh) - var(--stage-h)) * 0.5));
  padding-right:0;
  padding-bottom:calc(292 * var(--u) + max(0px,(var(--vh) - var(--stage-h)) * 0.5));
  padding-left:0;
  display:flex;
  align-items:center;
  justify-content:center;
  background:transparent;
  color:#f5f0e6;
  overflow:visible;
}
.thankyou-stage{
  width:var(--stage-w);
  display:flex;
  align-items:center;
  justify-content:center;
  text-align:center;
  padding:0 calc(48 * var(--u));
}
.thankyou-exit{
  display:flex;
  align-items:center;
  justify-content:center;
}
.thankyou-title{
  margin:0;
  font-family:'Bagel Fat One';
  font-weight:400;
  font-size:max(48px,calc(148 * var(--u)));
  line-height:1;
  letter-spacing:.04em;
  text-transform:uppercase;
  color:#f5f0e6;
  white-space:nowrap;
}



/* ============================================================================
   SECTION CSS: FOOTER ELCIONE
   ============================================================================ */
/* Footer ELCIONE */
.end{
  position:relative;
  z-index:2;
  background:var(--surface-light);
  box-shadow:0 4px 0 0 var(--surface-light);
  color:var(--surface-dark);
  min-height:calc(340 * var(--u));
  padding:max(48px,calc(68 * var(--u))) max(36px,calc(76 * var(--u))) max(34px,calc(44 * var(--u)));
  display:flex;
  align-items:stretch;
}
.footer-inner{
  width:100%;
  max-width:var(--stage-w);
  margin:0 auto;
  display:flex;
  flex-direction:column;
  justify-content:space-between;
  gap:max(36px,calc(56 * var(--u)));
}
.footer-top{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:max(32px,calc(64 * var(--u)));
  flex-wrap:wrap;
}
.footer-brand{
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:max(8px,calc(12 * var(--u)));
}
.footer-wordmark{
  font-family:'Bagel Fat One';
  font-weight:400;
  font-size:max(30px,calc(44 * var(--u)));
  line-height:1;
  color:var(--surface-dark);
}
.footer-sub{
  font-size:max(10px,calc(12 * var(--u)));
  letter-spacing:.2em;
  text-transform:uppercase;
  color:color-mix(in srgb,var(--surface-dark) 56%,var(--surface-light));
}
.footer-cols{
  display:flex;
  align-items:flex-start;
  gap:max(48px,calc(92 * var(--u)));
  flex-wrap:wrap;
}
.footer-col{
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:max(12px,calc(16 * var(--u)));
}
.footer-label{
  font-size:max(10px,calc(12 * var(--u)));
  letter-spacing:.2em;
  text-transform:uppercase;
  color:color-mix(in srgb,var(--surface-dark) 56%,var(--surface-light));
}
.footer-list{
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:max(8px,calc(10 * var(--u)));
  font-size:max(12px,calc(14 * var(--u)));
  line-height:1.5;
  color:color-mix(in srgb,var(--surface-dark) 82%,var(--surface-light));
}
.footer-list button{
  font-family:inherit;
  font-size:inherit;
  line-height:inherit;
  color:inherit;
  background:none;
  border:none;
  padding:0;
  cursor:pointer;
  transition:opacity .2s ease;
}
.footer-list button:hover{opacity:.6}
.footer-list button:focus-visible{outline:2px solid var(--surface-dark);outline-offset:4px}
.footer-bottom{
  display:grid;
  grid-template-columns:1fr auto 1fr;
  align-items:center;
  gap:max(16px,calc(24 * var(--u)));
  padding-top:max(18px,calc(24 * var(--u)));
  border-top:1px solid color-mix(in srgb,var(--surface-dark) 16%,var(--surface-light));
  font-size:max(10px,calc(12 * var(--u)));
  letter-spacing:.2em;
  text-transform:uppercase;
  color:color-mix(in srgb,var(--surface-dark) 56%,var(--surface-light));
}
.footer-left{justify-self:start}
.footer-center{justify-self:center;text-align:center}
.footer-right{
  justify-self:end;
  font-family:inherit;
  font-size:inherit;
  letter-spacing:inherit;
  text-transform:inherit;
  color:inherit;
  background:none;
  border:none;
  padding:0;
  cursor:pointer;
  transition:opacity .2s ease;
}
.footer-right:hover{opacity:.6}
.footer-right:focus-visible{outline:2px solid var(--surface-dark);outline-offset:4px}

</style>
