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

// Taruh file cover lagu dengan nama yang sama di folder src/music/covers/
const localCoverFiles = import.meta.glob('./covers/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default'
}) as Record<string, string>

const coverByBasename = Object.fromEntries(
  Object.entries(localCoverFiles).map(([path, url]) => {
    const base = path.split('/').pop()?.replace(/\.[^/.]+$/, '').toLowerCase() ?? ''
    return [base, url]
  })
)

export const tracks: Track[] = Object.entries(localAudioFiles).map(([path, url], index) => {
  const raw = path.split('/').pop()?.replace(/\.[^/.]+$/, '') ?? `Track ${index + 1}`
  const parts = raw.split(' - ')
  const artist = parts.length > 1 ? parts[0].trim() : 'Unknown Artist'
  const title = (parts.length > 1 ? parts.slice(1).join(' - ') : raw).replace(/[-_]+/g, ' ').trim()
  const matchedCover = coverByBasename[raw.toLowerCase()] ?? defaultCovers[index % defaultCovers.length]

  return {
    id: index + 1,
    title,
    artist,
    cover: matchedCover,
    src: url
  }
})
