// ============================================================================
// SECTION: MOBILE AUDIO & AMBIENCE COMPOSABLE (EXACT DESKTOP PARITY)
// ============================================================================
import { computed, ref } from 'vue'
import gsap from 'gsap'
import { tracks, loadTrackCovers, type Track } from '../../music/tracks'
import { ambienceSources } from '../../ambience/sounds'

export const useMobileAudio = (hasPlayingVideo: () => boolean) => {
  const isPlaying = ref(false)
  const currentTrackId = ref<number | null>(null)
  const isShuffle = ref(false)
  const searchQuery = ref('')
  const isAmbiencePlaying = ref(false)

  let ambienceEl: HTMLAudioElement | null = null
  let audioEl: HTMLAudioElement | null = null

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
    const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks
    const next = pickNextTrack(list, currentTrackId.value, dir)
    if (!next) return
    currentTrackId.value = next.id
    isPlaying.value = true
    startTrackAudio(next)
  }

  const cleanupAudio = () => {
    stopAudioEngine()
    isPlaying.value = false
    isAmbiencePlaying.value = false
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
    syncNavbarMusicVolume,
    toggleAmbience,
    toggleTrackPlay,
    skipTrack,
    stopAudioEngine,
    loadTrackCovers,
    cleanupAudio
  }
}
