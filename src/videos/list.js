// Urutan video bab 4 otomatis mengikuti nama file (01-, 02-, 03-, 04-)
const localVideoFiles = import.meta.glob('./*.{mp4,webm,mov}', {
    eager: true,
    import: 'default'
});
export const bab4VideoList = Object.entries(localVideoFiles)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, url], index) => {
    const slug = path.split('/').pop()?.replace(/\.[^/.]+$/, '') ?? `video-${index + 1}`;
    return {
        id: slug,
        src: url
    };
});
