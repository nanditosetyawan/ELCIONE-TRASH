import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { tracks } from './music/tracks';
import { ambienceSources } from './ambience/sounds';
import { storyLeadLetters, storyFinalS } from './stories/letters';
import { storyClusters, buildPiguraData } from './stories/pigura';
import { storyCaptions } from './stories/captions';
import { bab4VideoList } from './videos/list';
import { videoTitleLetters } from './videos/letters';
import { memberTitleLetters, memberUnifiedThreadFullD, memberStreamFlowKeyframes, memberLeadGlyphs, memberLeadName, memberBranchGroups, memberDrawPathExtendedD, memberDrawOrigEndPct, memberDrawDiagEndPct, memberDrawLeftTopPct, memberDrawTrunkTopPct } from './member/data';
import { createThankYouFireworks } from './thankyou/fireworks';
gsap.registerPlugin(ScrollTrigger, ScrollSmoother, DrawSVGPlugin, MorphSVGPlugin, MotionPathPlugin);
ScrollTrigger.config({ ignoreMobileResize: true });
// ============================================================================
// SECTION: STATE REAKTIF NAVBAR ISLAND & PEMUTAR MUSIK
// ============================================================================
const isIsland = ref(false);
const isHidden = ref(false);
const isMusicOpen = ref(false);
const searchQuery = ref('');
const currentTrackId = ref(null);
const isPlaying = ref(false);
const isShuffle = ref(false);
// Menyaring daftar lagu berdasarkan kata kunci pencarian
const filteredTracks = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    if (!q)
        return tracks;
    return tracks.filter((t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q));
});
// Mengambil objek lagu yang sedang dipilih/diputar
const currentTrack = computed(() => tracks.find((t) => t.id === currentTrackId.value) ?? null);
// ============================================================================
// SECTION: DATA TEKS & GALERI HALAMAN INTRO, PICTURES, & STAMP
// ============================================================================
// Teks halaman intro ("Hey everyone.") tepat sebelum SEE ALL
const introHiText = 'Hey everyone.';
const introDescText = 'A quiet archive of days we shared, small frames, familiar voices, and light worth keeping. Every ordinary afternoon lives on here, kept inside small prints and steady light.';
// Memecah kalimat menjadi kata & karakter agar animasi ketik tidak memotong kata di tengah baris
const introHiWords = introHiText.split(' ').map((word, wi, arr) => ({
    key: `hiw-${wi}`,
    chars: Array.from(word + (wi < arr.length - 1 ? '\u00A0' : ''))
}));
const introDescWords = introDescText.split(' ').map((word, wi, arr) => ({
    key: `w-${wi}`,
    chars: Array.from(word + (wi < arr.length - 1 ? '\u00A0' : ''))
}));
// Empat foto bertumpuk di sisi kanan halaman intro
const introStackPhotos = [
    { id: 'ip1', src: '/foto-1.jpg', tilt: -3 },
    { id: 'ip2', src: '/foto-3.jpg', tilt: 2.5 },
    { id: 'ip3', src: '/foto-4.jpg', tilt: -1 },
    { id: 'ip4', src: '/foto-5.jpg', tilt: 3.5 }
];
// Stamp kalimat puitis di pojok kanan bawah Bab 2 & Bab 3
const stampLines = ['ordinary days,', 'laughter we keep'];
const bab3StampLines = ['into the dark,', 'still laughing'];
// Daftar 6 kartu foto horizontal Bab 3 beserta catatan di sisi belakang (saat hover)
const bab3CardsData = [
    {
        id: 'c1',
        cls: 'c1',
        src: '/foto-1.jpg',
        ratio: '16 / 10',
        note: 'Lorong kelas jam istirahat, tawa yang selalu bikin lupa waktu.'
    },
    {
        id: 'c2',
        cls: 'c2',
        src: '/foto-5.jpg',
        ratio: '3 / 4',
        note: 'Gerbang sekolah sore itu, langkah pelan sebelum pulang sendiri.'
    },
    {
        id: 'c3',
        cls: 'c3',
        src: '/foto-4.jpg',
        ratio: '4 / 3',
        note: 'Meja kayu penuh coretan, tempat obrolan receh tak ada habisnya.'
    },
    {
        id: 'c4',
        cls: 'c4',
        src: '/foto-2.jpg',
        ratio: '16 / 9',
        note: 'Tangga belakang yang hangat, duduk lama sambil menunggu hujan.'
    },
    {
        id: 'c5',
        cls: 'c5',
        src: '/foto-3.jpg',
        ratio: '4 / 3',
        note: 'Tengah lapangan siang terik, tetap kumpul demi satu cerita lucu.'
    },
    {
        id: 'c6',
        cls: 'c6',
        src: '/foto-3.jpg',
        ratio: '16 / 10',
        note: 'Sore terakhir di halaman, semua masih tertawa seperti biasa.'
    }
];
// ============================================================================
// SECTION: STATE & KONTROL PEMUTAR VIDEO STACKED CARDS (BAB 4)
// ============================================================================
const bab4Videos = bab4VideoList;
const videoStates = reactive(Object.fromEntries(bab4Videos.map((v) => [
    v.id,
    { isPlaying: false, currentTime: 0, duration: 0, controlsVisible: false, isScrubbing: false }
])));
const fullscreenVideoId = ref(null);
const thankYouFireworksEl = ref(null);
const videoElMap = new Map();
const playerElMap = new Map();
const videoIdleTimers = new Map();
// Menyimpan referensi elemen DOM <video>
const setVideoEl = (id, el) => {
    if (el instanceof HTMLVideoElement)
        videoElMap.set(id, el);
    else
        videoElMap.delete(id);
};
// Menyimpan referensi elemen wrapper .vcard-player (untuk fullscreen)
const setPlayerEl = (id, el) => {
    if (el instanceof HTMLElement)
        playerElMap.set(id, el);
    else
        playerElMap.delete(id);
};
// Membatalkan timer auto-hide kontrol video
const clearVideoIdleTimer = (id) => {
    const timer = videoIdleTimers.get(id);
    if (timer !== undefined) {
        window.clearTimeout(timer);
        videoIdleTimers.delete(id);
    }
};
// Menyembunyikan kontrol video otomatis setelah kursor diam selama 4 detik
const scheduleVideoIdleHide = (id) => {
    clearVideoIdleTimer(id);
    const st = videoStates[id];
    if (!st || st.isScrubbing)
        return;
    const timer = window.setTimeout(() => {
        videoIdleTimers.delete(id);
        if (!st.isScrubbing) {
            st.controlsVisible = false;
        }
    }, 4000);
    videoIdleTimers.set(id, timer);
};
// Memunculkan kontrol saat kursor bergerak/hover di video yang sedang play/fullscreen
const revealVideoControls = (id) => {
    const st = videoStates[id];
    if (!st || (!st.isPlaying && fullscreenVideoId.value !== id))
        return;
    st.controlsVisible = true;
    scheduleVideoIdleHide(id);
};
// Menyembunyikan kontrol segera saat kursor keluar dari frame video
const hideVideoControlsOnLeave = (id) => {
    const st = videoStates[id];
    if (!st || st.isScrubbing || fullscreenVideoId.value === id)
        return;
    clearVideoIdleTimer(id);
    st.controlsVisible = false;
};
// Play/pause video (sekaligus menjeda video lain agar hanya 1 video berbunyi)
const toggleVideoPlay = (id) => {
    const vid = videoElMap.get(id);
    const st = videoStates[id];
    if (!vid || !st)
        return;
    if (vid.paused || vid.ended) {
        videoElMap.forEach((otherVid, otherId) => {
            if (otherId !== id && !otherVid.paused) {
                otherVid.pause();
            }
        });
        vid.muted = false;
        vid.volume = 1;
        vid.play().catch(() => { });
        revealVideoControls(id);
    }
    else {
        vid.pause();
        clearVideoIdleTimer(id);
        st.controlsVisible = true;
        scheduleVideoIdleHide(id);
    }
};
// Menyinkronkan status play/pause video dan meredupkan suara musik/ambience otomatis
const onVideoPlayState = (id, playing) => {
    const st = videoStates[id];
    if (!st)
        return;
    st.isPlaying = playing;
    if (playing) {
        const vid = videoElMap.get(id);
        if (vid) {
            vid.muted = false;
            vid.volume = 1;
        }
        scheduleVideoIdleHide(id);
    }
    syncNavbarMusicVolume();
};
// Mengisi total durasi video saat metadata selesai dimuat
const onVideoLoadedMeta = (id, e) => {
    const vid = e.target;
    const st = videoStates[id];
    if (st && Number.isFinite(vid.duration)) {
        st.duration = vid.duration;
    }
};
// Memperbarui posisi waktu berjalan pada slider scrub video
const onVideoTimeUpdate = (id, e) => {
    const vid = e.target;
    const st = videoStates[id];
    if (!st || st.isScrubbing)
        return;
    st.currentTime = vid.currentTime;
    if (Number.isFinite(vid.duration) && vid.duration > 0) {
        st.duration = vid.duration;
    }
};
// Menghitung persentase posisi slider durasi video (0-100%)
const getVideoProgressPct = (id) => {
    const st = videoStates[id];
    if (!st || !st.duration)
        return 0;
    return Math.max(0, Math.min(100, (st.currentTime / st.duration) * 100));
};
// Mengubah posisi waktu video berdasarkan posisi klik/seret pointer pada slider
const seekVideoFromPointer = (id, e) => {
    const track = e.currentTarget;
    const vid = videoElMap.get(id);
    const st = videoStates[id];
    if (!track || !vid || !st)
        return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0)
        return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : st.duration;
    if (dur > 0) {
        const nextTime = ratio * dur;
        vid.currentTime = nextTime;
        st.currentTime = nextTime;
    }
};
// Memulai sesi geser durasi video (mengabaikan klik kanan mouse)
const startVideoScrub = (id, e) => {
    if (e.pointerType === 'mouse' && e.button !== 0)
        return;
    const track = e.currentTarget;
    const st = videoStates[id];
    if (!track || !st)
        return;
    e.stopPropagation();
    track.setPointerCapture(e.pointerId);
    st.isScrubbing = true;
    st.controlsVisible = true;
    clearVideoIdleTimer(id);
    seekVideoFromPointer(id, e);
};
// Melanjutkan geser durasi selama pointer masih ditekan
const moveVideoScrub = (id, e) => {
    const st = videoStates[id];
    if (!st || !st.isScrubbing)
        return;
    e.stopPropagation();
    seekVideoFromPointer(id, e);
};
// Mengakhiri sesi geser durasi video dan melepaskan pointer capture
const endVideoScrub = (id, e) => {
    const track = e.currentTarget;
    const st = videoStates[id];
    if (!st || !st.isScrubbing)
        return;
    e.stopPropagation();
    if (track?.hasPointerCapture(e.pointerId)) {
        track.releasePointerCapture(e.pointerId);
    }
    st.isScrubbing = false;
    scheduleVideoIdleHide(id);
};
// Masuk atau keluar dari mode layar penuh pemutar video
const toggleVideoFullscreen = (id) => {
    const player = playerElMap.get(id);
    if (!player)
        return;
    if (document.fullscreenElement === player) {
        document.exitFullscreen?.().catch(() => { });
    }
    else {
        player.requestFullscreen?.().catch(() => { });
    }
    revealVideoControls(id);
};
// Melacak perubahan fullscreen DOM supaya ikon & cursor sinkron
const handleFullscreenChange = () => {
    const fsEl = document.fullscreenElement;
    let activeId = null;
    if (fsEl) {
        playerElMap.forEach((el, id) => {
            if (el === fsEl)
                activeId = id;
        });
    }
    fullscreenVideoId.value = activeId;
    if (activeId) {
        revealVideoControls(activeId);
    }
};
// Mengubah detik angka menjadi format m:ss (contoh 1:05)
const formatVideoTime = (sec) => {
    if (!Number.isFinite(sec) || sec <= 0)
        return '0:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
};
// ============================================================================
// SECTION: ENGINE AUDIO (AMBIENCE PICTURES & MUSIK NAVBAR)
// ============================================================================
const isAmbiencePlaying = ref(false);
let ambienceEl = null;
let audioEl = null;
let closeDelayTimer = null;
// Mengatur keseimbangan volume otomatis (video 100% -> musik/ambience 6%; ambience aktif -> musik 10%, ambience 100%)
const syncNavbarMusicVolume = (immediate = false) => {
    const hasPlayingVideo = Object.values(videoStates).some((s) => s.isPlaying);
    const targetMusicVol = hasPlayingVideo ? 0.06 : isAmbiencePlaying.value ? 0.1 : 1;
    const targetAmbienceVol = hasPlayingVideo ? 0.06 : 1;
    if (audioEl) {
        gsap.killTweensOf(audioEl);
        if (immediate) {
            audioEl.volume = targetMusicVol;
        }
        else {
            gsap.to(audioEl, {
                volume: targetMusicVol,
                duration: hasPlayingVideo ? 0.35 : 0.45,
                ease: 'power2.out',
                overwrite: 'auto'
            });
        }
    }
    if (ambienceEl) {
        gsap.killTweensOf(ambienceEl);
        if (immediate) {
            ambienceEl.volume = targetAmbienceVol;
        }
        else {
            gsap.to(ambienceEl, {
                volume: targetAmbienceVol,
                duration: hasPlayingVideo ? 0.35 : 0.45,
                ease: 'power2.out',
                overwrite: 'auto'
            });
        }
    }
};
// Putar atau jeda suara ambience di bagian Pictures
const toggleAmbience = () => {
    isAmbiencePlaying.value = !isAmbiencePlaying.value;
    const src = ambienceSources[0];
    if (!src) {
        syncNavbarMusicVolume();
        return;
    }
    if (isAmbiencePlaying.value) {
        if (!ambienceEl) {
            ambienceEl = new Audio(src);
            ambienceEl.onended = () => {
                isAmbiencePlaying.value = false;
                syncNavbarMusicVolume();
            };
        }
        syncNavbarMusicVolume(true);
        ambienceEl.play().catch(() => { });
    }
    else if (ambienceEl) {
        ambienceEl.pause();
        syncNavbarMusicVolume();
    }
};
// Menghentikan audio musik navbar
const stopAudioEngine = () => {
    if (audioEl) {
        audioEl.pause();
        audioEl.onended = null;
    }
};
// Memilih lagu berikutnya atau acak sesuai mode shuffle
const pickNextTrack = (list, currentId, dir = 1) => {
    if (list.length === 0)
        return null;
    if (list.length === 1)
        return list[0];
    if (isShuffle.value) {
        const candidates = list.filter((t) => t.id !== currentId);
        return candidates[Math.floor(Math.random() * candidates.length)];
    }
    const idx = list.findIndex((t) => t.id === currentId);
    const nextIdx = idx === -1 ? 0 : (idx + dir + list.length) % list.length;
    return list[nextIdx];
};
// Lanjut otomatis ke track berikutnya saat lagu berakhir
const advanceNextTrack = (current) => {
    if (!isPlaying.value)
        return;
    const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks;
    if (list.length <= 1) {
        startTrackAudio(current);
        return;
    }
    const nextTrack = pickNextTrack(list, current.id, 1);
    if (!nextTrack)
        return;
    currentTrackId.value = nextTrack.id;
    startTrackAudio(nextTrack);
};
// Memulai pemutaran audio musik dari track yang dipilih
const startTrackAudio = (track) => {
    stopAudioEngine();
    if (!audioEl) {
        audioEl = new Audio();
    }
    const targetHref = new URL(track.src, window.location.href).href;
    if (audioEl.src !== targetHref) {
        audioEl.src = track.src;
    }
    else {
        audioEl.currentTime = 0;
    }
    audioEl.onended = () => advanceNextTrack(track);
    syncNavbarMusicVolume(true);
    audioEl.play().catch(() => { });
};
// Tombol play/pause per baris track musik
const toggleTrackPlay = (track) => {
    if (currentTrackId.value === track.id) {
        if (isPlaying.value) {
            isPlaying.value = false;
            stopAudioEngine();
        }
        else {
            isPlaying.value = true;
            startTrackAudio(track);
        }
        return;
    }
    currentTrackId.value = track.id;
    isPlaying.value = true;
    startTrackAudio(track);
};
// Lompat ke lagu sebelumnya/berikutnya
const skipTrack = (dir) => {
    const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks;
    const next = pickNextTrack(list, currentTrackId.value, dir);
    if (!next)
        return;
    currentTrackId.value = next.id;
    isPlaying.value = true;
    startTrackAudio(next);
};
// Membuka/menutup jendela daftar musik dari island navbar
const toggleMusicPopover = () => {
    if (!isIsland.value)
        return;
    isMusicOpen.value = !isMusicOpen.value;
};
// Membatalkan timer tutup otomatis pop-over musik saat kursor masuk kembali
const cancelAutoClose = () => {
    if (closeDelayTimer !== null) {
        window.clearTimeout(closeDelayTimer);
        closeDelayTimer = null;
    }
};
// Menutup pop-over musik otomatis setelah jeda 220ms saat kursor keluar
const scheduleAutoClose = () => {
    cancelAutoClose();
    closeDelayTimer = window.setTimeout(() => {
        isMusicOpen.value = false;
    }, 220);
};
// ============================================================================
// SECTION: DATA STORY CLUSTER, NAVIGASI NAVBAR, & SKALA VIEWPORT AMAN
// ============================================================================
// Membangun seluruh data morph 3D pigura Our Stories
const storyClusterList = storyClusters.map((c) => ({
    clusterId: c.clusterId,
    cx: c.cx,
    cy: c.cy,
    piguras: c.piguras.map((p) => buildPiguraData(p))
}));
const hoverCleanups = [];
// Tutup jendela musik dengan tombol Escape
const handleKeyDown = (e) => {
    if (e.key === 'Escape' && isMusicOpen.value) {
        isMusicOpen.value = false;
    }
};
let smoother = null;
let ctx;
let lastScrollY = 0;
let downStartTime = null;
// Mengatur transformasi navbar full -> floating pill island & auto-hide saat scroll turun 5 detik
const handleScroll = (currentY) => {
    const nextIsland = currentY > 30;
    if (!nextIsland && isMusicOpen.value) {
        isMusicOpen.value = false;
    }
    isIsland.value = nextIsland;
    if (currentY <= 30) {
        isHidden.value = false;
        downStartTime = null;
        lastScrollY = currentY;
        return;
    }
    if (currentY > lastScrollY + 1) {
        // Scrolling down
        if (downStartTime === null) {
            downStartTime = Date.now();
        }
        else if (Date.now() - downStartTime >= 5000) {
            isHidden.value = true;
            isMusicOpen.value = false;
        }
    }
    else if (currentY < lastScrollY - 2) {
        // Scrolling up even a little bit
        isHidden.value = false;
        downStartTime = null;
    }
    lastScrollY = currentY;
};
// Scroll kembali ke paling atas (#hero)
const scrollToTop = () => {
    if (smoother) {
        smoother.scrollTo(0, true);
    }
    else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};
