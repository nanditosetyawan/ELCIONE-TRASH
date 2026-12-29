// ============================================================================
// SECTION: MOBILE AUDIO & AMBIENCE COMPOSABLE (EXACT DESKTOP PARITY)
// ============================================================================
import { computed, ref } from 'vue'
import gsap from 'gsap'
import { tracks, loadTrackCovers, type Track } from '../../music/tracks'
import { ambienceSources } from '../../ambience/sounds'

type AudioResumeKind = 'music' | 'ambience' | 'video'

export const useMobileAudio = (hasPlayingVideo: () => boolean) => {
  const isPlaying = ref(false)
  const currentTrackId = ref<number | null>(null)
  const isShuffle = ref(false)
  const searchQuery = ref('')
  const isAmbiencePlaying = ref(false)
  const audioNeedsUnlock = ref(false)

  let ambienceEl: HTMLAudioElement | null = null
  let audioEl: HTMLAudioElement | null = null
  let unlockAudioCtx: AudioContext | null = null
  let pendingResumeKind: AudioResumeKind | null = null
  let pendingVideoRetry: (() => void) | null = null

  const unlockAudioGesture = () => {
    try {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtxCtor) return
      if (!unlockAudioCtx) {
        unlockAudioCtx = new AudioCtxCtor()
      }
      if (unlockAudioCtx.state === 'suspended') {
        unlockAudioCtx.resume().catch(() => {})
      }
    } catch {
      // Ignore environments where Web Audio API is unavailable
    }
  }

  const ensureAudioEl = (): HTMLAudioElement => {
    if (!audioEl) {
      audioEl = new Audio()
      audioEl.preload = 'auto'
      audioEl.setAttribute('playsinline', '')
      if ('disableRemotePlayback' in audioEl) {
        audioEl.disableRemotePlayback = true
      }
    }
    return audioEl
  }

  const ensureAmbienceEl = (src: string): HTMLAudioElement => {
    if (!ambienceEl) {
      ambienceEl = new Audio(src)
      ambienceEl.preload = 'auto'
      ambienceEl.setAttribute('playsinline', '')
      if ('disableRemotePlayback' in ambienceEl) {
        ambienceEl.disableRemotePlayback = true
      }
      ambienceEl.onended = () => {
        isAmbiencePlaying.value = false
        syncNavbarMusicVolume()
      }
    }
    return ambienceEl
  }

  const safePlay = (
    el: HTMLAudioElement,
    kind: AudioResumeKind,
    onNotAllowed: () => void,
    onOtherError: () => void
  ) => {
    const playPromise = el.play()
    if (!playPromise || typeof playPromise.then !== 'function') {
      if (pendingResumeKind === kind) {
        pendingResumeKind = null
        audioNeedsUnlock.value = false
      }
      return
    }
    playPromise.then(
      () => {
        if (pendingResumeKind === kind) {
          pendingResumeKind = null
          audioNeedsUnlock.value = false
        }
      },
      (err: unknown) => {
        const name = (err as { name?: string } | null)?.name ?? ''
        if (name === 'AbortError') return
        if (name === 'NotAllowedError') {
          pendingResumeKind = kind
          audioNeedsUnlock.value = true
          onNotAllowed()
          return
        }
        onOtherError()
      }
    )
  }

  const filteredTracks = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return tracks
    return tracks.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    )
  })

  const currentTrack = computed(
    () => tracks.find((t) => t.id === currentTrackId.value) ?? null
  )

  const syncNavbarMusicVolume = (immediate = false) => {
    const videoPlaying = hasPlayingVideo()
    const targetMusicVol = videoPlaying ? 0.06 : isAmbiencePlaying.value ? 0.1 : 1
    const targetAmbienceVol = videoPlaying ? 0.06 : 1

    if (audioEl) {
      gsap.killTweensOf(audioEl)
      if (immediate) {
        audioEl.volume = targetMusicVol
      } else {
        gsap.to(audioEl, {
          volume: targetMusicVol,
          duration: videoPlaying ? 0.35 : 0.45,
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
          duration: videoPlaying ? 0.35 : 0.45,
          ease: 'power2.out',
          overwrite: 'auto'
        })
      }
    }
  }

  const toggleAmbience = () => {
    unlockAudioGesture()
    isAmbiencePlaying.value = !isAmbiencePlaying.value

    const src = ambienceSources[0]
    if (!src) {
      syncNavbarMusicVolume()
      return
    }

    if (isAmbiencePlaying.value) {
      const el = ensureAmbienceEl(src)
      syncNavbarMusicVolume(true)
      safePlay(
        el,
        'ambience',
        () => {
          isAmbiencePlaying.value = false
          syncNavbarMusicVolume()
        },
        () => {
          isAmbiencePlaying.value = false
          syncNavbarMusicVolume()
        }
      )
    } else if (ambienceEl) {
      ambienceEl.pause()
      syncNavbarMusicVolume()
    }
  }

  const stopAudioEngine = () => {
    if (audioEl) {
      audioEl.pause()
      audioEl.onended = null
    }
  }

  const pickNextTrack = (
    list: Track[],
    currentId: number | null,
    dir: -1 | 1 = 1
  ): Track | null => {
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

  const startTrackAudio = (track: Track) => {
    loadTrackCovers()
    stopAudioEngine()
    const el = ensureAudioEl()
    const targetHref = new URL(track.src, window.location.href).href
    if (el.src !== targetHref) {
      el.src = track.src
    } else {
      el.currentTime = 0
    }
    el.onended = () => advanceNextTrack(track)
    syncNavbarMusicVolume(true)
    safePlay(
      el,
      'music',
      () => {
        isPlaying.value = false
      },
      () => {
        isPlaying.value = false
      }
    )
  }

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

  const toggleTrackPlay = (track: Track) => {
    unlockAudioGesture()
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

  const skipTrack = (dir: -1 | 1) => {
    unlockAudioGesture()
    const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks
    const next = pickNextTrack(list, currentTrackId.value, dir)
    if (!next) return
    currentTrackId.value = next.id
    isPlaying.value = true
    startTrackAudio(next)
  }

  const reportVideoAudioBlocked = (retryFn: () => void) => {
    pendingVideoRetry = retryFn
    pendingResumeKind = 'video'
    audioNeedsUnlock.value = true
  }

  const unlockAndResumeAudio = () => {
    unlockAudioGesture()
    const kind = pendingResumeKind
    const videoRetry = pendingVideoRetry
    audioNeedsUnlock.value = false
    pendingResumeKind = null
    pendingVideoRetry = null

    if (kind === 'video' && videoRetry) {
      videoRetry()
      return
    }
    if (kind === 'ambience') {
      const src = ambienceSources[0]
      if (!src) return
      const el = ensureAmbienceEl(src)
      isAmbiencePlaying.value = true
      syncNavbarMusicVolume(true)
      safePlay(
        el,
        'ambience',
        () => {
          isAmbiencePlaying.value = false
          syncNavbarMusicVolume()
        },
        () => {
          isAmbiencePlaying.value = false
          syncNavbarMusicVolume()
        }
      )
      return
    }
    const track = currentTrack.value ?? tracks[0] ?? null
    if (track) {
      currentTrackId.value = track.id
      isPlaying.value = true
      startTrackAudio(track)
    }
  }

  const cleanupAudio = () => {
    stopAudioEngine()
    isPlaying.value = false
    isAmbiencePlaying.value = false
    audioNeedsUnlock.value = false
    pendingResumeKind = null
    pendingVideoRetry = null
    if (audioEl) {
      gsap.killTweensOf(audioEl)
      audioEl.src = ''
      audioEl = null
    }
    if (ambienceEl) {
      gsap.killTweensOf(ambienceEl)
      ambienceEl.onended = null
      ambienceEl.pause()
      ambienceEl.src = ''
      ambienceEl = null
    }
    if (unlockAudioCtx) {
      unlockAudioCtx.close().catch(() => {})
      unlockAudioCtx = null
    }
  }

  return {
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
    stopAudioEngine,
    loadTrackCovers,
    unlockAudioGesture,
    reportVideoAudioBlocked,
    unlockAndResumeAudio,
    cleanupAudio
  }
}
