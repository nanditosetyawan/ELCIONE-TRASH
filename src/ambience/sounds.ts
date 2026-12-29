// ============================================================================
// SECTION: AUTO-IMPORT SUARA AMBIENCE (BAGIAN PICTURES)
// ============================================================================
// Mengambil seluruh file audio di src/ambience/ secara otomatis saat build
const localAmbienceFiles = import.meta.glob('./*.{mp3,wav,ogg,m4a}', {
  eager: true,
  import: 'default'
}) as Record<string, string>



// Daftar URL audio ambience siap pakai untuk diputar tombol speaker
export const ambienceSources: string[] = Object.values(localAmbienceFiles)