// Scroll langsung ke Pictures (#bab2), melewati #intro
const scrollToPictures = () => {
    if (smoother) {
        smoother.scrollTo('#bab2', true, 'top top');
    }
    else {
        document.querySelector('#bab2')?.scrollIntoView({ behavior: 'smooth' });
    }
};
// Scroll menuju Our Stories (#stories)
const scrollToStories = () => {
    if (smoother) {
        smoother.scrollTo('#stories', true, 'top top');
    }
    else {
        document.querySelector('#stories')?.scrollIntoView({ behavior: 'smooth' });
    }
};
// Scroll menuju Our Member (#bab5)
const scrollToMember = () => {
    if (smoother) {
        smoother.scrollTo('#bab5', true, 'top top');
    }
    else {
        document.querySelector('#bab5')?.scrollIntoView({ behavior: 'smooth' });
    }
};
// Patokan viewport CSS asli laptop desain (1900x914 fisik @ 125% Windows DPI = 1520x731 CSS px, rasio 2.08:1)
const REF_STAGE_W = 1520;
const REF_STAGE_H = 731;
const getViewportWidth = () => document.documentElement.clientWidth || window.innerWidth;
const getUiScale = () => Math.min(getViewportWidth() / REF_STAGE_W, window.innerHeight / REF_STAGE_H);
// ============================================================================
// SECTION: LIFECYCLE ONMOUNTED (PELINDUNG DOM, SCROLLSMOOTHER, & TIMELINE GSAP)
// ============================================================================
onMounted(() => {
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    let removeRefreshInitListener = null;
    let resizeRafId = null;
    const syncRootViewportVars = () => {
        const vw = getViewportWidth();
        const vh = window.innerHeight;
        const rootStyle = document.documentElement.style;
        rootStyle.setProperty('--vw', `${vw}px`);
        rootStyle.setProperty('--vh', `${vh}px`);
    };
    // Ambil warna cerah & gelap proyek langsung dari elemen proyek tanpa menulis kode warna baru
    const bodyStyles = window.getComputedStyle(document.body);
    const cardShadeEl = document.querySelector('.card-shade');
    const lightSectionBg = bodyStyles.backgroundColor;
    const darkSectionBg = cardShadeEl ? window.getComputedStyle(cardShadeEl).backgroundColor : bodyStyles.color;
    document.documentElement.style.setProperty('--surface-light', lightSectionBg);
    document.documentElement.style.setProperty('--surface-dark', darkSectionBg);
    let onLiveResizeSync = syncRootViewportVars;
    const handleWindowResize = () => {
        if (resizeRafId !== null)
            return;
        resizeRafId = window.requestAnimationFrame(() => {
            resizeRafId = null;
            onLiveResizeSync();
        });
    };
    syncRootViewportVars();
    window.addEventListener('resize', handleWindowResize, { passive: true });
    // Pelindung global UI & media (teks anti-blok kecuali form/input; media/SVG anti klik-kanan & drag; otomatis berlaku untuk elemen baru)
    const MEDIA_GUARD_SELECTOR = 'img, video, picture, canvas, svg, .ph, .card, .vcard, .vcard-player, .track-cover, .nav-disc-wrap, #hero, .stories-viewport, .c-pigura-group, .c-pigura-exit, [data-media-guard]';
    const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"], [contenteditable=""], [data-allow-select]';
    const resolveGuardEl = (target) => {
        if (target instanceof Element)
            return target;
        if (target instanceof Node)
            return target.parentElement;
        return null;
    };
    const MEDIA_NOINDEX_SELECTOR = 'img, video, picture, canvas, svg, .c-pigura-group, [data-media-guard]';
    const applyMediaAttrs = (node) => {
        if (node.matches('img, video, picture, canvas, svg')) {
            if (node.getAttribute('draggable') !== 'true')
                node.setAttribute('draggable', 'false');
        }
        if (node.matches(MEDIA_NOINDEX_SELECTOR)) {
            if (!node.hasAttribute('data-nosnippet'))
                node.setAttribute('data-nosnippet', '');
            if (!node.hasAttribute('data-media-noindex'))
                node.setAttribute('data-media-noindex', 'true');
        }
        if (node.tagName === 'IMG' && !node.hasAttribute('referrerpolicy')) {
            node.setAttribute('referrerpolicy', 'no-referrer');
        }
        if (node.tagName === 'VIDEO') {
            if (!node.hasAttribute('controlslist'))
                node.setAttribute('controlslist', 'nodownload noremoteplayback');
            if (!node.hasAttribute('disablepictureinpicture'))
                node.setAttribute('disablepictureinpicture', '');
            if (!node.hasAttribute('disableremoteplayback'))
                node.setAttribute('disableremoteplayback', '');
        }
    };
    const lockMediaDragAttrs = (root) => {
        if (root instanceof Element)
            applyMediaAttrs(root);
        root.querySelectorAll(MEDIA_NOINDEX_SELECTOR).forEach(applyMediaAttrs);
    };
    lockMediaDragAttrs(document.body);
    const mediaGuardObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
            for (const added of m.addedNodes) {
                if (added instanceof Element)
                    lockMediaDragAttrs(added);
            }
        }
    });
    mediaGuardObserver.observe(document.body, { childList: true, subtree: true });
    const onGuardContextMenu = (e) => {
        const el = resolveGuardEl(e.target);
        if (!el || el.closest(EDITABLE_SELECTOR))
            return;
        if (el.closest(MEDIA_GUARD_SELECTOR))
            e.preventDefault();
    };
    const onGuardDragStart = (e) => {
        const el = resolveGuardEl(e.target);
        if (!el || el.closest(EDITABLE_SELECTOR) || el.closest('[draggable="true"]'))
            return;
        e.preventDefault();
    };
    const onGuardSelectStart = (e) => {
        const el = resolveGuardEl(e.target);
        if (!el || el.closest(EDITABLE_SELECTOR))
            return;
        e.preventDefault();
    };
    document.addEventListener('contextmenu', onGuardContextMenu, true);
    document.addEventListener('dragstart', onGuardDragStart, true);
    document.addEventListener('selectstart', onGuardSelectStart, true);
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
        gsap.set('#hero .hero-copy', { transformOrigin: '50% 0%', force3D: true });
        gsap.to('#hero .hero-copy', { opacity: 0, scale: .48, ease: 'none', force3D: true,
            scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('#hero .scroll', { opacity: 0, y: () => -60 * getUiScale(), ease: 'none',
            scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
        ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: '+=100%', pin: true, pinSpacing: false });
        // ============================================================================
        // SECTION: ANIMASI HALAMAN INTRO ("Hey everyone.") SEBELUM SEE ALL
        // ============================================================================
        // Scrub dua arah mulus: masuk dengan efek ketik & blur foto, serta mundur halus saat scroll ke atas
        const reduceIntroMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        gsap.set('.intro-hi-ch', { opacity: 0 });
        gsap.set('.intro-desc-ch', { opacity: 0 });
        introStackPhotos.forEach((p, idx) => {
            gsap.set('#' + p.id, {
                opacity: 0,
                x: reduceIntroMotion ? 0 : (idx % 2 === 0 ? -40 : 40) * getUiScale(),
                y: reduceIntroMotion ? 0 : (24 + idx * 9) * getUiScale(),
                scale: reduceIntroMotion ? 1 : 0.86,
                rotate: p.tilt + (idx % 2 === 0 ? -4 : 4),
                filter: reduceIntroMotion ? 'blur(0px)' : 'blur(14px)'
            });
        });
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
            introInTl.to('#' + p.id, {
                opacity: 1,
                x: 0,
                y: 0,
                scale: 1,
                rotate: p.tilt,
                filter: 'blur(0px)',
                duration: 0.44,
                ease: 'power2.out'
            }, 0.16 + idx * 0.13);
        });
        const introExits = [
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
                    start: 'top 85%',
                    end: 'top 40%',
                    scrub: true,
                    invalidateOnRefresh: true
                }
            });
        });
        gsap.fromTo('#bab2', { yPercent: 0 }, { yPercent: 0, ease: 'none' });
        // ============================================================================
        // SECTION: ANIMASI BAB 2 ("SEE ALL" & 7 FOTO BERANTAKAN + AMBIENCE)
        // ============================================================================
        // Judul SEE ALL muncul halus lalu meredup saat ke-7 foto masuk bergiliran ke layar
        gsap.set('.title2-wrap', { xPercent: -50, yPercent: -50 });
        gsap.fromTo('.title2-wrap', { opacity: 0, scale: .82, y: () => 40 * getUiScale(), filter: 'blur(10px)' }, { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out',
            scrollTrigger: { trigger: '#bab2', start: 'top 80%', end: 'top 10%', scrub: 1, invalidateOnRefresh: true } });
        const order = [1, 2, 3, 4, 5, 6, 8], tilts = { 1: 0, 2: -1, 3: 1, 4: 0, 5: 0, 6: 0, 8: 0 };
        const enterFrom = {
            1: { opacity: 0, y: () => -70 * getUiScale(), scale: .72, filter: 'blur(12px)' },
            2: { opacity: 0, x: () => -140 * getUiScale(), y: () => 30 * getUiScale(), rotate: -6, scale: .85, filter: 'blur(12px)' },
            3: { opacity: 0, x: () => 140 * getUiScale(), y: () => 30 * getUiScale(), rotate: 6, scale: .85, filter: 'blur(12px)' },
            4: { opacity: 0, y: () => 130 * getUiScale(), scale: .78, filter: 'blur(12px)' },
            5: { opacity: 0, x: () => 90 * getUiScale(), y: () => 50 * getUiScale(), scale: .55, rotate: 5, filter: 'blur(12px)' },
            6: { opacity: 0, x: () => -100 * getUiScale(), y: () => 100 * getUiScale(), scale: .75, rotate: -4, filter: 'blur(12px)' },
            8: { opacity: 0, scale: .55, y: () => 40 * getUiScale(), filter: 'blur(16px)' }
        };
        const tl2 = gsap.timeline({ scrollTrigger: { trigger: '#bab2', start: 'top top', end: () => '+=' + Math.round(4.6 * REF_STAGE_H * getUiScale()), scrub: 1, pin: true, invalidateOnRefresh: true } });
        tl2.to({}, { duration: .8 });
        tl2.to('#title2', { opacity: 0, scale: .6, filter: 'blur(14px)', duration: 1.4, ease: 'power3.in', immediateRender: false });
        tl2.to({}, { duration: .6 });
        gsap.set('.bab2 .stamp .ch', { opacity: 0 });
        order.forEach((n, idx) => {
            tl2.fromTo('#p' + n, enterFrom[n], { opacity: 1, x: 0, y: 0, scale: 1, rotate: tilts[n], filter: 'blur(0px)', duration: 1, ease: 'power3.out' });
            if (idx === order.length - 1) {
                tl2.to('.bab2 .stamp', { opacity: 1, duration: .1,
                    onStart: () => { gsap.fromTo('.bab2 .stamp .ch', { opacity: 0 }, { opacity: 1, stagger: .03, duration: .02, ease: 'none', overwrite: true }); },
                    onReverseComplete: () => { gsap.set('.bab2 .stamp .ch', { opacity: 0 }); }
                }, '<');
                // Parallax lag GSAP: tombol sound kiri menyusul lebih telat di belakang foto terakhir (#p8)
                tl2.fromTo('.speaker-icon', { opacity: 0, x: () => -18 * getUiScale(), y: () => 56 * getUiScale(), scale: .86, force3D: true }, { opacity: 1, x: 0, y: 0, scale: 1, duration: 1.05, ease: 'power2.out', force3D: true }, '<+=0.42');
            }
            tl2.to({}, { duration: .45 });
        });
        // Transisi keluar Bab 2 menuju Bab 3: foto menggulung keluar parallax + perubahan background cerah -> gelap
        const exitRolls = [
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
                scrollTrigger: { trigger: '#bab3', start: 'top 95%', end: 'top 20%', scrub: true, invalidateOnRefresh: true }
            });
        });
        gsap.fromTo('body, #smooth-wrapper, #bab2', { backgroundColor: '#f7f2e9' }, { backgroundColor: '#17140f', ease: 'none',
            scrollTrigger: { trigger: '#bab3', start: 'top 80%', end: 'top 20%', scrub: true } });
        gsap.to('body, #smooth-wrapper, #bab2', { backgroundColor: '#f7f2e9', ease: 'none', immediateRender: false,
            scrollTrigger: { trigger: '#stories', start: 'top 80%', end: 'top 20%', scrub: true } });
        // ============================================================================
        // SECTION: ANIMASI BAB 3 (GALERI HORIZONTAL 3D + HOVER FLIP KERTAS FOTO)
        // ============================================================================
        // Scroll horizontal #track dengan perspektif 3D dan rotasi bolak-balik kartu kertas foto
        const track = document.querySelector('#track');
        if (track) {
            const getScrollDist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
            const bab3Cards = Array.from(document.querySelectorAll('#bab3 .card'));
            const card3dList = bab3Cards
                .map((card) => ({ card, el: card.querySelector('.card-3d') }))
                .filter((item) => item.el !== null);
            card3dList.forEach(({ el }) => gsap.set(el, { transformOrigin: 'center center', transformPerspective: 1200, force3D: true }));
            const updateCards3D = () => {
                const vw = getViewportWidth();
                const half = vw * 0.5;
                const span = Math.min(vw, REF_STAGE_W * getUiScale()) * 0.65;
                card3dList.forEach(({ card, el }) => {
                    const rect = card.getBoundingClientRect();
                    const center = rect.left + rect.width * 0.5;
                    const t = gsap.utils.clamp(-1, 1, (center - half) / span);
                    gsap.set(el, {
                        rotateY: 8 * t,
                        scale: 1 - 0.04 * Math.abs(t),
                        transformPerspective: 1200,
                        force3D: true
                    });
                });
            };
            gsap.to(track, { x: () => -getScrollDist(), ease: 'none', force3D: true,
                onUpdate: updateCards3D,
                scrollTrigger: { trigger: '#bab3', start: 'top top', end: () => '+=' + getScrollDist(), scrub: true, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
                    onEnter: updateCards3D,
                    onEnterBack: updateCards3D,
                    onRefresh: updateCards3D
                } });
            gsap.fromTo('#bab3 .card-enter', { y: () => 80 * getUiScale(), scale: .92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, stagger: .06, ease: 'none', force3D: true,
                scrollTrigger: { trigger: '#bab3', start: 'top 90%', end: 'top 25%', scrub: true, invalidateOnRefresh: true } });
            // Hover 60fps GSAP: efek suram + zoom dulu, lalu berputar 3D campuran kanan/kiri/sudut ke sisi belakang polosan putih
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const flipVariants = [
                { dirY: 1, midX: 11, midZ: 4 },
                { dirY: -1, midX: -12, midZ: -4 },
                { dirY: 1, midX: -14, midZ: -5 },
                { dirY: -1, midX: 13, midZ: 4 },
                { dirY: 1, midX: 9, midZ: -4 },
                { dirY: -1, midX: -10, midZ: 5 }
            ];
            bab3Cards.forEach((card, idx) => {
                const flipEl = card.querySelector('.card-flip');
                const frontEl = card.querySelector('.card-front');
                const backEl = card.querySelector('.card-back');
                const imgEl = card.querySelector('.card-front img');
                const shadeEl = card.querySelector('.card-shade');
                if (!flipEl || !frontEl || !backEl || !imgEl || !shadeEl)
                    return;
                gsap.set(flipEl, { transformOrigin: 'center center', transformPerspective: 1200, transformStyle: 'preserve-3d', force3D: true });
                gsap.set(shadeEl, { opacity: 0, force3D: true });
                gsap.set(imgEl, { scale: 1, transformOrigin: 'center center', force3D: true });
                if (reduceMotion)
                    gsap.set(backEl, { opacity: 0 });
                let activeVariant = flipVariants[idx % flipVariants.length];
                let lastVariantIdx = idx % flipVariants.length;
                const buildHoverTl = (variant) => {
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
            const cardExitOffsets = {
                0: -260, // c1 (16:10)
                1: -300, // c2 (3:4)
                2: -280, // c3 (4:3)
                3: -240, // c4 (16:9)
                4: -275, // c5 (4:3)
                5: -265 // c6 (16:10)
            };
            bab3Cards.forEach((card, idx) => {
                const exitEl = card.querySelector('.card-exit');
                if (!exitEl)
                    return;
                gsap.fromTo(exitEl, { y: 0, opacity: 1 }, {
                    y: () => (cardExitOffsets[idx] ?? -270) * getUiScale(),
                    opacity: 0,
                    ease: 'none',
                    force3D: true,
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: '#stories',
                        start: 'top 95%',
                        endTrigger: '.stories-stage',
                        end: 'top 15%',
                        scrub: true,
                        invalidateOnRefresh: true
                    }
                });
            });
            const bab3Stamp = document.querySelector('#bab3 .stamp');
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
                gsap.fromTo(bab3Stamp, { y: 0, opacity: 1 }, {
                    y: () => -320 * getUiScale(),
                    opacity: 0,
                    ease: 'none',
                    force3D: true,
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: '#stories',
                        start: 'top 95%',
                        endTrigger: '.stories-stage',
                        end: 'top 15%',
                        scrub: true,
                        invalidateOnRefresh: true
                    }
                });
            }
            updateCards3D();
        }
        // ============================================================================
        // SECTION: ANIMASI OUR STORIES (OUR STORIES MORPH -> PESAWAT -> 7 PIGURA 3D)
        // ============================================================================
        // Animasi DrawSVG judul, morph huruf S menjadi pesawat kertas, lintasan MotionPath, dan 23 frame pigura
        const storyTrackEl = document.querySelector('#storiesTrack');
        const storyTrackDashedEl = document.querySelector('#storiesTrackDashed');
        const storyTrailMaskEl = document.querySelector('#storiesTrailMaskPath');
        const storyPlaneEl = document.querySelector('#storiesPlane');
        const storyBridgeEl = document.querySelector('#storyMorphBridge');
        const storiesSWrapEl = document.querySelector('#storiesSWrap');
        const sMaskPreRectEl = document.querySelector('#sMaskPreRect');
        const sBridgeMaskPathEl = document.querySelector('#sBridgeMaskPath');
        const storyIntroWrapEl = document.querySelector('#storiesTitleGroup .story-intro-wrap');
        const storyExitWrapEl = document.querySelector('#storiesTitleGroup .story-exit-wrap');
        const storyIntroStrokeEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-intro-stroke'));
        const storyIntroFillEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-intro-fill'));
        const storyExitFillEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-exit-fill'));
        const storyExitLetterGroups = Array.from(document.querySelectorAll('#storiesTitleGroup .story-exit-letter'));
        const storyExitLetterEls = storyExitLetterGroups.map((g) => Array.from(g.querySelectorAll('.story-exit-branch')));
        const sEraseTopEl = document.querySelector('#sEraseTop');
        const sEraseMidEl = document.querySelector('#sEraseMid');
        const sEraseBotEl = document.querySelector('#sEraseBot');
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
            const samples = [];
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
                    if (s.p < minP)
                        return;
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
                if (s.p > checkpointProgress[0])
                    return;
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
            const measurePathLength = (el, fallback) => {
                if (!el)
                    return fallback;
                try {
                    const len = el.getTotalLength();
                    return Number.isFinite(len) && len > 1 ? len : fallback;
                }
                catch {
                    return fallback;
                }
            };
            const bridgeTotalLen = measurePathLength(sBridgeMaskPathEl, 188.648 + p_ov * totalLen);
            const bridgeHeadP = Math.max(0, Math.min(1, (bridgeTotalLen - p_ov * totalLen) / bridgeTotalLen));
            const trailMaskEl = document.querySelector('#trailDashMask');
            const trailMaskLen = measurePathLength(storyTrailMaskEl, totalLen);
            const pathRangeCache = new WeakMap();
            const setPathRange = (el, total, startP, endP) => {
                if (!el || total <= 0)
                    return;
                const clampedStart = Math.max(0, Math.min(1, startP));
                const clampedEnd = Math.max(clampedStart, Math.min(1, endP));
                const startLen = clampedStart * total;
                const segLen = Math.max(0, (clampedEnd - clampedStart) * total);
                const gap = total + 20;
                const segStr = segLen.toFixed(2);
                const offVal = segLen > 0 ? -startLen : -startLen + 0.001;
                const offStr = offVal.toFixed(2);
                const key = `${segStr}|${offStr}`;
                if (pathRangeCache.get(el) === key)
                    return;
                pathRangeCache.set(el, key);
                el.style.strokeDasharray = `${segStr}px,${gap.toFixed(2)}px`;
                el.style.strokeDashoffset = `${offStr}px`;
            };
            const visOpacityCache = new WeakMap();
            const setElVisOpacity = (el, shown) => {
                if (!el || visOpacityCache.get(el) === shown)
                    return;
                visOpacityCache.set(el, shown);
                const style = el.style;
                style.opacity = shown ? '1' : '0';
                style.visibility = shown ? 'visible' : 'hidden';
            };
            const visibilityCache = new WeakMap();
            const setElVisibility = (el, visible) => {
                if (!el || visibilityCache.get(el) === visible)
                    return;
                visibilityCache.set(el, visible);
                el.style.visibility = visible ? 'visible' : 'hidden';
            };
            let lastMaskBboxKey = '';
            const updateTrailMaskBounds = (startP, endP) => {
                if (!trailMaskEl)
                    return;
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
                    if (s.x < minX)
                        minX = s.x;
                    if (s.y < minY)
                        minY = s.y;
                    if (s.x > maxX)
                        maxX = s.x;
                    if (s.y > maxY)
                        maxY = s.y;
                }
                if (minX === Infinity)
                    return;
                const qx = Math.floor((minX - 40) / 64) * 64;
                const qy = Math.floor((minY - 40) / 64) * 64;
                const qx2 = Math.ceil((maxX + 40) / 64) * 64;
                const qy2 = Math.ceil((maxY + 40) / 64) * 64;
                const qw = Math.max(64, qx2 - qx);
                const qh = Math.max(64, qy2 - qy);
                const key = `${qx}|${qy}|${qw}|${qh}`;
                if (key === lastMaskBboxKey)
                    return;
                lastMaskBboxKey = key;
                trailMaskEl.setAttribute('x', String(qx));
                trailMaskEl.setAttribute('y', String(qy));
                trailMaskEl.setAttribute('width', String(qw));
                trailMaskEl.setAttribute('height', String(qh));
            };
            // Initial clean state (restored identically on scrub back to 0 without onLeaveBack snap)
            if (sMaskPreRectEl)
                gsap.set(sMaskPreRectEl, { opacity: 1 });
            setPathRange(sBridgeMaskPathEl, bridgeTotalLen, 0, 1);
            setElVisOpacity(storiesSWrapEl, true);
            if (storyIntroWrapEl)
                gsap.set(storyIntroWrapEl, { opacity: 1 });
            if (storyExitWrapEl)
                gsap.set(storyExitWrapEl, { opacity: 0 });
            gsap.set(storyIntroStrokeEls, { drawSVG: '0% 0%', opacity: 0 });
            gsap.set(storyIntroFillEls, { opacity: 0 });
            gsap.set(storyExitFillEls, { opacity: 1 });
            storyExitLetterEls.forEach((branches) => {
                gsap.set(branches, { drawSVG: '0% 100%', opacity: 1 });
            });
            if (sEraseTopEl)
                gsap.set(sEraseTopEl, { drawSVG: '0% 100%', opacity: 1 });
            if (sEraseMidEl)
                gsap.set(sEraseMidEl, { drawSVG: '0% 100%', opacity: 1 });
            if (sEraseBotEl)
                gsap.set(sEraseBotEl, { drawSVG: '0% 100%', opacity: 1 });
            if (storyBridgeEl)
                gsap.set(storyBridgeEl, { attr: { d: storyFinalS.morphOpen }, strokeWidth: 3 });
            setPathRange(storyTrackEl, totalLen, p_ov, p_ov);
            setElVisOpacity(storyTrackEl, false);
            setElVisOpacity(storyTrackDashedEl, false);
            setPathRange(storyTrailMaskEl, trailMaskLen, 0, 0);
            const clusterBundles = storyClusterList.map((cl) => {
                const wrapEl = document.querySelector(`#story-cluster-${cl.clusterId}`);
                const exitGroup = wrapEl?.querySelector('.story-cluster-exit');
                const groups = wrapEl ? Array.from(wrapEl.querySelectorAll('.c-pigura-group')) : [];
                const items = cl.piguras.map((pig, pi) => {
                    const group = groups[pi];
                    const baseEl = group?.querySelector('.c-pigura-base');
                    const edgeEl = group?.querySelector('.c-pigura-edge');
                    const detailEls = group ? Array.from(group.querySelectorAll('.c-pigura-detail')) : [];
                    const basePair = MorphSVGPlugin.normalizeStrings(planePathData, pig.rectD, {});
                    const itemPairs = pig.items.map((item) => MorphSVGPlugin.normalizeStrings(item.seedD, item.targetD, { shapeIndex: 0 }));
                    return { group, baseEl, edgeEl, detailEls, pig, basePair, itemPairs };
                });
                if (exitGroup)
                    gsap.set(exitGroup, { x: 0, y: 0, opacity: 1 });
                gsap.set(groups, { opacity: 0 });
                items.forEach(({ baseEl, edgeEl, detailEls, pig }) => {
                    if (baseEl)
                        gsap.set(baseEl, { attr: { d: planePathData }, stroke: '#2b2620', fill: '#f7f2e9', strokeWidth: 3.5, strokeOpacity: 1 });
                    if (edgeEl)
                        gsap.set(edgeEl, { opacity: 0 });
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
            const storiesStageEl = document.querySelector('.stories-stage');
            const storiesViewportEl = document.querySelector('.stories-viewport');
            const storiesDecorClipEl = document.querySelector('.stories-decor-clip');
            const svgEl = document.querySelector('.stories-svg');
            const storyDecorEl = document.querySelector('.stories-decor');
            const storyKincirWrapEl = document.querySelector('.stories-kincir-wrap');
            const storyKincirSpinEl = document.querySelector('.stories-kincir-spin');
            const storyKincirBlueWrapEl = document.querySelector('.stories-kincir-blue-wrap');
            const storyKincirBlueSpinEl = document.querySelector('.stories-kincir-blue-spin');
            const storyCaptionsEl = document.querySelector('.stories-captions');
            const reduceStoryMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            let cachedVh = window.innerHeight;
            let cachedStageW = 0;
            let cachedStageH = 0;
            let cachedDecorH = 0;
            let cachedWheelSize = 0;
            let cachedClipTopInStage = 0;
            const syncViewportLayout = () => {
                syncRootViewportVars();
                cachedVh = window.innerHeight;
                const uiScale = getUiScale();
                const isTall = cachedVh > REF_STAGE_H * uiScale + 4;
                storiesStageEl?.classList.toggle('is-tall-viewport', isTall);
                storiesViewportEl?.classList.toggle('is-tall-viewport', isTall);
                storiesDecorClipEl?.classList.toggle('is-tall-viewport', isTall);
                cachedStageW = storiesViewportEl?.clientWidth || REF_STAGE_W * uiScale;
                cachedStageH = storiesViewportEl?.clientHeight || REF_STAGE_H * uiScale;
                cachedDecorH = (cachedStageW * 3845) / 1200;
                cachedWheelSize = 0.45 * cachedStageW;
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
            if (storyKincirSpinEl) {
                gsap.set(storyKincirSpinEl, { transformOrigin: '50% 50%', rotation: 0, force3D: true });
            }
            const redSpinTween = storyKincirSpinEl
                ? gsap.to(storyKincirSpinEl, {
                    rotation: -360,
                    duration: 9,
                    ease: 'none',
                    repeat: -1,
                    paused: true,
                    force3D: true
                })
                : null;
            if (storyKincirBlueSpinEl) {
                gsap.set(storyKincirBlueSpinEl, { transformOrigin: '50% 50%', rotation: 0, force3D: true });
            }
            const blueSpinTween = storyKincirBlueSpinEl
                ? gsap.to(storyKincirBlueSpinEl, {
                    rotation: 360,
                    duration: 9,
                    ease: 'none',
                    repeat: -1,
                    paused: true,
                    force3D: true
                })
                : null;
            let isStoriesPinned = false;
            const setStoriesPinned = (pinned) => {
                if (pinned === isStoriesPinned)
                    return;
                isStoriesPinned = pinned;
                storiesStageEl?.classList.toggle('is-pinned', pinned);
            };
            const syncPinState = (self) => {
                const curY = self.scroll();
                setStoriesPinned(self.end > self.start && curY >= self.start && curY <= self.end);
            };
            let storiesPinSt = null;
            let storiesOuterSt = null;
            const kincirWheels = [
                { wrapEl: storyKincirWrapEl, tween: redSpinTween, topRatio: 0.3407, domVisible: null },
                { wrapEl: storyKincirBlueWrapEl, tween: blueSpinTween, topRatio: 0.7545, domVisible: null }
            ];
            const syncKincirPlayback = () => {
                if (!storiesOuterSt || !storiesPinSt || !storiesDecorClipEl || cachedStageH <= 0) {
                    if (reduceStoryMotion) {
                        if (redSpinTween && !redSpinTween.paused())
                            redSpinTween.pause();
                        if (blueSpinTween && !blueSpinTween.paused())
                            blueSpinTween.pause();
                    }
                    return;
                }
                const scrollY = storiesOuterSt.scroll();
                const pinStart = storiesPinSt.start;
                const pinEnd = storiesPinSt.end;
                const stageTop = scrollY < pinStart ? pinStart - scrollY : scrollY <= pinEnd ? 0 : pinEnd - scrollY;
                const clipTop = stageTop + cachedClipTopInStage;
                const clipBottom = clipTop + cachedStageH;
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
                        const wheelTop = clipTop + decorY + wheel.topRatio * cachedDecorH;
                        const wheelBottom = wheelTop + cachedWheelSize;
                        spinVisible = wheelBottom - padY > visTop && wheelTop + padY < visBottom;
                        domVisible = wheelBottom + domPad > visTop && wheelTop - domPad < visBottom;
                    }
                    if (wheel.wrapEl && wheel.domVisible !== domVisible) {
                        wheel.domVisible = domVisible;
                        wheel.wrapEl.style.visibility = domVisible ? 'visible' : 'hidden';
                    }
                    if (wheel.tween) {
                        const shouldPlay = !reduceStoryMotion && spinVisible;
                        if (shouldPlay && wheel.tween.paused())
                            wheel.tween.play();
                        else if (!shouldPlay && !wheel.tween.paused())
                            wheel.tween.pause();
                    }
                }
            };
            const storyCaptionMap = new Map();
            const captionSideById = new Map(storyCaptions.map((c) => [c.clusterId, c.side]));
            if (storyCaptionsEl) {
                gsap.set(storyCaptionsEl, { y: 0, force3D: true });
                storyCaptionsEl.querySelectorAll('.story-caption-slot').forEach((el) => {
                    const cid = Number(el.dataset.cluster);
                    const exitEl = el.querySelector('.story-caption-exit');
                    if (!Number.isNaN(cid)) {
                        storyCaptionMap.set(cid, { slot: el, exitEl, side: captionSideById.get(cid) ?? 'right' });
                    }
                    gsap.set(el, { opacity: 0, y: reduceStoryMotion ? 0 : 12 * getUiScale(), force3D: true });
                    if (exitEl)
                        gsap.set(exitEl, { x: 0, y: 0, opacity: 1, force3D: true });
                });
            }
            const stageLayers = [svgEl, storyDecorEl, storyCaptionsEl].filter((el) => el !== null);
            const getStageY = (svgY) => {
                if (!storiesViewportEl)
                    return 0;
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
            const clusterWindows = [];
            const captionWindows = [];
            const planeWindows = [];
            let seg0MorphStartT = Infinity;
            let seg0PlaneShown = false;
            let c7Exited = false;
            const syncStoryVisibility = (t) => {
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
                onUpdate: syncKincirPlayback,
                onEnter: syncKincirPlayback,
                onLeave: syncKincirPlayback,
                onEnterBack: syncKincirPlayback,
                onLeaveBack: syncKincirPlayback,
                onRefresh: syncKincirPlayback
            });
            storiesTl.to({}, { duration: 0.04 });
            if (storyExitWrapEl) {
                storiesTl.fromTo(storyExitWrapEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, 0.025);
            }
            if (storyIntroWrapEl) {
                storiesTl.fromTo(storyIntroWrapEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, 0.026);
            }
            storiesTl.fromTo(storyExitFillEls, { opacity: 1 }, { opacity: 0, stagger: 0.012, duration: 0.07, ease: 'power1.in', immediateRender: false }, 0.04);
            // Setiap huruf O U R S T O R I E terputus di sisi kiri lalu 2 cabang gerak ke kanan / kanan bawah sampai bertemu hilang (stagger overlap mulus)
            storyExitLetterEls.forEach((branches, i) => {
                const tStart = 0.18 + i * 0.032;
                storiesTl
                    .fromTo(branches, { drawSVG: '0% 100%' }, { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false }, tStart)
                    .fromTo(branches, { opacity: 1 }, { opacity: 0, duration: 0.004, immediateRender: false }, tStart + 0.176);
            });
            // Huruf S terakhir: ikut putus dari sisi kiri ke arah kanan lalu merentang lurus jadi kurva lintasan tanpa pernah menjadi pipih
            if (sEraseMidEl && sEraseBotEl) {
                const midBot = [sEraseMidEl, sEraseBotEl];
                storiesTl
                    .fromTo(midBot, { drawSVG: '0% 100%' }, { drawSVG: '100% 100%', duration: 0.15, ease: 'power1.in', immediateRender: false }, 0.46)
                    .fromTo(midBot, { opacity: 1 }, { opacity: 0, duration: 0.004, immediateRender: false }, 0.606);
            }
            if (sEraseTopEl) {
                storiesTl
                    .fromTo(sEraseTopEl, { drawSVG: '0% 100%' }, { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false }, 0.46)
                    .fromTo(sEraseTopEl, { opacity: 1 }, { opacity: 0, duration: 0.004, immediateRender: false }, 0.636);
            }
            if (storyBridgeEl) {
                storiesTl.fromTo(storyBridgeEl, { attr: { d: storyFinalS.morphOpen }, strokeWidth: 3 }, {
                    morphSVG: { shape: extendedHeadCurve, precompile: sUncurlPair, type: 'linear' },
                    strokeWidth: 2.5,
                    stroke: '#2b2620',
                    duration: 0.58,
                    ease: 'none',
                    immediateRender: false
                }, 0.64);
            }
            if (sMaskPreRectEl) {
                storiesTl.fromTo(sMaskPreRectEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, 1.22);
            }
            const syncTrailWindow = (head, segStart, progressInSeg, powerExp, isFirstSeg) => {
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
                    }
                    else {
                        const minDashStart = Math.max(segStart, solidStart - dashSpan);
                        const eased = Math.pow(Math.max(0, Math.min(1, progressInSeg)), powerExp);
                        const dashStart = minDashStart + (solidStart - minDashStart) * eased * 0.45;
                        const hasDash = solidStart - dashStart > 0.001;
                        setElVisOpacity(storyTrackDashedEl, hasDash);
                        setPathRange(storyTrailMaskEl, trailMaskLen, dashStart, solidStart);
                        if (hasDash)
                            updateTrailMaskBounds(dashStart, solidStart);
                    }
                }
            };
            // Terbang langsung mulai dari ujung extendedHeadCurve (618.0104, 423.723) sambil membuka sayap
            let prevP = p_ov;
            let prevCaptionWin = null;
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
                    storiesTl.fromTo(storyPlaneEl, { attr: { d: centerSeedData }, strokeWidth: 2.5 }, {
                        morphSVG: { shape: planePathData, precompile: planeEmergePair },
                        strokeWidth: 3.5,
                        duration: 0.28,
                        ease: 'power2.out',
                        immediateRender: false
                    }, 1.23);
                }
                const segFlightStartT = idx === 0 ? 1.22 : storiesTl.duration();
                if (idx >= 1) {
                    const prevExitDoneT = segFlightStartT + flightDur * 0.72 + 0.05;
                    clusterWindows[idx - 1].endT = prevExitDoneT;
                    if (prevCaptionWin)
                        prevCaptionWin.endT = prevExitDoneT;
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
                        storiesTl.fromTo(prevBundle.exitGroup, { x: 0, y: 0, opacity: 1 }, {
                            x: reduceStoryMotion ? 0 : frameDir * 260,
                            y: reduceStoryMotion ? 0 : -340,
                            opacity: 0,
                            duration: exitDur,
                            ease: 'power1.in',
                            immediateRender: false
                        }, segFlightStartT);
                    }
                    const prevCaption = prevCluster ? storyCaptionMap.get(prevCluster.clusterId) : undefined;
                    if (prevCaption?.exitEl) {
                        const capDir = prevCaption.side === 'left' ? -1 : 1;
                        storiesTl.fromTo(prevCaption.exitEl, { x: 0, y: 0, opacity: 1 }, {
                            x: () => (reduceStoryMotion ? 0 : capDir * 300 * getUiScale()),
                            y: () => (reduceStoryMotion ? 0 : -360 * getUiScale()),
                            opacity: 0,
                            duration: exitDur,
                            ease: 'power1.in',
                            immediateRender: false
                        }, segFlightStartT);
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
                }
                else {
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
                            if (hasDash)
                                updateTrailMaskBounds(curDashStart, curSolidStart);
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
                            .fromTo(baseEl, { attr: { d: planePathData }, stroke: '#2b2620', fill: '#f7f2e9', strokeWidth: 3.5, strokeOpacity: 1 }, {
                            morphSVG: { shape: pig.rectD, precompile: basePair },
                            duration: 0.34,
                            ease: 'power2.inOut',
                            immediateRender: false
                        }, tA)
                            .fromTo(baseEl, { stroke: '#2b2620', fill: '#f7f2e9' }, {
                            stroke: pig.baseStrokeTarget,
                            fill: pig.baseFillTarget,
                            duration: 0.28,
                            ease: 'power1.inOut',
                            immediateRender: false
                        }, tA + 0.06)
                            .fromTo(baseEl, { strokeWidth: 3.5, strokeOpacity: 1 }, { strokeWidth: 0, strokeOpacity: 0, duration: 0.14, ease: 'power1.out', immediateRender: false }, tB);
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
                            .fromTo(el, { attr: { d: item.seedD } }, {
                            morphSVG: { shape: item.targetD, precompile: itemPairs[ki] },
                            duration: dur,
                            ease: isDetail ? 'back.out(1.15)' : 'power2.out',
                            immediateRender: false
                        }, tItem);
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
                    storiesTl.fromTo(captionEntry.slot, { opacity: 0, y: () => (reduceStoryMotion ? 0 : 12 * getUiScale()) }, {
                        opacity: 1,
                        y: 0,
                        duration: 0.28,
                        ease: 'power2.out',
                        immediateRender: false
                    }, morphStartT + framesDoneOffset);
                    storiesTl.to({}, { duration: 0.52 }, morphStartT + framesDoneOffset);
                }
                else {
                    prevCaptionWin = null;
                    storiesTl.to({}, { duration: 0.35 }, morphStartT + framesDoneOffset);
                }
                // 3. Scroll lanjut: pesawat muncul di jalur keluar kotak (mulai jejak baru dari outP)
                if (idx < checkpointProgress.length - 1) {
                    const outP = Math.min(1, nextP + 0.018);
                    const departStartT = storiesTl.duration();
                    planeWindows.push({ startT: departStartT - 0.02, endT: Infinity, isSeg0: false });
                    storiesTl.fromTo(storyPlaneEl, {
                        attr: { d: planePathData },
                        scale: 0.22,
                        opacity: 0
                    }, {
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
                    });
                    prevP = outP;
                }
                else {
                    prevP = nextP;
                }
            });
            syncKincirPlayback();
            syncStoryVisibility(storiesTl.time());
            // Parallax exit cepat untuk Cluster 7 (#stories) saat masuk #bab4: font kiri-atas, tengah ke atas, kanan ke kanan-atas
            const c7ExitMap = {
                'c7-left': { x: -220, y: -420 },
                'c7-top-left': { x: 0, y: -460 },
                'c7-bottom-left': { x: 0, y: -420 },
                'c7-top-right': { x: 220, y: -440 },
                'c7-bottom-right': { x: 200, y: -400 }
            };
            Object.entries(c7ExitMap).forEach(([pid, vec]) => {
                const el = document.querySelector(`.c-pigura-exit[data-pigura-exit="${pid}"]`);
                if (!el)
                    return;
                gsap.set(el, { x: 0, y: 0, opacity: 1 });
                gsap.fromTo(el, { x: 0, y: 0, opacity: 1 }, {
                    x: reduceStoryMotion ? 0 : vec.x,
                    y: reduceStoryMotion ? 0 : vec.y,
                    opacity: 0,
                    ease: 'power1.in',
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: '#bab4',
                        start: 'top 98%',
                        end: 'top 32%',
                        scrub: true,
                        invalidateOnRefresh: true
                    }
                });
            });
            const syncC7Exited = (self) => {
                const done = self.progress >= 0.999;
                if (done !== c7Exited) {
                    c7Exited = done;
                    syncStoryVisibility(storiesTl.time());
                }
            };
            const c7CaptionExit = document.querySelector('.story-caption-slot[data-cluster="7"] .story-caption-exit');
            if (c7CaptionExit) {
                gsap.fromTo(c7CaptionExit, { x: 0, y: 0, opacity: 1 }, {
                    x: () => (reduceStoryMotion ? 0 : -240 * getUiScale()),
                    y: () => (reduceStoryMotion ? 0 : -440 * getUiScale()),
                    opacity: 0,
                    ease: 'power1.in',
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: '#bab4',
                        start: 'top 98%',
                        end: 'top 32%',
                        scrub: true,
                        invalidateOnRefresh: true,
                        onUpdate: syncC7Exited,
                        onRefresh: syncC7Exited
                    }
                });
            }
            else {
                ScrollTrigger.create({
                    trigger: '#bab4',
                    start: 'top 98%',
                    end: 'top 32%',
                    onUpdate: syncC7Exited,
                    onRefresh: syncC7Exited
                });
            }
        }
        // Transisi background mulus dari #stories (cerah) ke #bab4 (gelap), identik seperti bab 2 -> bab 3
        // Transisi background mulus dari #stories (cerah) ke #bab4 (Warm Sand #ebe3d3), identik seperti bab 2 -> bab 3
        gsap.fromTo('body, #smooth-wrapper', { backgroundColor: lightSectionBg }, {
            backgroundColor: '#ebe3d3',
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
                trigger: '#bab4',
                start: 'top 80%',
                end: 'top 20%',
                scrub: true
            }
        });
        // Transisi background mulus dari #bab4 (Warm Sand #ebe3d3) ke #bab5 / Our Member (#141414)
        gsap.fromTo('body, #smooth-wrapper', { backgroundColor: '#ebe3d3' }, {
            backgroundColor: '#141414',
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
                trigger: '#bab5',
                start: 'top 80%',
                end: 'top 20%',
                scrub: true
            }
        });
        // Transisi background mulus dari #bab5 / Our Member (#141414) ke #thankyou (#0b0a09, lebih gelap tapi bukan hitam pekat)
        gsap.fromTo('body, #smooth-wrapper', { backgroundColor: '#141414' }, {
            backgroundColor: '#0b0a09',
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
                trigger: '#thankyou',
                start: 'top 95%',
                end: 'bottom 100%',
                scrub: true
            }
        });
        // Transisi background lebih cepat & mulus dari #thankyou (#0b0a09) kembali ke warna Our Member (#141414) saat THANK YOU naik menuju footer ELCIONE (footer tetap terang tanpa transisi warna)
        gsap.fromTo('body, #smooth-wrapper', { backgroundColor: '#0b0a09' }, {
            backgroundColor: '#141414',
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
                trigger: '#thankyou',
                start: 'bottom 98%',
                end: 'bottom 68%',
                scrub: true
            }
        });
        // ============================================================================
        // SECTION: ANIMASI BAB 4 (SEE VIDEO & 4 KARTU VIDEO STACKED CARDS)
        // ============================================================================
        // Pin kartu video landscape 16:9 naik bertumpuk dengan recoil dorong, auto-pause video tertimpa, & parallax keluar
        const bab4El = document.querySelector('#bab4');
        const vcards = Array.from(document.querySelectorAll('#bab4 .vcard'));
        if (bab4El && vcards.length > 1) {
            const vcardDims = vcards.map((card) => card.querySelector('.vcard-dim'));
            const getBaseY = () => 28 * getUiScale();
            const getStopStepY = () => 6 * getUiScale();
            const getRecoilY = (depth) => (depth === 1 ? 8 : depth === 2 ? 15 : 21) * getUiScale();
            const getOffscreenY = () => window.innerHeight;
            const pauseBab4VideoById = (id) => {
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
                const bab4Rect = bab4El.getBoundingClientRect();
                const isBab4Visible = bab4Rect.bottom > 60 && bab4Rect.top < window.innerHeight - 60;
                const rects = vcards.map((el) => el.getBoundingClientRect());
                bab4Videos.forEach((item, i) => {
                    if (fullscreenVideoId.value === item.id)
                        return;
                    const vid = videoElMap.get(item.id);
                    if (!vid || vid.paused)
                        return;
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
            const bab4IntroWrapEl = bab4El.querySelector('#bab4TitleGroup .bab4-intro-wrap');
            const bab4ExitWrapEl = bab4El.querySelector('#bab4TitleGroup .bab4-exit-wrap');
            const bab4IntroStrokeEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-intro-stroke'));
            const bab4IntroFillEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-intro-fill'));
            const bab4ExitFillEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-exit-fill'));
            const bab4ExitLetterEls = Array.from(bab4El.querySelectorAll('#bab4TitleGroup .bab4-exit-letter')).map((g) => Array.from(g.querySelectorAll('.bab4-exit-branch')));
            if (bab4IntroWrapEl)
                gsap.set(bab4IntroWrapEl, { opacity: 1 });
            if (bab4ExitWrapEl)
                gsap.set(bab4ExitWrapEl, { opacity: 0 });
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
                    .to(bab4IntroFillEls, {
                    opacity: 1,
                    stagger: 0.075,
                    duration: 0.24,
                    ease: 'power1.out'
                }, 0.22)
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
            bab4Tl.fromTo(bab4ExitFillEls, { opacity: 1 }, { opacity: 0, stagger: 0.008, duration: 0.055, ease: 'power1.in', immediateRender: false }, 0.04);
            bab4ExitLetterEls.forEach((branches, i) => {
                const tStart = 0.075 + i * 0.024;
                bab4Tl
                    .fromTo(branches, { drawSVG: '0% 100%' }, { drawSVG: '100% 100%', duration: 0.17, ease: 'power1.inOut', immediateRender: false }, tStart)
                    .fromTo(branches, { opacity: 1 }, { opacity: 0, duration: 0.004, immediateRender: false }, tStart + 0.166);
            });
            bab4Tl.fromTo(vcards[0], { y: () => getOffscreenY() }, { y: () => getBaseY(), duration: 0.54, ease: 'none' }, 0.04);
            bab4Tl.to({}, { duration: 0.14 });
            for (let i = 1; i < vcards.length; i++) {
                const segLabel = `card-${i}`;
                bab4Tl.addLabel(segLabel);
                bab4Tl.fromTo(vcards[i], { y: () => getOffscreenY() }, {
                    y: () => getBaseY() + i * getStopStepY(),
                    duration: 1,
                    ease: 'none'
                }, segLabel);
                for (let prev = 0; prev < i; prev++) {
                    const depth = i - prev;
                    const targetScale = 1 - depth * 0.055;
                    const targetDim = Math.min(0.52, depth * 0.18);
                    bab4Tl.to(vcards[prev], {
                        y: () => getBaseY() + prev * getStopStepY() - getRecoilY(depth),
                        scale: targetScale,
                        duration: 1,
                        ease: 'none'
                    }, segLabel);
                    if (vcardDims[prev]) {
                        bab4Tl.to(vcardDims[prev], {
                            opacity: targetDim,
                            duration: 1,
                            ease: 'none'
                        }, segLabel);
                    }
                }
                bab4Tl.to({}, { duration: 0.18 });
            }
            // Animasi pergi bab 4 -> bab 5 (Our Member): seluruh tumpukan .stack bergerak naik lebih cepat secara serempak tanpa memudar
            const bab4StackEl = bab4El.querySelector('.stack');
            if (bab4StackEl) {
                gsap.set(bab4StackEl, { transformOrigin: '50% 0%', force3D: true });
                gsap.fromTo(bab4StackEl, { y: 0, scale: 1 }, {
                    y: () => -380 * getUiScale(),
                    scale: 0.92,
                    ease: 'none',
                    force3D: true,
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: '#bab5',
                        start: 'top 98%',
                        end: 'top 20%',
                        scrub: true,
                        invalidateOnRefresh: true
                    }
                });
            }
        }
        // ============================================================================
        // SECTION: ANIMASI BAB 5 (OUR MEMBER LIQUID DRAIN -> TALI -> 13 NAMA + BREATHING)
        // ============================================================================
        // DrawSVG garis hijau #drawPath, air surut diagonal huruf Our Member, tali bergelombang morph ke nama, & stepper touchpad anti-skip
        const bab5El = document.querySelector('#bab5');
        const bab5StageEl = bab5El?.querySelector('.bab5-stage');
        const bab5DrawPathEl = document.querySelector('#drawPath');
        const bab5MaskTopGapEl = document.querySelector('#bab5MaskTopGap');
        const bab5MaskMidGapEl = document.querySelector('#bab5MaskMidGap');
        const bab5MaskBotGapEl = document.querySelector('#bab5MaskBotGap');
        const bab5BranchDotEl = document.querySelector('#bab5BranchDot');
        const bab5TitleSvgEl = document.querySelector('.bab5-title-svg');
        const bab5LetterGroups = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-letter-group')) : [];
        const bab5HollowBaseEls = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-hollow-base')) : [];
        const bab5WaterFillEls = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-water-fill')) : [];
        const bab5WaterShapeEls = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-water-shape')) : [];
        const bab5HalfOuterEls = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-half-outer')) : [];
        const bab5HalfInnerEls = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-half-inner')) : [];
        const bab5UnifiedThreadEl = document.querySelector('#bab5UnifiedThread');
        const bab5LeadCurtainWrapEl = document.querySelector('#bab5LeadCurtainWrap');
        const bab5LeadLoremGroupEl = document.querySelector('#bab5LeadLoremGroup');
        const bab5LeadCurtainRectEl = document.querySelector('#bab5LeadCurtainRect');
        const bab5LoremGlyphEls = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-lorem-glyph')) : [];
        const bab5BranchSlots = bab5El ? Array.from(bab5El.querySelectorAll('.bab5-branch-slot')) : [];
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
            const streamStepPairs = memberTitleLetters.slice(0, 8).map((l) => MorphSVGPlugin.normalizeStrings(l.streamToHereD, l.streamMorphNextD, { shapeIndex: 0 }));
            const flowCenterPairs = [
                MorphSVGPlugin.normalizeStrings(memberStreamFlowKeyframes[0], memberStreamFlowKeyframes[1], { shapeIndex: 0 }),
                MorphSVGPlugin.normalizeStrings(memberStreamFlowKeyframes[1], memberStreamFlowKeyframes[2], { shapeIndex: 0 })
            ];
            const leadGlyphPairs = memberLeadGlyphs.map((lg) => MorphSVGPlugin.normalizeStrings(lg.ribbonSliceD, lg.targetAbsD, {}));
            // Kompilasi pasangan MorphSVG ternormalisasi menjadi interpolator deterministik agar #bab5UnifiedThread bebas glitch spike (0,0) saat scrub pelan maju/mundur
            const compileMorphInterpolator = (pair) => {
                const startStr = pair[0] || '';
                const endStr = pair[1] || startStr;
                const numRe = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
                const sNums = [];
                const eNums = [];
                const parts = [];
                let lastIdx = 0;
                let m;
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
                    return (u) => (u >= 0.5 ? endStr : startStr);
                }
                const a = Float64Array.from(sNums);
                const b = Float64Array.from(eNums);
                const n = a.length;
                return (u) => {
                    if (u <= 0)
                        return startStr;
                    if (u >= 1)
                        return endStr;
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
            let lastThreadShown = null;
            let lastThreadD = '';
            const syncBab5UnifiedThread = (t) => {
                const shown = t >= tJoin0 && t < tMorphLead;
                if (lastThreadShown !== shown) {
                    lastThreadShown = shown;
                    bab5UnifiedThreadEl.style.opacity = shown ? '1' : '0';
                    bab5UnifiedThreadEl.style.visibility = shown ? 'visible' : 'hidden';
                }
                if (!shown)
                    return;
                let nextD = memberUnifiedThreadFullD;
                if (reduceMemberMotion) {
                    if (t < tFlowCenter) {
                        const idx = Math.max(0, Math.min(memberTitleLetters.length - 1, Math.floor((t - tJoin0) / letterStep)));
                        nextD = memberTitleLetters[idx].streamToHereD;
                    }
                    else {
                        nextD = memberStreamFlowKeyframes[2];
                    }
                }
                else if (t < tFlowCenter) {
                    const rawIdx = Math.floor((t - tJoin0) / letterStep);
                    const idx = Math.max(0, Math.min(compiledStreamSteps.length - 1, rawIdx));
                    const u = Math.max(0, Math.min(1, (t - (tJoin0 + idx * letterStep)) / letterStep));
                    nextD = compiledStreamSteps[idx](u);
                }
                else if (t < tFlowCenter + 0.14) {
                    const u = easeFlowCenter0(Math.max(0, Math.min(1, (t - tFlowCenter) / 0.14)));
                    nextD = compiledFlowCenter[0](u);
                }
                else {
                    const u = easeFlowCenter1(Math.max(0, Math.min(1, (t - (tFlowCenter + 0.14)) / 0.12)));
                    nextD = compiledFlowCenter[1](u);
                }
                if (nextD !== lastThreadD) {
                    lastThreadD = nextD;
                    bab5UnifiedThreadEl.setAttribute('d', nextD);
                }
            };
            gsap.set(bab5DrawPathEl, { drawSVG: '0% 0%', strokeWidth: 5, opacity: 1 });
            if (bab5MaskTopGapEl)
                gsap.set(bab5MaskTopGapEl, { attr: { y: 233, height: 0 } });
            if (bab5MaskMidGapEl)
                gsap.set(bab5MaskMidGapEl, { attr: { y: 275, height: 0 } });
            if (bab5MaskBotGapEl)
                gsap.set(bab5MaskBotGapEl, { attr: { y: 308, height: 0 } });
            if (bab5BranchDotEl)
                gsap.set(bab5BranchDotEl, { attr: { r: 0 } });
            if (bab5TitleSvgEl)
                gsap.set(bab5TitleSvgEl, { y: 0, opacity: 1, filter: 'blur(0px)', force3D: true });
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
                if (l)
                    gsap.set(el, { attr: { d: l.fillD }, opacity: 0, strokeWidth: 2.1 });
            });
            bab5WaterFillEls.forEach((el, i) => {
                const l = memberTitleLetters[i];
                if (l)
                    gsap.set(el, { attr: { d: l.fillD }, opacity: 1 });
            });
            bab5WaterShapeEls.forEach((el, i) => {
                const l = memberTitleLetters[i];
                if (l)
                    gsap.set(el, { attr: { d: l.waterStartD } });
            });
            bab5HalfOuterEls.forEach((el, i) => {
                const l = memberTitleLetters[i];
                if (l)
                    gsap.set(el, { attr: { d: l.halfOuterD }, x: 0, y: 0, rotation: 0, opacity: 0, transformOrigin: '50% 50%' });
            });
            bab5HalfInnerEls.forEach((el, i) => {
                const l = memberTitleLetters[i];
                if (l)
                    gsap.set(el, { attr: { d: l.halfInnerD }, x: 0, y: 0, rotation: 0, opacity: 0, transformOrigin: '50% 50%' });
            });
            gsap.set(bab5UnifiedThreadEl, {
                attr: { d: memberTitleLetters[0]?.streamToHereD || memberUnifiedThreadFullD },
                y: 0,
                opacity: 0,
                filter: 'blur(0px)',
                force3D: true
            });
            if (bab5LeadCurtainWrapEl)
                gsap.set(bab5LeadCurtainWrapEl, { opacity: 1 });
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
                if (lg)
                    gsap.set(el, { attr: { d: lg.ribbonSliceD }, fillOpacity: 0, strokeWidth: 1.8 });
            });
            bab5BranchSlots.forEach((slot) => {
                gsap.set(slot, { y: 0, opacity: 0, force3D: true });
                slot.querySelectorAll('.member-name').forEach((node) => {
                    const nameEl = node;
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
            gsap.fromTo(bab5DrawPathEl, { drawSVG: '0% 0%' }, {
                drawSVG: `0% ${memberDrawOrigEndPct}%`,
                ease: 'none',
                scrollTrigger: {
                    trigger: bab5El,
                    start: 'top 80%',
                    end: 'top 2%',
                    scrub: true,
                    invalidateOnRefresh: true
                }
            });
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
                    bab5IntroTl.fromTo(grp, {
                        y: reduceMemberMotion ? 0 : 42,
                        scale: reduceMemberMotion ? 1 : 0.88,
                        opacity: 0,
                        filter: reduceMemberMotion ? 'blur(0px)' : 'blur(10px)'
                    }, {
                        y: 0,
                        scale: 1,
                        opacity: 1,
                        filter: 'blur(0px)',
                        duration: 0.56,
                        ease: 'power2.out'
                    }, i * 0.048);
                });
            }
            // 2. Ter-pin di background hitam:
            //    (a) Air isian solid huruf surut miring bergelombang kiri-atas -> kanan-bawah berurutan kiri -> kanan (sisa outline bolong)
            //    (b) Outline pecah asimetris (sisi luar patah dulu, lalu sisi dalam ikut patah)
            //    (c) Langsung luntur ke kanan menyambung huruf ke huruf (O -> u -> r -> M ...) dan terus ke bawah
            // Ruang scroll Zone A (Our Member -> Lead #1) tetap ringan (~417px), sementara Zone B (Lead #1 -> 4-4 g1/g2/g3)
            // memakai stepper anti-skip yang sinkron dengan ScrollSmoother & meredam ekor inersia touchpad agar tidak pernah loncat cluster.
            const ZONE_B_START = 1.07 / 4.60; // ~0.2326 -> ~417px scroll untuk Our Member -> Lorem Ipsum #1
            const CLUSTER_SNAP_P = [0.325, 0.520, 0.710, 0.900];
            const CLUSTER_BOUNDS = [
                [ZONE_B_START - 0.01, 0.425],
                [0.405, 0.615],
                [0.595, 0.805],
                [0.785, 1.01]
            ];
            let activeClusterIdx = 0;
            let desiredClusterIdx = 0;
            let snapTargetClusterIdx = null;
            let snapResetTimer = 0;
            let prevBab5Progress = 0;
            let wheelLockMinUntil = 0;
            let wheelInertiaTailUntil = 0;
            let lastWheelTs = -Infinity;
            let lastWheelAbsDelta = 0;
            let lastStepDir = 0;
            let wheelAccum = 0;
            let clusterAnimTl = null;
            hoverCleanups.push(() => {
                clusterAnimTl?.kill();
                clusterAnimTl = null;
                if (snapResetTimer) {
                    window.clearTimeout(snapResetTimer);
                    snapResetTimer = 0;
                }
            });
            const hideBranchImmediate = (slot) => {
                gsap.set(slot, { y: 0, opacity: 0 });
                slot.querySelectorAll('.member-name').forEach((node) => {
                    const el = node;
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
                if (bab5DrawPathEl)
                    gsap.set(bab5DrawPathEl, { strokeWidth: 1.5 });
                if (bab5BranchDotEl)
                    gsap.set(bab5BranchDotEl, { attr: { r: 0 } });
                if (bab5LeadCurtainWrapEl)
                    gsap.set(bab5LeadCurtainWrapEl, { opacity: 1 });
                if (bab5LeadCurtainRectEl)
                    gsap.set(bab5LeadCurtainRectEl, { attr: { x: 490, width: 540 } });
            };
            const animateBranchSlotDiscrete = (tl, slot, atTime, mode) => {
                const names = Array.from(slot.querySelectorAll('.member-name'));
                if (mode === 'enter') {
                    tl.set(slot, { opacity: 1 }, atTime);
                    names.forEach((nameEl) => {
                        const isLeft = nameEl.classList.contains('is-left');
                        const isRow2 = nameEl.classList.contains('is-row2');
                        const startX = (isLeft ? 48 : -48) * getUiScale();
                        const startClip = isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
                        if (reduceMemberMotion) {
                            tl.fromTo(nameEl, { x: 0, clipPath: 'inset(0% 0% 0% 0%)', opacity: 0 }, { opacity: 1, duration: 0.14 }, atTime);
                        }
                        else {
                            tl.fromTo(nameEl, { x: startX, clipPath: startClip, opacity: 0.2 }, { x: 0, clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 0.28, ease: 'power3.out' }, atTime + (isRow2 ? 0.055 : 0));
                        }
                    });
                }
                else {
                    names.forEach((nameEl) => {
                        const isLeft = nameEl.classList.contains('is-left');
                        const isRow2 = nameEl.classList.contains('is-row2');
                        const endX = (isLeft ? 44 : -44) * getUiScale();
                        const endClip = isLeft ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
                        if (reduceMemberMotion) {
                            tl.to(nameEl, { opacity: 0, duration: 0.12 }, atTime);
                        }
                        else {
                            tl.to(nameEl, { x: endX, clipPath: endClip, opacity: 0, duration: 0.18, ease: 'power2.in' }, atTime + (isRow2 ? 0.025 : 0));
                        }
                    });
                    tl.set(slot, { opacity: 0 }, atTime + (reduceMemberMotion ? 0.13 : 0.21));
                }
            };
            const stepClusterQueue = () => {
                if (clusterAnimTl || activeClusterIdx === desiredClusterIdx)
                    return;
                const step = desiredClusterIdx > activeClusterIdx ? 1 : -1;
                transitionToCluster(activeClusterIdx + step);
            };
            const transitionToCluster = (nextIdx) => {
                if (nextIdx === activeClusterIdx)
                    return;
                const prevIdx = activeClusterIdx;
                activeClusterIdx = nextIdx;
                clusterAnimTl?.kill();
                // Amankan slot lain yang tidak terlibat agar langsung bersih
                bab5BranchSlots.forEach((slot, k) => {
                    if (k + 1 !== prevIdx && k + 1 !== nextIdx)
                        hideBranchImmediate(slot);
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
                }
                else if (bab5BranchSlots[prevIdx - 1]) {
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
                }
                else {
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
                    if (bab5LeadCurtainWrapEl)
                        tl.set(bab5LeadCurtainWrapEl, { opacity: 1 }, tOpen);
                    if (bab5LeadCurtainRectEl && !reduceMemberMotion) {
                        tl.fromTo(bab5LeadCurtainRectEl, { attr: { x: 760, width: 0 } }, { attr: { x: 490, width: 540 }, duration: 0.24, ease: 'power3.out' }, tOpen);
                    }
                }
                else if (bab5BranchSlots[nextIdx - 1]) {
                    animateBranchSlotDiscrete(tl, bab5BranchSlots[nextIdx - 1], tOpen, 'enter');
                }
            };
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
                    onRefresh: () => syncBab5UnifiedThread(bab5MainTl.time()),
                    onUpdate: (self) => {
                        const p = self.progress;
                        const prevP = prevBab5Progress;
                        prevBab5Progress = p;
                        const now = performance.now();
                        if (p < ZONE_B_START) {
                            if (snapTargetClusterIdx === 0 && p >= ZONE_B_START - 0.015)
                                return;
                            if (snapTargetClusterIdx !== null) {
                                snapTargetClusterIdx = null;
                                window.clearTimeout(snapResetTimer);
                            }
                            if (clusterAnimTl || activeClusterIdx !== 0 || desiredClusterIdx !== 0)
                                resetToLeadForTitleZone();
                            return;
                        }
                        if (!bab5BranchSlots.length)
                            return;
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
                                if (smoother)
                                    smoother.scrollTo(leadY, true);
                                else
                                    window.scrollTo({ top: leadY, behavior: 'smooth' });
                            }
                            if (activeClusterIdx !== 0)
                                stepClusterQueue();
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
                                if (smoother)
                                    smoother.scrollTo(g3Y, true);
                                else
                                    window.scrollTo({ top: g3Y, behavior: 'smooth' });
                            }
                            return;
                        }
                        if (snapTargetClusterIdx !== null) {
                            const [minB, maxB] = CLUSTER_BOUNDS[snapTargetClusterIdx];
                            if (p >= minB + 0.025 && p <= maxB - 0.025) {
                                snapTargetClusterIdx = null;
                                window.clearTimeout(snapResetTimer);
                            }
                            else {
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
            const getClusterScrollY = (idx) => {
                const st = bab5MainTl.scrollTrigger;
                if (!st)
                    return 0;
                return Math.round(st.start + (st.end - st.start) * CLUSTER_SNAP_P[idx]);
            };
            const snapScrollToCluster = (idx) => {
                const targetY = getClusterScrollY(idx);
                snapTargetClusterIdx = idx;
                window.clearTimeout(snapResetTimer);
                snapResetTimer = window.setTimeout(() => {
                    snapTargetClusterIdx = null;
                }, 1600);
                if (smoother) {
                    smoother.scrollTo(targetY, true);
                }
                else {
                    window.scrollTo({ top: targetY, behavior: 'smooth' });
                }
            };
            const onBab5Wheel = (e) => {
                const now = performance.now();
                const dy = e.deltaY;
                if (Math.abs(dy) >= 0.5) {
                    if (isMusicOpen.value || fullscreenVideoId.value !== null)
                        return;
                    if (e.target?.closest('.music-popover'))
                        return;
                    const st = bab5MainTl.scrollTrigger;
                    if (!st || !st.isActive)
                        return;
                    const gap = now - lastWheelTs;
                    lastWheelTs = now;
                    const prevAbs = lastWheelAbsDelta;
                    lastWheelAbsDelta = Math.abs(dy);
                    const p = st.progress;
                    if (p < ZONE_B_START || p > 0.995)
                        return;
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
                    if (Math.abs(wheelAccum) < 8)
                        return;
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
            window.addEventListener('wheel', onBab5Wheel, { passive: false });
            hoverCleanups.push(() => window.removeEventListener('wheel', onBab5Wheel));
            // Jeda awal super singkat supaya huruf solid terlihat utuh lalu langsung merespons scroll
            bab5MainTl.to({}, { duration: 0.015 });
            memberTitleLetters.forEach((l, i) => {
                const hollowEl = bab5HollowBaseEls[i];
                const waterFillEl = bab5WaterFillEls[i];
                const waterShapeEl = bab5WaterShapeEls[i];
                const outerEl = bab5HalfOuterEls[i];
                const innerEl = bab5HalfInnerEls[i];
                if (!hollowEl || !waterFillEl || !waterShapeEl || !outerEl || !innerEl)
                    return;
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
                    .to(waterShapeEl, { morphSVG: { shape: l.waterEndD, precompile: waterPairs[i] }, duration: drainDur, ease: 'none', immediateRender: false }, tStart)
                    .fromTo(waterFillEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tEmpty)
                    // Langkah 2: Setelah isian habis (sisa outline bolong), tukar atomik ke sisi luar & sisi dalam terpisah lalu pecahkan bertahap
                    .fromTo(hollowEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tCrackOut)
                    .fromTo(outerEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tCrackOut - 0.001)
                    .fromTo(innerEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tCrackOut - 0.001)
                    .fromTo(outerEl, { x: 0, y: 0, rotation: 0 }, { x: outDx, y: outDy, rotation: outRot, duration: crackDur, ease: 'power2.out', immediateRender: false }, tCrackOut)
                    .fromTo(innerEl, { x: 0, y: 0, rotation: 0 }, { x: inDx, y: inDy, rotation: inRot, duration: crackDur, ease: 'power2.out', immediateRender: false }, tCrackIn)
                    // Langkah 3: Kedua sisi luntur mulus tepat menyambung ke #bab5UnifiedThread di tJoin (bebas diagonal berundak & bebas konflik attr.d)
                    .fromTo(outerEl, { x: outDx, y: outDy, rotation: outRot }, { morphSVG: { shape: l.flowOuterD, precompile: outerPairs[i] }, x: 0, y: 0, rotation: 0, duration: meltDur, ease: 'power2.in', immediateRender: false }, tMelt)
                    .fromTo(innerEl, { x: inDx, y: inDy, rotation: inRot }, { morphSVG: { shape: l.flowInnerD, precompile: innerPairs[i] }, x: 0, y: 0, rotation: 0, duration: meltDur, ease: 'power2.in', immediateRender: false }, tMelt)
                    .fromTo(outerEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tJoin)
                    .fromTo(innerEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, tJoin);
            });
            // 3. Aliran luntur O..r langsung terus mengarah mulus ke tengah layar [524..996, y=385] lalu me-morph menjadi huruf LOREM IPSUM ke-1
            //    + garis hijau #drawPath bergerak cepat paralel sesuai lintasan menyilang -> loop kiri -> atas -> lurus tengah
            bab5MainTl
                .fromTo(bab5DrawPathEl, { drawSVG: `0% ${memberDrawOrigEndPct}%`, strokeWidth: 5 }, { drawSVG: `26% ${memberDrawDiagEndPct}%`, strokeWidth: 5, duration: 0.345, ease: 'sine.inOut', immediateRender: false }, 0.015)
                .fromTo(bab5DrawPathEl, { drawSVG: `26% ${memberDrawDiagEndPct}%`, strokeWidth: 5 }, { drawSVG: `${memberDrawDiagEndPct}% ${memberDrawLeftTopPct}%`, strokeWidth: 2.8, duration: 0.36, ease: 'none', immediateRender: false }, 0.36)
                .fromTo(bab5DrawPathEl, { drawSVG: `${memberDrawDiagEndPct}% ${memberDrawLeftTopPct}%`, strokeWidth: 2.8 }, { drawSVG: `${memberDrawTrunkTopPct}% 100%`, strokeWidth: 1.5, duration: 0.31, ease: 'power2.out', immediateRender: false }, 0.72);
            if (reduceMemberMotion) {
                bab5MainTl.fromTo(bab5LeadLoremGroupEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tMorphLead);
                bab5LoremGlyphEls.forEach((el, j) => {
                    const lg = memberLeadGlyphs[j];
                    if (lg)
                        gsap.set(el, { attr: { d: lg.targetAbsD }, fillOpacity: 0.74, strokeWidth: 0 });
                });
            }
            else {
                // Tukar atomik pita pusat -> 22 segmen huruf LOREM IPSUM (pita pusat dikendalikan penuh oleh syncBab5UnifiedThread)
                bab5MainTl.fromTo(bab5LeadLoremGroupEl, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, tMorphLead - 0.001);
                bab5LoremGlyphEls.forEach((el, j) => {
                    const lg = memberLeadGlyphs[j];
                    if (!lg)
                        return;
                    const tL = tMorphLead + j * 0.003;
                    bab5MainTl
                        .fromTo(el, { fillOpacity: 0, strokeWidth: 1.8 }, { morphSVG: { shape: lg.targetAbsD, precompile: leadGlyphPairs[j] }, duration: 0.14, ease: 'power2.inOut', immediateRender: false }, tL)
                        .fromTo(el, { fillOpacity: 0, strokeWidth: 1.8 }, { fillOpacity: 0.74, strokeWidth: 0, duration: 0.10, ease: 'power1.out', immediateRender: false }, tL + 0.07);
                });
            }
            syncBab5UnifiedThread(0);
            // 4. Garis hijau sudah di tengah -> membuka celah & titik atas/bawah lebih awal agar tidak menabrak huruf LOREM IPSUM yang sedang me-morph
            const tMaskLead = 0.86;
            // Parallax-out cepat untuk nama-nama & garis pemisah saat memasuki #thankyou agar tidak tersisa di atas layar
            const bab5NextEl = document.querySelector('#thankyou') ?? document.querySelector('footer.end');
            if (bab5NextEl && !reduceMemberMotion) {
                gsap.to(['#bab5 .bab5-names-stage', '#bab5 .bab5-line-svg'], {
                    y: () => -Math.round(0.48 * REF_STAGE_H * getUiScale()),
                    ease: 'none',
                    scrollTrigger: {
                        trigger: bab5NextEl,
                        start: 'top bottom',
                        end: 'top top',
                        scrub: true,
                        invalidateOnRefresh: true
                    }
                });
            }
            if (bab5MaskMidGapEl && bab5MaskTopGapEl && bab5MaskBotGapEl) {
                bab5MainTl
                    .fromTo(bab5MaskMidGapEl, { attr: { y: 275, height: 0 } }, { attr: { y: 248, height: 54 }, duration: 0.20, ease: 'power2.out', immediateRender: false }, tMaskLead)
                    .fromTo(bab5MaskTopGapEl, { attr: { y: 233, height: 0 } }, { attr: { y: 233, height: 9 }, duration: 0.20, ease: 'power2.out', immediateRender: false }, tMaskLead)
                    .fromTo(bab5MaskBotGapEl, { attr: { y: 308, height: 0 } }, { attr: { y: 308, height: 9 }, duration: 0.20, ease: 'power2.out', immediateRender: false }, tMaskLead);
            }
            // Ruang scroll akhir pin setelah t=1.07 hingga t=4.60 untuk bantalan Lead #1 + cluster 1 -> 2 -> 3
            bab5MainTl.to({}, { duration: 3.53 }, 1.07);
        }
        // ============================================================================
        // SECTION: ANIMASI HALAMAN THANK YOU (PENUTUP GELAP SEBELUM FOOTER)
        // ============================================================================
        const thankYouEl = document.querySelector('#thankyou');
        const thankYouTitleEl = thankYouEl?.querySelector('.thankyou-title');
        const thankYouExitEl = thankYouEl?.querySelector('.thankyou-exit');
        if (thankYouEl && thankYouTitleEl) {
            const reduceThankYouMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const tyFooterEl = document.querySelector('footer.end');
            gsap.fromTo(thankYouTitleEl, {
                opacity: reduceThankYouMotion ? 1 : 0,
                y: () => (reduceThankYouMotion ? 0 : 28 * getUiScale()),
                scale: reduceThankYouMotion ? 1 : 0.96
            }, {
                opacity: 1,
                y: 0,
                scale: 1,
                ease: 'power2.out',
                force3D: true,
                scrollTrigger: {
                    trigger: thankYouEl,
                    start: 'top 95%',
                    end: 'bottom 100%',
                    scrub: true,
                    invalidateOnRefresh: true
                }
            });
            if (tyFooterEl && !reduceThankYouMotion) {
                // Tambah ruang gelap ~1cm (+38u) di bawah THANK YOU sebelum footer naik, lalu paralaks footer naik lebih cepat 1cm (y: +38u -> 0) hingga mendarat pas di bawah layar tanpa celah
                gsap.fromTo(tyFooterEl, { y: () => Math.round(38 * getUiScale()) }, {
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
                });
            }
            if (thankYouExitEl && tyFooterEl && !reduceThankYouMotion) {
                gsap.fromTo(thankYouExitEl, { y: 0, opacity: 1 }, {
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
                });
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
                const winWithDebug = window;
                winWithDebug.__elcioneFireworksDebug = () => fireworks.getDebugState();
                // Memperbarui kotak zona aman teks THANK YOU. agar percikan di belakang huruf meredup lembut
                const syncThankYouSafeRect = (force = false) => {
                    if (!force && !fireworks.getDebugState().active)
                        return;
                    const rect = thankYouTitleEl.getBoundingClientRect();
                    fireworks.setSafeRect({
                        left: rect.left,
                        top: rect.top,
                        width: rect.width,
                        height: rect.height
                    });
                };
                // Hitung posisi top #thankyou (px) saat ujung bawah garis hijau & teks LOREM IPSUM #bab5 benar-benar keluar dari atas layar
                const getBab5ClearTopPx = () => {
                    const vh = window.innerHeight || REF_STAGE_H;
                    const u = getUiScale();
                    const stageH = REF_STAGE_H * u;
                    // Ujung bawah #drawPath berada di +120.3u dari tengah layar (+8u margin tutup garis)
                    const yBottom0 = vh * 0.5 + 128 * u;
                    // Kecepatan keluar vertikal gabungan scroll normal + parallax-out 0.48 * stageH
                    const exitRate = 1 + (0.48 * stageH) / Math.max(1, vh);
                    const deltaClear = yBottom0 / exitRate;
                    return Math.max(0, Math.round(vh - deltaClear));
                };
                // Hitung posisi top #thankyou (px) saat scroll naik hingga baris pertama (paling atas) LOREM IPSUM masuk layar dari atas
                const getBab5Row1EnterTopPx = () => {
                    const vh = window.innerHeight || REF_STAGE_H;
                    const u = getUiScale();
                    const stageH = REF_STAGE_H * u;
                    const exitRate = 1 + (0.48 * stageH) / Math.max(1, vh);
                    const yRow1InStage = vh * 0.5 + 8 * u;
                    const deltaRow1 = yRow1InStage / exitRate;
                    return Math.max(getBab5ClearTopPx() + Math.round(40 * u), Math.round(vh - deltaRow1));
                };
                // Menyelaraskan amplop opasitas masuk/keluar & status spawn terhadap posisi scroll #thankyou
                // - Saat scroll turun: menyala tepat setelah #bab5 keluar bersih (clearTop)
                // - Saat scroll naik: tetap menyala melewati batang hijau & baris kedua, baru padam saat baris pertama LOREM IPSUM masuk layar
                const syncFireworksEnvelope = (self) => {
                    if (reduceFireworksMotion.matches) {
                        fireworks.stop();
                        return;
                    }
                    const vh = window.innerHeight || REF_STAGE_H;
                    const u = getUiScale();
                    const clearTop = getBab5ClearTopPx();
                    const row1EnterTop = getBab5Row1EnterTopPx();
                    const totalSpan = Math.max(1, self.end - self.start);
                    const scrollOffset = gsap.utils.clamp(0, totalSpan, self.scroll() - self.start);
                    const tyTop = row1EnterTop - scrollOffset;
                    const isActiveFw = fireworks.getDebugState().active;
                    if (!isActiveFw) {
                        // Saat turun dari #bab5, jangan menyala sebelum garis hijau & LOREM IPSUM benar-benar keluar layar
                        if (self.direction >= 0 && tyTop > clearTop) {
                            return;
                        }
                        // Saat baru masuk zona dari atas sambil scroll naik sebelum titik clear, tetap padam
                        if (self.direction < 0 && tyTop > clearTop) {
                            return;
                        }
                        if (self.isActive) {
                            syncThankYouSafeRect(true);
                            fireworks.start({ burstNow: true });
                        }
                    }
                    const clearOffset = Math.max(0, clearTop - tyTop);
                    const exitStartOffset = Math.max(1, row1EnterTop + thankYouEl.offsetHeight - 0.98 * vh);
                    const enterSpan = Math.max(1, Math.round(12 * u));
                    const downEnterAlpha = gsap.utils.clamp(0, 1, clearOffset / enterSpan);
                    const upFadeSpan = Math.max(1, Math.round(24 * u));
                    const upFadeAlpha = gsap.utils.clamp(0, 1, scrollOffset / upFadeSpan);
                    const enterAlpha = tyTop <= clearTop ? downEnterAlpha : upFadeAlpha;
                    const exitSpan = Math.max(1, totalSpan - exitStartOffset);
                    const exitT = gsap.utils.clamp(0, 1, (scrollOffset - exitStartOffset) / exitSpan);
                    const exitAlpha = Math.cos(exitT * Math.PI * 0.5);
                    fireworks.setMasterAlpha(Math.min(enterAlpha, exitAlpha));
                    fireworks.setSpawning(exitT < 0.58 && enterAlpha > 0.05);
                    syncThankYouSafeRect(true);
                };
                let fireworksResizeTimer = null;
                const handleFireworksResize = () => {
                    if (fireworksResizeTimer !== null) {
                        window.clearTimeout(fireworksResizeTimer);
                    }
                    fireworksResizeTimer = window.setTimeout(() => {
                        fireworksResizeTimer = null;
                        fireworks.resize();
                        syncThankYouSafeRect(false);
                    }, 140);
                };
                window.addEventListener('resize', handleFireworksResize, { passive: true });
                ScrollTrigger.create({
                    trigger: thankYouEl,
                    start: () => 'top ' + getBab5Row1EnterTopPx() + 'px',
                    end: () => 'bottom ' +
                        Math.round(window.innerHeight -
                            (tyFooterEl?.offsetHeight || Math.round(340 * getUiScale())) * 0.92) +
                        'px',
                    invalidateOnRefresh: true,
                    onEnter: (self) => {
                        syncFireworksEnvelope(self);
                    },
                    onEnterBack: (self) => {
                        if (reduceFireworksMotion.matches)
                            return;
                        syncThankYouSafeRect(true);
                        fireworks.start({ burstNow: false });
                        syncFireworksEnvelope(self);
                    },
                    onUpdate: (self) => {
                        if (!self.isActive)
                            return;
                        syncFireworksEnvelope(self);
                    },
                    onLeave: () => {
                        fireworks.stop();
                    },
                    onLeaveBack: () => {
                        fireworks.stop();
                    },
                    onRefresh: (self) => {
                        fireworks.resize();
                        if (self.isActive && !reduceFireworksMotion.matches) {
                            syncFireworksEnvelope(self);
                        }
                        else {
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
                    delete winWithDebug.__elcioneFireworksDebug;
                    fireworks.destroy();
                });
            }
        }
    });
    let isUnmounted = false;
    if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
            if (!isUnmounted)
                ScrollTrigger.refresh();
        });
    }
    hoverCleanups.push(() => {
        isUnmounted = true;
        mediaGuardObserver.disconnect();
        document.removeEventListener('contextmenu', onGuardContextMenu, true);
        document.removeEventListener('dragstart', onGuardDragStart, true);
        document.removeEventListener('selectstart', onGuardSelectStart, true);
        window.removeEventListener('resize', handleWindowResize);
        if (resizeRafId !== null) {
            window.cancelAnimationFrame(resizeRafId);
            resizeRafId = null;
        }
        removeRefreshInitListener?.();
    });
});
// ============================================================================
// SECTION: LIFECYCLE ONUNMOUNTED (PEMBERSIHAN EVENT, TIMER, & AUDIO)
// ============================================================================
onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown);
    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    videoIdleTimers.forEach((timer) => window.clearTimeout(timer));
    videoIdleTimers.clear();
    hoverCleanups.splice(0).forEach((fn) => fn());
    stopAudioEngine();
    cancelAutoClose();
    if (audioEl) {
        gsap.killTweensOf(audioEl);
        audioEl.src = '';
        audioEl = null;
    }
    if (ambienceEl) {
        gsap.killTweensOf(ambienceEl);
        ambienceEl.pause();
        ambienceEl.src = '';
        ambienceEl = null;
    }
    ctx?.revert();
});
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.header, __VLS_intrinsicElements.header)({
    id: "island",
    ...{ class: ({ 'is-island': __VLS_ctx.isIsland, 'is-hidden': __VLS_ctx.isHidden }) },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToTop) },
    type: "button",
    ...{ class: "nav-brand" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "nav-right" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.nav, __VLS_intrinsicElements.nav)({
    ...{ class: "nav-links" },
    'aria-label': "Primary",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToPictures) },
    type: "button",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToStories) },
    type: "button",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToMember) },
    type: "button",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ onMouseenter: (__VLS_ctx.cancelAutoClose) },
    ...{ onMouseleave: (__VLS_ctx.scheduleAutoClose) },
    ...{ class: "music-anchor" },
    ...{ class: ({ 'is-visible': __VLS_ctx.isIsland }) },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.toggleMusicPopover) },
    type: "button",
    ...{ class: "island-play-btn" },
    ...{ class: ({ 'is-playing': __VLS_ctx.isPlaying && __VLS_ctx.currentTrack }) },
    'aria-label': (__VLS_ctx.isMusicOpen ? 'Tutup pemutar musik' : 'Buka pemutar musik'),
    'aria-expanded': (__VLS_ctx.isMusicOpen),
    tabindex: (__VLS_ctx.isIsland ? 0 : -1),
});
if (__VLS_ctx.currentTrack && __VLS_ctx.isPlaying) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "nav-disc-wrap" },
        'aria-hidden': "true",
    });
    if (__VLS_ctx.currentTrack.cover) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.img)({
            src: (__VLS_ctx.currentTrack.cover),
            alt: "",
            ...{ class: "nav-disc-img" },
        });
    }
    else {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "nav-disc-fallback" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
            width: "14",
            height: "14",
            viewBox: "0 0 16 16",
            fill: "none",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            d: "M6.5 11.75V4.2L13 3V10.55",
            stroke: "currentColor",
            'stroke-width': "1.5",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.circle)({
            cx: "4.75",
            cy: "11.75",
            r: "1.75",
            stroke: "currentColor",
            'stroke-width': "1.5",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.circle)({
            cx: "11.25",
            cy: "10.55",
            r: "1.75",
            stroke: "currentColor",
            'stroke-width': "1.5",
        });
    }
}
else {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
        width: "14",
        height: "14",
        viewBox: "0 0 16 16",
        fill: "none",
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M4.5 3.2L13 8L4.5 12.8V3.2Z",
        fill: "currentColor",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "music-popover" },
    ...{ class: ({ 'is-open': __VLS_ctx.isMusicOpen && __VLS_ctx.isIsland }) },
    role: "dialog",
    'aria-label': "Pilihan lagu",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "music-search-wrap" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    width: "14",
    height: "14",
    viewBox: "0 0 16 16",
    fill: "none",
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.circle)({
    cx: "7",
    cy: "7",
    r: "4.8",
    stroke: "currentColor",
    'stroke-width': "1.6",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    d: "M10.8 10.8L14 14",
    stroke: "currentColor",
    'stroke-width': "1.6",
    'stroke-linecap': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
    type: "search",
    ...{ class: "music-search" },
    placeholder: "Cari lagu...",
    'aria-label': "Cari lagu",
});
(__VLS_ctx.searchQuery);
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "music-toolbar" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "music-total" },
});
(__VLS_ctx.filteredTracks.length);
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "shuffle-wrap" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "shuffle-tip" },
    role: "tooltip",
});
(__VLS_ctx.isShuffle ? 'Klik for sequential' : 'Klik for shuffle');
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.isShuffle = !__VLS_ctx.isShuffle;
        } },
    type: "button",
    ...{ class: "shuffle-btn" },
    ...{ class: ({ 'is-active': __VLS_ctx.isShuffle }) },
    'aria-label': (__VLS_ctx.isShuffle ? 'Matikan acak lagu' : 'Acak lagu'),
    'aria-pressed': (__VLS_ctx.isShuffle),
});
if (__VLS_ctx.isShuffle) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
        width: "13",
        height: "13",
        viewBox: "0 0 16 16",
        fill: "none",
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M11.5 2.5L14 4.75L11.5 7",
        stroke: "currentColor",
        'stroke-width': "1.6",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M2 4.75H5.2C6.4 4.75 7.2 5.4 8 6.5L9.2 8.2C10 9.3 10.8 11.25 12.2 11.25H14",
        stroke: "currentColor",
        'stroke-width': "1.6",
        'stroke-linecap': "round",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M11.5 9L14 11.25L11.5 13.5",
        stroke: "currentColor",
        'stroke-width': "1.6",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M2 11.25H5.2C6.2 11.25 7 10.7 7.7 9.8",
        stroke: "currentColor",
        'stroke-width': "1.6",
        'stroke-linecap': "round",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M8.8 6.2C9.5 5.3 10.4 4.75 11.8 4.75H14",
        stroke: "currentColor",
        'stroke-width': "1.6",
        'stroke-linecap': "round",
    });
}
else {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
        width: "13",
        height: "13",
        viewBox: "0 0 16 16",
        fill: "none",
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M2.5 5H13.5M13.5 5L11 2.8M13.5 5L11 7.2",
        stroke: "currentColor",
        'stroke-width': "1.5",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M2.5 11H13.5M13.5 11L11 8.8M13.5 11L11 13.2",
        stroke: "currentColor",
        'stroke-width': "1.5",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
}
if (__VLS_ctx.filteredTracks.length > 0) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.ul, __VLS_intrinsicElements.ul)({
        ...{ class: "music-list" },
    });
    for (const [track] of __VLS_getVForSourceType((__VLS_ctx.filteredTracks))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.li, __VLS_intrinsicElements.li)({
            key: (track.id),
            ...{ class: "music-item" },
            ...{ class: ({ 'is-active': __VLS_ctx.currentTrackId === track.id }) },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "track-cover" },
            ...{ class: ({
                    'is-circle': __VLS_ctx.currentTrackId === track.id && __VLS_ctx.isPlaying,
                    'is-spinning': __VLS_ctx.currentTrackId === track.id && __VLS_ctx.isPlaying
                }) },
        });
        if (track.cover) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.img)({
                src: (track.cover),
                alt: (track.title),
            });
        }
        else {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
                ...{ class: "track-cover-fallback" },
                width: "16",
                height: "16",
                viewBox: "0 0 16 16",
                fill: "none",
                'aria-hidden': "true",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                d: "M6.5 11.75V4.2L13 3V10.55",
                stroke: "currentColor",
                'stroke-width': "1.5",
                'stroke-linecap': "round",
                'stroke-linejoin': "round",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.circle)({
                cx: "4.75",
                cy: "11.75",
                r: "1.75",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.circle)({
                cx: "11.25",
                cy: "10.55",
                r: "1.75",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
        }
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "track-meta" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "track-title" },
        });
        (track.title);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "track-artist" },
        });
        (track.artist);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "track-controls" },
        });
        if (__VLS_ctx.currentTrackId === track.id) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
                ...{ onClick: (...[$event]) => {
                        if (!(__VLS_ctx.filteredTracks.length > 0))
                            return;
                        if (!(__VLS_ctx.currentTrackId === track.id))
                            return;
                        __VLS_ctx.skipTrack(-1);
                    } },
                type: "button",
                ...{ class: "mini-ctrl-btn" },
                'aria-label': "Lagu sebelumnya",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
                width: "12",
                height: "12",
                viewBox: "0 0 16 16",
                fill: "none",
                'aria-hidden': "true",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                d: "M3.5 3.5V12.5",
                stroke: "currentColor",
                'stroke-width': "1.8",
                'stroke-linecap': "round",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                d: "M12.5 3.8L5.8 8L12.5 12.2V3.8Z",
                fill: "currentColor",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
                ...{ onClick: (...[$event]) => {
                        if (!(__VLS_ctx.filteredTracks.length > 0))
                            return;
                        if (!(__VLS_ctx.currentTrackId === track.id))
                            return;
                        __VLS_ctx.toggleTrackPlay(track);
                    } },
                type: "button",
                ...{ class: "mini-ctrl-btn is-primary" },
                'aria-label': (__VLS_ctx.isPlaying ? 'Jeda lagu' : 'Putar lagu'),
            });
            if (__VLS_ctx.isPlaying) {
                __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
                    width: "12",
                    height: "12",
                    viewBox: "0 0 16 16",
                    fill: "none",
                    'aria-hidden': "true",
                });
                __VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
                    x: "4",
                    y: "3.2",
                    width: "2.8",
                    height: "9.6",
                    rx: "1",
                    fill: "currentColor",
                });
                __VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
                    x: "9.2",
                    y: "3.2",
                    width: "2.8",
                    height: "9.6",
                    rx: "1",
                    fill: "currentColor",
                });
            }
            else {
                __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
                    width: "12",
                    height: "12",
                    viewBox: "0 0 16 16",
                    fill: "none",
                    'aria-hidden': "true",
                });
                __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                    d: "M4.5 3.2L13 8L4.5 12.8V3.2Z",
                    fill: "currentColor",
                });
            }
            __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
                ...{ onClick: (...[$event]) => {
                        if (!(__VLS_ctx.filteredTracks.length > 0))
                            return;
                        if (!(__VLS_ctx.currentTrackId === track.id))
                            return;
                        __VLS_ctx.skipTrack(1);
                    } },
                type: "button",
                ...{ class: "mini-ctrl-btn" },
                'aria-label': "Lagu berikutnya",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
                width: "12",
                height: "12",
                viewBox: "0 0 16 16",
                fill: "none",
                'aria-hidden': "true",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                d: "M12.5 3.5V12.5",
                stroke: "currentColor",
                'stroke-width': "1.8",
                'stroke-linecap': "round",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                d: "M3.5 3.8L10.2 8L3.5 12.2V3.8Z",
                fill: "currentColor",
            });
        }
        else {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
                ...{ onClick: (...[$event]) => {
                        if (!(__VLS_ctx.filteredTracks.length > 0))
                            return;
                        if (!!(__VLS_ctx.currentTrackId === track.id))
                            return;
                        __VLS_ctx.toggleTrackPlay(track);
                    } },
                type: "button",
                ...{ class: "mini-ctrl-btn is-primary" },
                'aria-label': ('Putar ' + track.title),
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
                width: "12",
                height: "12",
                viewBox: "0 0 16 16",
                fill: "none",
                'aria-hidden': "true",
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                d: "M4.5 3.2L13 8L4.5 12.8V3.2Z",
                fill: "currentColor",
            });
        }
    }
}
else {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "music-empty" },
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    id: "smooth-wrapper",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.canvas, __VLS_intrinsicElements.canvas)({
    ref: "thankYouFireworksEl",
    ...{ class: "thankyou-fireworks" },
    'aria-hidden': "true",
});
/** @type {typeof __VLS_ctx.thankYouFireworksEl} */ ;
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    id: "smooth-content",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "hero" },
    id: "hero",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "grid" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-1.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-4.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-3.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-5.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "shade" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "mid" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "hero-copy" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h1, __VLS_intrinsicElements.h1)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    ...{ class: "hero-wave" },
    width: "136",
    height: "14",
    viewBox: "0 0 136 14",
    fill: "none",
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    d: "M4,7 Q20,2.5 36,7 T68,7 T100,7 T132,7",
    stroke: "#fff",
    'stroke-width': "4.5",
    'stroke-linecap': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "sub" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "scroll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "scroll-bob" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    d: "M11.293 17.707L7.293 13.707C6.902 13.317 6.902 12.683 7.293 12.293C7.683 11.902 8.317 11.902 8.707 12.293L11 14.586V7C11 6.448 11.448 6 12 6C12.552 6 13 6.448 13 7V14.586L15.293 12.293C15.683 11.902 16.317 11.902 16.707 12.293C17.098 12.683 17.098 13.317 16.707 13.707L12.707 17.707C12.317 18.098 11.683 18.098 11.293 17.707Z",
    fill: "currentColor",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "intro" },
    id: "intro",
    'aria-label': "Pengenalan ELCIONE",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "intro-viewport" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "intro-inner" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "intro-hi-exit" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
    ...{ class: "intro-hi" },
    'aria-label': (__VLS_ctx.introHiText),
});
for (const [word] of __VLS_getVForSourceType((__VLS_ctx.introHiWords))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        key: (word.key),
        ...{ class: "intro-word" },
        'aria-hidden': "true",
    });
    for (const [ch, ci] of __VLS_getVForSourceType((word.chars))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            key: (ci),
            ...{ class: "intro-hi-ch" },
        });
        (ch);
    }
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "intro-desc-exit" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
    ...{ class: "intro-desc" },
    'aria-label': (__VLS_ctx.introDescText),
});
for (const [word] of __VLS_getVForSourceType((__VLS_ctx.introDescWords))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        key: (word.key),
        ...{ class: "intro-word" },
        'aria-hidden': "true",
    });
    for (const [ch, ci] of __VLS_getVForSourceType((word.chars))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            key: (ci),
            ...{ class: "intro-desc-ch" },
        });
        (ch);
    }
}
for (const [p] of __VLS_getVForSourceType((__VLS_ctx.introStackPhotos))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        key: (p.id),
        id: (p.id),
        ...{ class: "intro-stack-item" },
        'data-media-guard': "intro-photo",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "intro-stack-roll" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.img)({
        src: (p.src),
        alt: "Kenangan hangat ELCIONE",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "bab2" },
    id: "bab2",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "bab2-viewport" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "bab2-inner" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph" },
    id: "p1",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph-roll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-5.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph" },
    id: "p2",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph-roll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-3.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph" },
    id: "p3",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph-roll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-3.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph" },
    id: "p4",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph-roll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-2.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph" },
    id: "p5",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph-roll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-1.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph" },
    id: "p6",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph-roll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-1.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph" },
    id: "p8",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "ph-roll" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-3.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "title2-wrap" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
    id: "title2",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.toggleAmbience) },
    type: "button",
    ...{ class: "speaker-icon" },
    ...{ class: ({ 'is-active': __VLS_ctx.isAmbiencePlaying }) },
    'aria-label': (__VLS_ctx.isAmbiencePlaying ? 'Jeda suara ambience' : 'Putar suara ambience'),
    'aria-pressed': (__VLS_ctx.isAmbiencePlaying),
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "speaker-roll" },
});
if (__VLS_ctx.isAmbiencePlaying) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
        width: "64",
        height: "64",
        viewBox: "0 0 64 64",
        fill: "none",
        xmlns: "http://www.w3.org/2000/svg",
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
        x: "19",
        y: "15",
        width: "9",
        height: "34",
        rx: "4.5",
        fill: "#2b2620",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
        x: "36",
        y: "15",
        width: "9",
        height: "34",
        rx: "4.5",
        fill: "#2b2620",
    });
}
else {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
        ...{ class: "speaker-idle-svg" },
        width: "64",
        height: "64",
        viewBox: "0 0 64 64",
        fill: "none",
        xmlns: "http://www.w3.org/2000/svg",
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M12 25.5C12 23.567 13.567 22 15.5 22H21.5L32.8 13.5C34.45 12.26 36.8 13.44 36.8 15.5V48.5C36.8 50.56 34.45 51.74 32.8 50.5L21.5 42H15.5C13.567 42 12 40.433 12 38.5V25.5Z",
        fill: "#2b2620",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "wave-1" },
        d: "M43.5 24C46 26.8 47.2 29.5 47.2 32C47.2 34.5 46 37.2 43.5 40",
        stroke: "#2b2620",
        'stroke-width': "4",
        'stroke-linecap': "round",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "wave-2" },
        d: "M49.5 18C53.5 22.5 55 27.2 55 32C55 36.8 53.5 41.5 49.5 46",
        stroke: "#2b2620",
        'stroke-width': "4",
        'stroke-linecap': "round",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stamp" },
    'aria-label': "ordinary days, laughter we keep",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stamp-roll" },
});
for (const [line, li] of __VLS_getVForSourceType((__VLS_ctx.stampLines))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        key: (li),
        ...{ class: "stamp-line" },
    });
    for (const [ch, ci] of __VLS_getVForSourceType((line))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            key: (ci),
            ...{ class: "ch" },
        });
        (ch === ' ' ? '\u00A0' : ch);
    }
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "bab3" },
    id: "bab3",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    id: "track",
});
for (const [item] of __VLS_getVForSourceType((__VLS_ctx.bab3CardsData))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        key: (item.id),
        ...{ class: (['card', item.cls]) },
        ...{ style: ({ aspectRatio: item.ratio }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-exit" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-enter" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-3d" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-flip" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-face card-front" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
        src: (item.src),
        alt: "",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-shade" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-face card-back" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "card-back-note" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "card-back-rule" },
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "card-back-text" },
    });
    (item.note);
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stamp" },
    'aria-label': "into the dark, still laughing",
});
for (const [line, li] of __VLS_getVForSourceType((__VLS_ctx.bab3StampLines))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        key: ('b3-' + li),
        ...{ class: "stamp-line" },
    });
    for (const [ch, ci] of __VLS_getVForSourceType((line))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            key: (ci),
            ...{ class: "ch" },
        });
        (ch === ' ' ? '\u00A0' : ch);
    }
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "stories" },
    id: "stories",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
    ...{ class: "sr-only" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-stage" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-decor-clip" },
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-decor" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-kincir-wrap" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-kincir-spin" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img)({
    ...{ class: "stories-kincir" },
    src: "/kincir-merah.svg",
    alt: "",
    width: "1000",
    height: "1000",
    decoding: "async",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-kincir-blue-wrap" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-kincir-blue-spin" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img)({
    ...{ class: "stories-kincir-blue" },
    src: "/kincir-biru.svg",
    alt: "",
    width: "1000",
    height: "1000",
    decoding: "async",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-viewport" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    ...{ class: "stories-svg" },
    viewBox: "0 0 1200 3845",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    preserveAspectRatio: "xMidYMin meet",
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.defs, __VLS_intrinsicElements.defs)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.mask, __VLS_intrinsicElements.mask)({
    id: "trailDashMask",
    maskUnits: "userSpaceOnUse",
    x: "240",
    y: "340",
    width: "700",
    height: "3270",
    ...{ style: {} },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesTrailMaskPath",
    d: "\u004d\u0020\u0037\u0035\u0039\u002c\u0033\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0036\u0033\u0036\u002c\u0034\u0032\u0037\u0020\u0034\u0037\u0036\u002c\u0034\u0036\u0037\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0037\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0038\u0038\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0030\u0037\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0031\u0031\u0030\u0020\u0039\u0034\u0030\u002c\u0032\u0033\u0030\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0034\u0039\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0035\u0033\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0037\u0032\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0039\u0031\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0039\u0035\u0030\u0020\u0038\u0032\u0030\u002c\u0033\u0034\u0030\u0035\u0020\u0036\u0030\u0030\u002c\u0033\u0035\u0038\u0035",
    stroke: "#fff",
    'stroke-width': "12",
    'stroke-linecap': "butt",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.mask, __VLS_intrinsicElements.mask)({
    id: "sBridgeConsumeMask",
    maskUnits: "userSpaceOnUse",
    x: "570",
    y: "170",
    width: "420",
    height: "290",
    ...{ style: {} },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
    id: "sMaskPreRect",
    x: "580",
    y: "180",
    width: "400",
    height: "270",
    fill: "#fff",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "sBridgeMaskPath",
    d: "M 918,272 C 880,308 825,342 759,372 C 715.95,391.25 668.3675,408.6625 618.0104,423.723",
    stroke: "#fff",
    'stroke-width': "10",
    'stroke-linecap': "butt",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesTrackDashed",
    d: "\u004d\u0020\u0037\u0035\u0039\u002c\u0033\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0036\u0033\u0036\u002c\u0034\u0032\u0037\u0020\u0034\u0037\u0036\u002c\u0034\u0036\u0037\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0037\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0038\u0038\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0030\u0037\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0031\u0031\u0030\u0020\u0039\u0034\u0030\u002c\u0032\u0033\u0030\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0034\u0039\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0035\u0033\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0037\u0032\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0039\u0031\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0039\u0035\u0030\u0020\u0038\u0032\u0030\u002c\u0033\u0034\u0030\u0035\u0020\u0036\u0030\u0030\u002c\u0033\u0035\u0038\u0035",
    stroke: "#2b2620",
    'stroke-width': "2.5",
    'stroke-dasharray': "9 14",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
    mask: "url(#trailDashMask)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesTrack",
    d: "\u004d\u0020\u0037\u0035\u0039\u002c\u0033\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0036\u0033\u0036\u002c\u0034\u0032\u0037\u0020\u0034\u0037\u0036\u002c\u0034\u0036\u0037\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0037\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0038\u0038\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0030\u0037\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0031\u0031\u0030\u0020\u0039\u0034\u0030\u002c\u0032\u0033\u0030\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0034\u0039\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0035\u0033\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0037\u0032\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0039\u0031\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0039\u0035\u0030\u0020\u0038\u0032\u0030\u002c\u0033\u0034\u0030\u0035\u0020\u0036\u0030\u0030\u002c\u0033\u0035\u0038\u0035",
    stroke: "#2b2620",
    'stroke-width': "2.5",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "storiesTitleGroup",
    stroke: "#2b2620",
    'stroke-width': "3",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    ...{ class: "story-intro-wrap" },
});
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.storyLeadLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        key: ('if-' + li),
        ...{ class: "story-intro-fill" },
        d: (item.fillD),
        fill: "#2b2620",
        'fill-rule': "evenodd",
        stroke: "none",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-intro-fill" },
    d: (__VLS_ctx.storyFinalS.fillD),
    fill: "#2b2620",
    stroke: "none",
});
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.storyLeadLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        key: ('is-' + li),
        ...{ class: "story-intro-stroke" },
        d: (item.fillD),
        fill: "none",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-intro-stroke" },
    d: (__VLS_ctx.storyFinalS.fillD),
    fill: "none",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    ...{ class: "story-exit-wrap" },
});
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.storyLeadLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        key: ('ef-' + li),
        ...{ class: "story-exit-fill" },
        d: (item.fillD),
        fill: "#2b2620",
        'fill-rule': "evenodd",
        stroke: "none",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-exit-fill" },
    d: (__VLS_ctx.storyFinalS.fillD),
    fill: "#2b2620",
    stroke: "none",
});
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.storyLeadLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
        key: ('el-' + li),
        ...{ class: "story-exit-letter" },
    });
    for (const [b, bi] of __VLS_getVForSourceType((item.branches))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            key: ('eb-' + li + '-' + bi),
            ...{ class: "story-exit-branch" },
            d: (b),
            fill: "none",
        });
    }
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "sEraseTop",
    d: (__VLS_ctx.storyFinalS.eraseTop),
    fill: "none",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "sEraseMid",
    d: (__VLS_ctx.storyFinalS.eraseMid),
    fill: "none",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "sEraseBot",
    d: (__VLS_ctx.storyFinalS.eraseBot),
    fill: "none",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "storiesSWrap",
    mask: "url(#sBridgeConsumeMask)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storyMorphBridge",
    d: (__VLS_ctx.storyFinalS.morphOpen),
    fill: "none",
});
for (const [cl] of __VLS_getVForSourceType((__VLS_ctx.storyClusterList))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
        key: ('cl-' + cl.clusterId),
        id: ('story-cluster-' + cl.clusterId),
        ...{ class: "story-frame-wrap" },
        transform: (`translate(${cl.cx}, ${cl.cy})`),
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
        ...{ class: "story-cluster-exit" },
    });
    for (const [p] of __VLS_getVForSourceType((cl.piguras))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
            key: (p.id),
            ...{ class: "c-pigura-exit" },
            'data-pigura-exit': (p.id),
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
            ...{ class: "c-pigura-group" },
            'data-pigura': (p.id),
            'data-media-guard': "story-svg",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            ...{ class: "c-pigura-base" },
            d: "M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z",
            fill: "#f7f2e9",
            stroke: "#2b2620",
            'stroke-width': "3.5",
            'stroke-linejoin': "round",
        });
        for (const [item] of __VLS_getVForSourceType((p.items))) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
                key: (item.id),
                ...{ class: (['c-pigura-detail', 'phase-' + item.phaseGroup]) },
                d: (item.seedD),
                fill: (item.fill),
                stroke: (item.stroke || 'none'),
                'stroke-opacity': (item.strokeOpacity ?? 1),
                'stroke-width': (item.strokeWidth ?? 0),
            });
        }
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            ...{ class: "c-pigura-edge" },
            d: (p.rectD),
            fill: "none",
            stroke: (p.edgeStroke),
            'stroke-opacity': (p.edgeOpacity),
            'stroke-width': "0.9",
        });
    }
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesPlane",
    d: "M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z",
    fill: "#f7f2e9",
    stroke: "#2b2620",
    'stroke-width': "3.5",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.ol, __VLS_intrinsicElements.ol)({
    ...{ class: "stories-captions" },
    'aria-label': "Our Stories chapters",
});
for (const [cap] of __VLS_getVForSourceType((__VLS_ctx.storyCaptions))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.li, __VLS_intrinsicElements.li)({
        key: ('cap-' + cap.clusterId),
        'data-cluster': (cap.clusterId),
        ...{ class: "story-caption-slot" },
        ...{ style: ({
                left: cap.leftPct + '%',
                top: cap.topPct + '%',
                width: cap.widthPct + '%',
                textAlign: cap.align
            }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "story-caption-exit" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "story-caption" },
    });
    for (const [line, li] of __VLS_getVForSourceType((cap.lines))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            key: (li),
            ...{ class: "story-caption-line" },
        });
        (line);
        if (li === 0) {
            (' ');
        }
    }
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "bab4" },
    id: "bab4",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
    ...{ class: "sr-only" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    ...{ class: "bab4-title-svg" },
    viewBox: "0 0 1200 320",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "bab4TitleGroup",
    stroke: "#2b2620",
    'stroke-width': "3",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    ...{ class: "bab4-intro-wrap" },
});
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.videoTitleLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        key: ('b4if-' + li),
        ...{ class: "bab4-intro-fill" },
        d: (item.fillD),
        fill: "#2b2620",
        'fill-rule': "evenodd",
        stroke: "none",
    });
}
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.videoTitleLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        key: ('b4is-' + li),
        ...{ class: "bab4-intro-stroke" },
        d: (item.fillD),
        fill: "none",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    ...{ class: "bab4-exit-wrap" },
});
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.videoTitleLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        key: ('b4ef-' + li),
        ...{ class: "bab4-exit-fill" },
        d: (item.fillD),
        fill: "#2b2620",
        'fill-rule': "evenodd",
        stroke: "none",
    });
}
for (const [item, li] of __VLS_getVForSourceType((__VLS_ctx.videoTitleLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
        key: ('b4el-' + li),
        ...{ class: "bab4-exit-letter" },
    });
    for (const [b, bi] of __VLS_getVForSourceType((item.branches))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            key: ('b4eb-' + li + '-' + bi),
            ...{ class: "bab4-exit-branch" },
            d: (b),
            fill: "none",
        });
    }
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stack" },
});
for (const [vid] of __VLS_getVForSourceType((__VLS_ctx.bab4Videos))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.article, __VLS_intrinsicElements.article)({
        key: (vid.id),
        ...{ class: "vcard" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ onPointerenter: (...[$event]) => {
                __VLS_ctx.revealVideoControls(vid.id);
            } },
        ...{ onPointermove: (...[$event]) => {
                __VLS_ctx.revealVideoControls(vid.id);
            } },
        ...{ onPointerleave: (...[$event]) => {
                __VLS_ctx.hideVideoControlsOnLeave(vid.id);
            } },
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.toggleVideoPlay(vid.id);
            } },
        ref: ((el) => __VLS_ctx.setPlayerEl(vid.id, el)),
        ...{ class: "vcard-player" },
        ...{ class: ({
                'is-playing': __VLS_ctx.videoStates[vid.id]?.isPlaying,
                'is-controls-visible': __VLS_ctx.videoStates[vid.id]?.controlsVisible,
                'is-fullscreen': __VLS_ctx.fullscreenVideoId === vid.id
            }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.video, __VLS_intrinsicElements.video)({
        ...{ onPlay: (...[$event]) => {
                __VLS_ctx.onVideoPlayState(vid.id, true);
            } },
        ...{ onPause: (...[$event]) => {
                __VLS_ctx.onVideoPlayState(vid.id, false);
            } },
        ...{ onEnded: (...[$event]) => {
                __VLS_ctx.onVideoPlayState(vid.id, false);
            } },
        ...{ onLoadedmetadata: (...[$event]) => {
                __VLS_ctx.onVideoLoadedMeta(vid.id, $event);
            } },
        ...{ onTimeupdate: (...[$event]) => {
                __VLS_ctx.onVideoTimeUpdate(vid.id, $event);
            } },
        ref: ((el) => __VLS_ctx.setVideoEl(vid.id, el)),
        loop: true,
        playsinline: true,
        preload: "metadata",
        controlslist: "nodownload noremoteplayback",
        disablepictureinpicture: true,
        disableremoteplayback: true,
        'data-nosnippet': true,
        'data-media-noindex': "true",
        src: (vid.src),
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.toggleVideoPlay(vid.id);
            } },
        type: "button",
        ...{ class: "vcard-center-btn" },
        ...{ class: ({
                'is-visible': !__VLS_ctx.videoStates[vid.id]?.isPlaying || __VLS_ctx.videoStates[vid.id]?.controlsVisible
            }) },
        'aria-label': (__VLS_ctx.videoStates[vid.id]?.isPlaying ? 'Jeda video' : 'Putar video'),
    });
    if (__VLS_ctx.videoStates[vid.id]?.isPlaying) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
            width: "26",
            height: "26",
            viewBox: "0 0 26 26",
            fill: "none",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
            x: "6.6",
            y: "5.2",
            width: "4.8",
            height: "15.6",
            rx: "2.4",
            fill: "currentColor",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
            x: "14.6",
            y: "5.2",
            width: "4.8",
            height: "15.6",
            rx: "2.4",
            fill: "currentColor",
        });
    }
    else {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
            width: "26",
            height: "26",
            viewBox: "0 0 26 26",
            fill: "none",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            d: "M8.8 7.1C8.8 5.5 10.6 4.5 12 5.3L20.1 10.2C21.5 11 21.5 13 20.1 13.8L12 18.7C10.6 19.5 8.8 18.5 8.8 16.9V7.1Z",
            fill: "currentColor",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            d: "M12.2 7.5C13.6 8.3 15.1 9.2 16.4 10",
            stroke: "var(--surface-dark)",
            'stroke-width': "1.4",
            'stroke-linecap': "round",
            'stroke-opacity': "0.3",
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ onClick: () => { } },
        ...{ class: "vcard-controls" },
        ...{ class: ({ 'is-visible': (__VLS_ctx.videoStates[vid.id]?.isPlaying || __VLS_ctx.fullscreenVideoId === vid.id) && __VLS_ctx.videoStates[vid.id]?.controlsVisible }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "vcard-time" },
    });
    (__VLS_ctx.formatVideoTime(__VLS_ctx.videoStates[vid.id]?.currentTime ?? 0));
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ onPointerdown: (...[$event]) => {
                __VLS_ctx.startVideoScrub(vid.id, $event);
            } },
        ...{ onPointermove: (...[$event]) => {
                __VLS_ctx.moveVideoScrub(vid.id, $event);
            } },
        ...{ onPointerup: (...[$event]) => {
                __VLS_ctx.endVideoScrub(vid.id, $event);
            } },
        ...{ onPointercancel: (...[$event]) => {
                __VLS_ctx.endVideoScrub(vid.id, $event);
            } },
        ...{ class: "vcard-scrub" },
        role: "slider",
        tabindex: "0",
        'aria-label': "Geser durasi video",
        'aria-valuemin': (0),
        'aria-valuemax': (Math.round(__VLS_ctx.videoStates[vid.id]?.duration ?? 0)),
        'aria-valuenow': (Math.round(__VLS_ctx.videoStates[vid.id]?.currentTime ?? 0)),
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "vcard-scrub-rail" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "vcard-scrub-fill" },
        ...{ style: ({ width: __VLS_ctx.getVideoProgressPct(vid.id) + '%' }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "vcard-scrub-thumb" },
        ...{ style: ({ left: __VLS_ctx.getVideoProgressPct(vid.id) + '%' }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "vcard-time" },
    });
    (__VLS_ctx.formatVideoTime(__VLS_ctx.videoStates[vid.id]?.duration ?? 0));
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.toggleVideoFullscreen(vid.id);
            } },
        type: "button",
        ...{ class: "vcard-fs-btn" },
        'aria-label': (__VLS_ctx.fullscreenVideoId === vid.id ? 'Keluar layar penuh' : 'Perbesar video'),
    });
    if (__VLS_ctx.fullscreenVideoId === vid.id) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
            width: "18",
            height: "18",
            viewBox: "0 0 24 24",
            fill: "none",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            d: "M9.5 4.5V7.5C9.5 8.6 8.6 9.5 7.5 9.5H4.5M14.5 4.5V7.5C14.5 8.6 15.4 9.5 16.5 9.5H19.5M9.5 19.5V16.5C9.5 15.4 8.6 14.5 7.5 14.5H4.5M14.5 19.5V16.5C14.5 15.4 15.4 14.5 16.5 14.5H19.5",
            stroke: "currentColor",
            'stroke-width': "2.4",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
        });
    }
    else {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
            width: "18",
            height: "18",
            viewBox: "0 0 24 24",
            fill: "none",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            d: "M4.5 9.5V6.5C4.5 5.4 5.4 4.5 6.5 4.5H9.5M19.5 9.5V6.5C19.5 5.4 18.6 4.5 17.5 4.5H14.5M4.5 14.5V17.5C4.5 18.6 5.4 19.5 6.5 19.5H9.5M19.5 14.5V17.5C19.5 18.6 18.6 19.5 17.5 19.5H14.5",
            stroke: "currentColor",
            'stroke-width': "2.4",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "vcard-dim" },
        'aria-hidden': "true",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "bab5" },
    id: "bab5",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
    ...{ class: "sr-only" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "bab5-stage" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "bab5-viewport" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    ...{ class: "bab5-line-svg" },
    viewBox: "0 0 1000 520",
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.defs, __VLS_intrinsicElements.defs)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.mask, __VLS_intrinsicElements.mask)({
    id: "bab5GreenMask",
    maskUnits: "userSpaceOnUse",
    maskContentUnits: "userSpaceOnUse",
    x: "0",
    y: "0",
    width: "1000",
    height: "520",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
    x: "0",
    y: "0",
    width: "1000",
    height: "520",
    fill: "white",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
    id: "bab5MaskTopGap",
    x: "488",
    y: "233",
    width: "24",
    height: "0",
    fill: "black",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
    id: "bab5MaskMidGap",
    x: "488",
    y: "275",
    width: "24",
    height: "0",
    fill: "black",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
    id: "bab5MaskBotGap",
    x: "488",
    y: "308",
    width: "24",
    height: "0",
    fill: "black",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "drawPath",
    d: (__VLS_ctx.memberDrawPathExtendedD),
    fill: "none",
    stroke: "#35d461",
    'stroke-width': "5",
    'stroke-linecap': "round",
    mask: "url(#bab5GreenMask)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.circle)({
    id: "bab5BranchDot",
    cx: "500",
    cy: "275",
    r: "0",
    fill: "currentColor",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    ...{ class: "bab5-title-svg" },
    viewBox: "0 0 1520 731",
    'aria-hidden': "true",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.defs, __VLS_intrinsicElements.defs)({});
for (const [ltr] of __VLS_getVForSourceType((__VLS_ctx.memberTitleLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.clipPath, __VLS_intrinsicElements.clipPath)({
        key: (`clip-${ltr.id}`),
        id: (`bab5WaterClip-${ltr.id}`),
        clipPathUnits: "userSpaceOnUse",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "bab5-water-shape" },
        d: (ltr.waterStartD),
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.clipPath, __VLS_intrinsicElements.clipPath)({
    id: "bab5LeadCurtainClip",
    clipPathUnits: "userSpaceOnUse",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.rect)({
    id: "bab5LeadCurtainRect",
    x: "490",
    y: "340",
    width: "540",
    height: "90",
});
for (const [ltr] of __VLS_getVForSourceType((__VLS_ctx.memberTitleLetters))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
        key: (ltr.id),
        ...{ class: "bab5-letter-group" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "bab5-hollow-base" },
        d: (ltr.fillD),
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "2.1",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
        opacity: "0",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "bab5-water-fill" },
        d: (ltr.fillD),
        fill: "currentColor",
        'fill-rule': "evenodd",
        'clip-path': (`url(#bab5WaterClip-${ltr.id})`),
        opacity: "1",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "bab5-half-outer" },
        d: (ltr.halfOuterD),
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "2.1",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
        opacity: "0",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "bab5-half-inner" },
        d: (ltr.halfInnerD),
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "2.1",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
        opacity: "0",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "bab5UnifiedThread",
    d: (__VLS_ctx.memberUnifiedThreadFullD),
    fill: "none",
    stroke: "currentColor",
    'stroke-width': "2.1",
    'stroke-linecap': "round",
    opacity: "0",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "bab5LeadCurtainWrap",
    'clip-path': "url(#bab5LeadCurtainClip)",
    opacity: "1",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "bab5LeadLoremGroup",
    opacity: "0",
});
for (const [lg] of __VLS_getVForSourceType((__VLS_ctx.memberLeadGlyphs))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        key: (lg.id),
        ...{ class: "bab5-lorem-glyph" },
        d: (lg.ribbonSliceD),
        fill: "currentColor",
        'fill-opacity': "0",
        'fill-rule': "evenodd",
        stroke: "currentColor",
        'stroke-width': "1.8",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "bab5-names-stage" },
    'aria-label': "Daftar anggota ELCIONE",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
    ...{ class: "sr-only" },
});
(__VLS_ctx.memberLeadName);
for (const [grp] of __VLS_getVForSourceType((__VLS_ctx.memberBranchGroups))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        key: (grp.id),
        ...{ class: "bab5-name-slot bab5-branch-slot" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "member-name is-left is-row1" },
    });
    (grp.left[0]);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "member-name is-left is-row2" },
    });
    (grp.left[1]);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "member-name is-right is-row1" },
    });
    (grp.right[0]);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "member-name is-right is-row2" },
    });
    (grp.right[1]);
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "thankyou" },
    id: "thankyou",
    'aria-label': "Thank You",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "thankyou-stage" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "thankyou-exit" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
    ...{ class: "thankyou-title" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.footer, __VLS_intrinsicElements.footer)({
    ...{ class: "end" },
    'aria-label': "Footer ELCIONE",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-inner" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-top" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-brand" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "footer-wordmark" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "footer-sub" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-cols" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-col" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "footer-label" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.nav, __VLS_intrinsicElements.nav)({
    ...{ class: "footer-list" },
    'aria-label': "Navigasi footer",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToPictures) },
    type: "button",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToStories) },
    type: "button",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToMember) },
    type: "button",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-col" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "footer-label" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-list" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "footer-bottom" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "footer-left" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "footer-center" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.scrollToTop) },
    type: "button",
    ...{ class: "footer-right" },
});
/** @type {__VLS_StyleScopedClasses['nav-brand']} */ ;
/** @type {__VLS_StyleScopedClasses['nav-right']} */ ;
/** @type {__VLS_StyleScopedClasses['nav-links']} */ ;
/** @type {__VLS_StyleScopedClasses['music-anchor']} */ ;
/** @type {__VLS_StyleScopedClasses['island-play-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['nav-disc-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['nav-disc-img']} */ ;
/** @type {__VLS_StyleScopedClasses['nav-disc-fallback']} */ ;
/** @type {__VLS_StyleScopedClasses['music-popover']} */ ;
/** @type {__VLS_StyleScopedClasses['music-search-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['music-search']} */ ;
/** @type {__VLS_StyleScopedClasses['music-toolbar']} */ ;
/** @type {__VLS_StyleScopedClasses['music-total']} */ ;
/** @type {__VLS_StyleScopedClasses['shuffle-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['shuffle-tip']} */ ;
/** @type {__VLS_StyleScopedClasses['shuffle-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['music-list']} */ ;
/** @type {__VLS_StyleScopedClasses['music-item']} */ ;
/** @type {__VLS_StyleScopedClasses['track-cover']} */ ;
/** @type {__VLS_StyleScopedClasses['track-cover-fallback']} */ ;
/** @type {__VLS_StyleScopedClasses['track-meta']} */ ;
/** @type {__VLS_StyleScopedClasses['track-title']} */ ;
/** @type {__VLS_StyleScopedClasses['track-artist']} */ ;
/** @type {__VLS_StyleScopedClasses['track-controls']} */ ;
/** @type {__VLS_StyleScopedClasses['mini-ctrl-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['mini-ctrl-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['is-primary']} */ ;
/** @type {__VLS_StyleScopedClasses['mini-ctrl-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['mini-ctrl-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['is-primary']} */ ;
/** @type {__VLS_StyleScopedClasses['music-empty']} */ ;
/** @type {__VLS_StyleScopedClasses['thankyou-fireworks']} */ ;
/** @type {__VLS_StyleScopedClasses['hero']} */ ;
/** @type {__VLS_StyleScopedClasses['grid']} */ ;
/** @type {__VLS_StyleScopedClasses['shade']} */ ;
/** @type {__VLS_StyleScopedClasses['mid']} */ ;
/** @type {__VLS_StyleScopedClasses['hero-copy']} */ ;
/** @type {__VLS_StyleScopedClasses['hero-wave']} */ ;
/** @type {__VLS_StyleScopedClasses['sub']} */ ;
/** @type {__VLS_StyleScopedClasses['scroll']} */ ;
/** @type {__VLS_StyleScopedClasses['scroll-bob']} */ ;
/** @type {__VLS_StyleScopedClasses['intro']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-viewport']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-inner']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-hi-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-hi']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-word']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-hi-ch']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-desc-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-desc']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-word']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-desc-ch']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-stack-item']} */ ;
/** @type {__VLS_StyleScopedClasses['intro-stack-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['bab2']} */ ;
/** @type {__VLS_StyleScopedClasses['bab2-viewport']} */ ;
/** @type {__VLS_StyleScopedClasses['bab2-inner']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
/** @type {__VLS_StyleScopedClasses['ph-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
/** @type {__VLS_StyleScopedClasses['ph-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
/** @type {__VLS_StyleScopedClasses['ph-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
/** @type {__VLS_StyleScopedClasses['ph-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
/** @type {__VLS_StyleScopedClasses['ph-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
/** @type {__VLS_StyleScopedClasses['ph-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
/** @type {__VLS_StyleScopedClasses['ph-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['title2-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['speaker-icon']} */ ;
/** @type {__VLS_StyleScopedClasses['speaker-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['speaker-idle-svg']} */ ;
/** @type {__VLS_StyleScopedClasses['wave-1']} */ ;
/** @type {__VLS_StyleScopedClasses['wave-2']} */ ;
/** @type {__VLS_StyleScopedClasses['stamp']} */ ;
/** @type {__VLS_StyleScopedClasses['stamp-roll']} */ ;
/** @type {__VLS_StyleScopedClasses['stamp-line']} */ ;
/** @type {__VLS_StyleScopedClasses['ch']} */ ;
/** @type {__VLS_StyleScopedClasses['bab3']} */ ;
/** @type {__VLS_StyleScopedClasses['card-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card-flip']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-front']} */ ;
/** @type {__VLS_StyleScopedClasses['card-shade']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back-note']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back-rule']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back-text']} */ ;
/** @type {__VLS_StyleScopedClasses['stamp']} */ ;
/** @type {__VLS_StyleScopedClasses['stamp-line']} */ ;
/** @type {__VLS_StyleScopedClasses['ch']} */ ;
/** @type {__VLS_StyleScopedClasses['stories']} */ ;
/** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-stage']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-decor-clip']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-decor']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-kincir-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-kincir-spin']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-kincir']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-kincir-blue-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-kincir-blue-spin']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-kincir-blue']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-viewport']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-svg']} */ ;
/** @type {__VLS_StyleScopedClasses['story-intro-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-intro-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['story-intro-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['story-intro-stroke']} */ ;
/** @type {__VLS_StyleScopedClasses['story-intro-stroke']} */ ;
/** @type {__VLS_StyleScopedClasses['story-exit-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-exit-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['story-exit-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['story-exit-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-exit-branch']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-cluster-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['c-pigura-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['c-pigura-group']} */ ;
/** @type {__VLS_StyleScopedClasses['c-pigura-base']} */ ;
/** @type {__VLS_StyleScopedClasses['c-pigura-edge']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-captions']} */ ;
/** @type {__VLS_StyleScopedClasses['story-caption-slot']} */ ;
/** @type {__VLS_StyleScopedClasses['story-caption-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['story-caption']} */ ;
/** @type {__VLS_StyleScopedClasses['story-caption-line']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4']} */ ;
/** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-title-svg']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-intro-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-intro-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-intro-stroke']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-exit-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-exit-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-exit-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4-exit-branch']} */ ;
/** @type {__VLS_StyleScopedClasses['stack']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-player']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-center-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-controls']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-time']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-scrub']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-scrub-rail']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-scrub-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-scrub-thumb']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-time']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-fs-btn']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard-dim']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5']} */ ;
/** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-stage']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-viewport']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-line-svg']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-title-svg']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-water-shape']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-letter-group']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-hollow-base']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-water-fill']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-half-outer']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-half-inner']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-lorem-glyph']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-names-stage']} */ ;
/** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-name-slot']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5-branch-slot']} */ ;
/** @type {__VLS_StyleScopedClasses['member-name']} */ ;
/** @type {__VLS_StyleScopedClasses['is-left']} */ ;
/** @type {__VLS_StyleScopedClasses['is-row1']} */ ;
/** @type {__VLS_StyleScopedClasses['member-name']} */ ;
/** @type {__VLS_StyleScopedClasses['is-left']} */ ;
/** @type {__VLS_StyleScopedClasses['is-row2']} */ ;
/** @type {__VLS_StyleScopedClasses['member-name']} */ ;
/** @type {__VLS_StyleScopedClasses['is-right']} */ ;
/** @type {__VLS_StyleScopedClasses['is-row1']} */ ;
/** @type {__VLS_StyleScopedClasses['member-name']} */ ;
/** @type {__VLS_StyleScopedClasses['is-right']} */ ;
/** @type {__VLS_StyleScopedClasses['is-row2']} */ ;
/** @type {__VLS_StyleScopedClasses['thankyou']} */ ;
/** @type {__VLS_StyleScopedClasses['thankyou-stage']} */ ;
/** @type {__VLS_StyleScopedClasses['thankyou-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['thankyou-title']} */ ;
/** @type {__VLS_StyleScopedClasses['end']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-inner']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-top']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-brand']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-wordmark']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-sub']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-cols']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-col']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-label']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-list']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-col']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-label']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-list']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-bottom']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-left']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-center']} */ ;
/** @type {__VLS_StyleScopedClasses['footer-right']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            storyLeadLetters: storyLeadLetters,
            storyFinalS: storyFinalS,
            storyCaptions: storyCaptions,
            videoTitleLetters: videoTitleLetters,
            memberTitleLetters: memberTitleLetters,
            memberUnifiedThreadFullD: memberUnifiedThreadFullD,
            memberLeadGlyphs: memberLeadGlyphs,
            memberLeadName: memberLeadName,
            memberBranchGroups: memberBranchGroups,
            memberDrawPathExtendedD: memberDrawPathExtendedD,
            isIsland: isIsland,
            isHidden: isHidden,
            isMusicOpen: isMusicOpen,
            searchQuery: searchQuery,
            currentTrackId: currentTrackId,
            isPlaying: isPlaying,
            isShuffle: isShuffle,
            filteredTracks: filteredTracks,
            currentTrack: currentTrack,
            introHiText: introHiText,
            introDescText: introDescText,
            introHiWords: introHiWords,
            introDescWords: introDescWords,
            introStackPhotos: introStackPhotos,
            stampLines: stampLines,
            bab3StampLines: bab3StampLines,
            bab3CardsData: bab3CardsData,
            bab4Videos: bab4Videos,
            videoStates: videoStates,
            fullscreenVideoId: fullscreenVideoId,
            thankYouFireworksEl: thankYouFireworksEl,
            setVideoEl: setVideoEl,
            setPlayerEl: setPlayerEl,
            revealVideoControls: revealVideoControls,
            hideVideoControlsOnLeave: hideVideoControlsOnLeave,
            toggleVideoPlay: toggleVideoPlay,
            onVideoPlayState: onVideoPlayState,
            onVideoLoadedMeta: onVideoLoadedMeta,
            onVideoTimeUpdate: onVideoTimeUpdate,
            getVideoProgressPct: getVideoProgressPct,
            startVideoScrub: startVideoScrub,
            moveVideoScrub: moveVideoScrub,
            endVideoScrub: endVideoScrub,
            toggleVideoFullscreen: toggleVideoFullscreen,
            formatVideoTime: formatVideoTime,
            isAmbiencePlaying: isAmbiencePlaying,
            toggleAmbience: toggleAmbience,
            toggleTrackPlay: toggleTrackPlay,
            skipTrack: skipTrack,
            toggleMusicPopover: toggleMusicPopover,
            cancelAutoClose: cancelAutoClose,
            scheduleAutoClose: scheduleAutoClose,
            storyClusterList: storyClusterList,
            scrollToTop: scrollToTop,
            scrollToPictures: scrollToPictures,
            scrollToStories: scrollToStories,
            scrollToMember: scrollToMember,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
