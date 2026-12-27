// Taruh file suara (.mp3 / .wav / .ogg / .m4a) di folder src/ambience/ agar otomatis terbaca
const localAmbienceFiles = import.meta.glob('./*.{mp3,wav,ogg,m4a}', {
  eager: true,
  import: 'default'
}) as Record<string, string>

export const ambienceSources: string[] = Object.values(localAmbienceFiles)
