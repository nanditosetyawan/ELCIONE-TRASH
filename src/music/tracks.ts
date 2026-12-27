export interface Track {
  id: number
  title: string
  artist: string
  cover: string
  src: string
}

const defaultCovers = ['/foto-1.jpg', '/foto-2.jpg', '/foto-4.jpg', '/foto-5.jpg']

// Taruh file .mp3 / .wav / .ogg / .m4a di folder src/music/ agar otomatis masuk playlist
const localAudioFiles = import.meta.glob('./*.{mp3,wav,ogg,m4a}', {
  eager: true,
  import: 'default'
}) as Record<string, string>

export const tracks: Track[] = Object.entries(localAudioFiles).map(([path, url], index) => {
  const raw = path.split('/').pop()?.replace(/\.[^/.]+$/, '') ?? `Track ${index + 1}`
  const parts = raw.split(' - ')
  const artist = parts.length > 1 ? parts[0].trim() : 'Reality Club'
  const title = (parts.length > 1 ? parts.slice(1).join(' - ') : raw).replace(/[-_]+/g, ' ').trim()

  return {
    id: index + 1,
    title,
    artist,
    cover: defaultCovers[index % defaultCovers.length],
    src: url
  }
})
