// ============================================================================
// SECTION: IMPORT & DEFINISI TIPE LAGU MUSIK NAVBAR
// ============================================================================
import { reactive } from 'vue';
// ============================================================================
// SECTION: AUTO-IMPORT FILE AUDIO LOKAL
// ============================================================================
// Mengambil seluruh file .mp3 / .wav / .ogg / .m4a dari folder src/music/
const localAudioFiles = import.meta.glob('./*.{mp3,wav,ogg,m4a}', {
    eager: true,
    import: 'default'
});
// ============================================================================
// SECTION: HELPER PARSER BINARY TAG ID3 (AMBIL COVER ALBUM)
// ============================================================================
// Membaca integer synchsafe 28-bit dari header tag ID3v2
const readSynchsafe = (b, offset) => ((b[offset] & 0x7f) << 21) |
    ((b[offset + 1] & 0x7f) << 14) |
    ((b[offset + 2] & 0x7f) << 7) |
    (b[offset + 3] & 0x7f);
// Membaca integer 32-bit big-endian standar dari byte array
const readUint32BE = (b, offset) => ((b[offset] << 24) | (b[offset + 1] << 16) | (b[offset + 2] << 8) | b[offset + 3]) >>> 0;
// Mengekstrak gambar cover album (frame APIC) dari buffer audio ID3v2.3/v2.4
const parseId3Cover = (buf) => {
    const bytes = new Uint8Array(buf);
    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33)
        return null;
    const version = bytes[3];
    if (version !== 3 && version !== 4)
        return null;
    const tagSize = readSynchsafe(bytes, 6);
    const limit = Math.min(bytes.length, 10 + tagSize);
    let pos = 10;
    // Extended header if bit 6 is set
    if ((bytes[5] & 0x40) !== 0 && pos + 4 <= limit) {
        const extSize = version === 4 ? readSynchsafe(bytes, pos) : readUint32BE(bytes, pos);
        pos += version === 4 ? extSize : extSize + 4;
    }
    while (pos + 10 <= limit) {
        const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
        if (id === '\0\0\0\0')
            break;
        const frameSize = version === 4 ? readSynchsafe(bytes, pos + 4) : readUint32BE(bytes, pos + 4);
        const dataStart = pos + 10;
        if (frameSize <= 0 || dataStart + frameSize > bytes.length)
            break;
        const dataEnd = Math.min(limit, dataStart + frameSize);
        if (id === 'APIC' && frameSize > 4) {
            const encoding = bytes[dataStart];
            let p = dataStart + 1;
            let mime = '';
            while (p < dataEnd && bytes[p] !== 0) {
                mime += String.fromCharCode(bytes[p]);
                p++;
            }
            p++; // null terminator after MIME
            p++; // picture type byte
            // Skip description (1-byte or 2-byte UTF-16 null terminator)
            if (encoding === 1 || encoding === 2) {
                while (p + 1 < dataEnd && !(bytes[p] === 0 && bytes[p + 1] === 0))
                    p += 2;
                p += 2;
            }
            else {
                while (p < dataEnd && bytes[p] !== 0)
                    p++;
                p++;
            }
            if (p < dataEnd) {
                const imgBytes = bytes.slice(p, dataEnd);
                const blob = new Blob([imgBytes], { type: mime || 'image/jpeg' });
                return URL.createObjectURL(blob);
            }
        }
        pos = dataEnd;
    }
    return null;
};
// ============================================================================
// SECTION: DAFTAR TRACK REAKTIF & EKSTRAKSI COVER OTOMATIS
// ============================================================================
// Membangun daftar lagu awal berdasarkan nama file (Artist - Judul)
const initialTracks = Object.entries(localAudioFiles).map(([path, url], index) => {
    const raw = path.split('/').pop()?.replace(/\.[^/.]+$/, '') ?? `Track ${index + 1}`;
    const parts = raw.split(' - ');
    const artist = parts.length > 1 ? parts[0].trim() : 'Unknown Artist';
    const title = (parts.length > 1 ? parts.slice(1).join(' - ') : raw).replace(/[-_]+/g, ' ').trim();
    return {
        id: index + 1,
        title,
        artist,
        cover: '',
        src: url
    };
});
// Store reaktif daftar musik yang dipakai navbar island
export const tracks = reactive(initialTracks);
// Mengambil potongan header awal file MP3 via Range request untuk mengekstrak cover ID3
const fetchTrackCover = async (src) => {
    try {
        const res = await fetch(src, { headers: { Range: 'bytes=0-524287' } });
        if (!res.ok)
            return null;
        let buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
            return null;
        }
        const version = bytes[3];
        if (version === 3 || version === 4) {
            const tagSize = readSynchsafe(bytes, 6);
            if (10 + tagSize > bytes.length) {
                const rangeEnd = Math.min(10 + tagSize - 1, 8 * 1024 * 1024);
                const fullRes = await fetch(src, { headers: { Range: `bytes=0-${rangeEnd}` } });
                if (!fullRes.ok)
                    return null;
                buf = await fullRes.arrayBuffer();
            }
        }
        return parseId3Cover(buf);
    }
    catch {
        return null;
    }
};
// Menjalankan ekstraksi cover untuk setiap track saat inisialisasi
tracks.forEach((track) => {
    void fetchTrackCover(track.src).then((coverUrl) => {
        if (coverUrl)
            track.cover = coverUrl;
    });
});
