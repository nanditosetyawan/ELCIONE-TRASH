// ============================================================================
// SECTION: AUTO-IMPORT DAFTAR VIDEO (BAGIAN SEE VIDEO / BAB 4)
// ============================================================================
// Mengambil file video lokal dan mengurutkannya sesuai awalan nama file (01-, 02-, dst.)
const localVideoFiles = import.meta.glob('./*.{mp4,webm,mov}', {
    eager: true,
    import: 'default'
});
// Daftar video terurut untuk 4 kartu bertumpuk di section #bab4
export const bab4VideoList = Object.entries(localVideoFiles)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, url], index) => {
    const slug = path.split('/').pop()?.replace(/\.[^/.]+$/, '') ?? `video-${index + 1}`;
    return {
        id: slug,
        src: url
    };
});
