import { computed, onMounted, onUnmounted, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { tracks } from './music/tracks';
import { ambienceSources } from './ambience/sounds';
import { storyLeadLetters, storyFinalS } from './stories/letters';
import { cluster1Piguras, buildPiguraData } from './stories/pigura';
gsap.registerPlugin(ScrollTrigger, ScrollSmoother, DrawSVGPlugin, MorphSVGPlugin, MotionPathPlugin);
const isIsland = ref(false);
const isHidden = ref(false);
const isMusicOpen = ref(false);
const searchQuery = ref('');
const currentTrackId = ref(null);
const isPlaying = ref(false);
const isShuffle = ref(false);
const filteredTracks = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    if (!q)
        return tracks;
    return tracks.filter((t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q));
});
const currentTrack = computed(() => tracks.find((t) => t.id === currentTrackId.value) ?? null);
const stampLines = ['ordinary days,', 'laughter we keep'];
const isAmbiencePlaying = ref(false);
let ambienceEl = null;
let audioEl = null;
let closeDelayTimer = null;
const syncNavbarMusicVolume = () => {
    if (audioEl) {
        audioEl.volume = isAmbiencePlaying.value ? 0.18 : 1;
    }
};
const toggleAmbience = () => {
    isAmbiencePlaying.value = !isAmbiencePlaying.value;
    syncNavbarMusicVolume();
    const src = ambienceSources[0];
    if (!src) {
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
        ambienceEl.volume = 0.85;
        ambienceEl.play().catch(() => { });
    }
    else if (ambienceEl) {
        ambienceEl.pause();
    }
};
const stopAudioEngine = () => {
    if (audioEl) {
        audioEl.pause();
        audioEl.onended = null;
    }
};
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
    syncNavbarMusicVolume();
    audioEl.play().catch(() => { });
};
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
const skipTrack = (dir) => {
    const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks;
    const next = pickNextTrack(list, currentTrackId.value, dir);
    if (!next)
        return;
    currentTrackId.value = next.id;
    isPlaying.value = true;
    startTrackAudio(next);
};
const toggleMusicPopover = () => {
    if (!isIsland.value)
        return;
    isMusicOpen.value = !isMusicOpen.value;
};
const cancelAutoClose = () => {
    if (closeDelayTimer !== null) {
        window.clearTimeout(closeDelayTimer);
        closeDelayTimer = null;
    }
};
const scheduleAutoClose = () => {
    cancelAutoClose();
    closeDelayTimer = window.setTimeout(() => {
        isMusicOpen.value = false;
    }, 220);
};
const c1PiguraList = cluster1Piguras.map((p) => buildPiguraData(p));
const hoverCleanups = [];
const handleKeyDown = (e) => {
    if (e.key === 'Escape' && isMusicOpen.value) {
        isMusicOpen.value = false;
    }
};
let smoother = null;
let ctx;
let lastScrollY = 0;
let downStartTime = null;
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
const scrollToTop = () => {
    if (smoother) {
        smoother.scrollTo(0, true);
    }
    else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};
const scrollToPictures = () => {
    if (smoother) {
        smoother.scrollTo('#bab2', true, 'top top');
    }
    else {
        document.querySelector('#bab2')?.scrollIntoView({ behavior: 'smooth' });
    }
};
const scrollToStories = () => {
    if (smoother) {
        smoother.scrollTo('#stories', true, 'top top');
    }
    else {
        document.querySelector('#stories')?.scrollIntoView({ behavior: 'smooth' });
    }
};
onMounted(() => {
    window.addEventListener('keydown', handleKeyDown);
    ctx = gsap.context(() => {
        // ScrollSmoother: transisi main ke bab 2 mulus berlapis parallax
        smoother = ScrollSmoother.create({
            wrapper: '#smooth-wrapper',
            content: '#smooth-content',
            smooth: 1.4,
            effects: true,
            onUpdate: (self) => handleScroll(self.scrollTop())
        });
        // transisi hero ke bab 2: hero diam melambat, teks memudar, mengecil, dan bergerak ke atas
        gsap.to('#hero .mid', { opacity: 0, y: -120, scale: .72, ease: 'none',
            scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('#hero .scroll', { opacity: 0, y: -60, ease: 'none',
            scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
        ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: '+=100%', pin: true, pinSpacing: false });
        gsap.fromTo('#bab2', { yPercent: 0 }, { yPercent: 0, ease: 'none' });
        // bab 2: judul "Pictures" muncul smooth di tengah saat halaman kosong, jeda dulu, lalu memudar & mengecil cepat di tempat sambil foto masuk 1 per 1
        gsap.set('.title2-wrap', { xPercent: -50, yPercent: -50 });
        gsap.fromTo('.title2-wrap', { opacity: 0, scale: .82, y: 40, filter: 'blur(10px)' }, { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out',
            scrollTrigger: { trigger: '#bab2', start: 'top 80%', end: 'top 10%', scrub: 1 } });
        const order = [1, 2, 3, 4, 5, 6, 8], tilts = { 1: 0, 2: -1, 3: 1, 4: 0, 5: 0, 6: 0, 8: 0 };
        const enterFrom = {
            1: { opacity: 0, y: -70, scale: .72, filter: 'blur(12px)' },
            2: { opacity: 0, x: -140, y: 30, rotate: -6, scale: .85, filter: 'blur(12px)' },
            3: { opacity: 0, x: 140, y: 30, rotate: 6, scale: .85, filter: 'blur(12px)' },
            4: { opacity: 0, y: 130, scale: .78, filter: 'blur(12px)' },
            5: { opacity: 0, x: 90, y: 50, scale: .55, rotate: 5, filter: 'blur(12px)' },
            6: { opacity: 0, x: -100, y: 100, scale: .75, rotate: -4, filter: 'blur(12px)' },
            8: { opacity: 0, scale: .55, y: 40, filter: 'blur(16px)' }
        };
        const tl2 = gsap.timeline({ scrollTrigger: { trigger: '#bab2', start: 'top top', end: '+=460%', scrub: 1, pin: true } });
        tl2.to({}, { duration: .8 });
        tl2.to('#title2', { opacity: 0, scale: .6, filter: 'blur(14px)', duration: 1.4, ease: 'power3.in', immediateRender: false });
        tl2.to({}, { duration: .6 });
        gsap.set('.bab2 .stamp .ch', { opacity: 0 });
        order.forEach((n, idx) => {
            tl2.fromTo('#p' + n, enterFrom[n], { opacity: 1, x: 0, y: 0, scale: 1, rotate: tilts[n], filter: 'blur(0px)', duration: 1, ease: 'power3.out' });
            if (idx === order.length - 1) {
                tl2.fromTo('.speaker-icon', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .9, ease: 'power3.out' }, '<');
                tl2.to('.bab2 .stamp', { opacity: 1, duration: .1,
                    onStart: () => { gsap.fromTo('.bab2 .stamp .ch', { opacity: 0 }, { opacity: 1, stagger: .03, duration: .02, ease: 'none', overwrite: true }); },
                    onReverseComplete: () => { gsap.set('.bab2 .stamp .ch', { opacity: 0 }); }
                }, '<');
            }
            tl2.to({}, { duration: .45 });
        });
        // transisi bab 2 ke bab 3: parallax menggelinding ke kiri/kanan (atas lebih cepat dari bawah) & background selayar berubah mulus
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
                x,
                y,
                rotation: rot,
                opacity: 0,
                ease: 'none',
                scrollTrigger: { trigger: '#bab3', start: 'top 95%', end: 'top 20%', scrub: true }
            });
        });
        gsap.fromTo('body, #smooth-wrapper, #bab2', { backgroundColor: '#f7f2e9' }, { backgroundColor: '#17140f', ease: 'none',
            scrollTrigger: { trigger: '#bab3', start: 'top 80%', end: 'top 20%', scrub: true } });
        gsap.to('body, #smooth-wrapper, #bab2', { backgroundColor: '#f7f2e9', ease: 'none', immediateRender: false,
            scrollTrigger: { trigger: '#stories', start: 'top 80%', end: 'top 20%', scrub: true } });
        // bab 3 horizontal scrolling + animasi masuk vertikal + 3D perspektif + hover GSAP 3D flip + exit parallax ke OUR STORIES
        const track = document.querySelector('#track');
        if (track) {
            const getScrollDist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
            const bab3Cards = Array.from(document.querySelectorAll('#bab3 .card'));
            const card3dList = bab3Cards
                .map((card) => ({ card, el: card.querySelector('.card-3d') }))
                .filter((item) => item.el !== null);
            card3dList.forEach(({ el }) => gsap.set(el, { transformOrigin: 'center center', transformPerspective: 1200, force3D: true }));
            const updateCards3D = () => {
                const vw = document.documentElement.clientWidth || window.innerWidth;
                const half = vw * 0.5;
                const span = vw * 0.65;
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
            gsap.fromTo('#bab3 .card-enter', { y: 80, scale: .92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, stagger: .06, ease: 'none', force3D: true,
                scrollTrigger: { trigger: '#bab3', start: 'top 90%', end: 'top 25%', scrub: true } });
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
                1: -360, // c2 (3:4 paling tinggi -> paling cepat ke atas)
                2: -310, // c3 (4:3)
                3: -220, // c4 (16:9 lebih rendah)
                4: -300, // c5 (4:3)
                5: -265 // c6 (16:10)
            };
            bab3Cards.forEach((card, idx) => {
                const exitEl = card.querySelector('.card-exit');
                if (!exitEl)
                    return;
                gsap.fromTo(exitEl, { y: 0, opacity: 1 }, {
                    y: cardExitOffsets[idx] ?? -280,
                    opacity: 0,
                    ease: 'none',
                    force3D: true,
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: '#storiesTitleGroup',
                        start: 'top 88%',
                        endTrigger: '.stories-stage',
                        end: 'top 12%',
                        scrub: true
                    }
                });
            });
            const bab3Stamp = document.querySelector('#bab3 .stamp');
            if (bab3Stamp) {
                gsap.fromTo(bab3Stamp, { y: 0, opacity: 1 }, {
                    y: -95,
                    opacity: 0,
                    ease: 'none',
                    force3D: true,
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: '#storiesTitleGroup',
                        start: 'top 88%',
                        endTrigger: '.stories-stage',
                        end: 'top 12%',
                        scrub: true
                    }
                });
            }
            updateCards3D();
        }
        // bab 4 stacked cards, kartu video menumpuk dan yang lama mengecil
        document.querySelectorAll('.vcard').forEach((card, i, cards) => {
            if (i === cards.length - 1)
                return;
            gsap.to(card, { scale: .92, rotate: -1.5, y: -14, filter: 'brightness(.75)', ease: 'none',
                scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top top+=120', scrub: true } });
        });
        // bab OUR STORIES: DrawSVG tulisan tangan -> S morph jadi pesawat kertas -> MotionPath + DrawSVG track + MorphSVG 7 checkpoint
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
        const storyExitLetterEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-exit-letter')).map((g) => Array.from(g.querySelectorAll('.story-exit-branch')));
        const sEraseTopEl = document.querySelector('#sEraseTop');
        const sEraseMidEl = document.querySelector('#sEraseMid');
        const sEraseBotEl = document.querySelector('#sEraseBot');
        if (storyTrackEl && storyPlaneEl) {
            // Center simetris persis di (0,0) & ukuran 0.1px dengan strokeWidth 2.5 sama persis dengan #storiesTrack sehingga 0% lompatan saat tutup/buka
            const centerSeedData = 'M 0,0 L 0.1,0 L 0,0 L 0,0 L 0,0 L 0,0 Z';
            const planePathData = 'M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z';
            // Frame tengah-kanan dinaikkan sedikit (-35px) sesuai garis merah
            const frameCenterData = 'M -100,-110 L 100,-110 L 100,40 L -100,40 Z';
            // De Casteljau u=0.35 split dari segmen 1 #storiesTrack (759,372)->(320,480); S terbuka dari sisi kiri ke kanan lalu merentang mulus tanpa menjadi pipih
            const extendedHeadCurve = 'M 918,272 C 880,308 825,342 759,372 C 715.95,391.25 668.3675,408.6625 618.0104,423.723';
            const sUncurlPair = MorphSVGPlugin.normalizeStrings(storyFinalS.morphOpen, extendedHeadCurve, { shapeIndex: 0 });
            const planeEmergePair = MorphSVGPlugin.normalizeStrings(centerSeedData, planePathData, { shapeIndex: 0 });
            const planeToFramePair = MorphSVGPlugin.normalizeStrings(planePathData, frameCenterData, {});
            // 7 checkpoint pada kelokan kiri-kanan melandai, tiap checkpoint berisi cluster 3 frame tumpang tindih
            const checkpoints = [
                { x: 320, y: 480 },
                { x: 880, y: 900 },
                { x: 320, y: 1320 },
                { x: 880, y: 1740 },
                { x: 320, y: 2160 },
                { x: 880, y: 2580 },
                { x: 600, y: 3000 }
            ];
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
            const ovPctStr = `${(p_ov * 100).toFixed(2)}%`;
            const measuredBridgeLen = sBridgeMaskPathEl?.getTotalLength() || 0;
            const bridgeTotalLen = measuredBridgeLen > 1 ? measuredBridgeLen : 188.648 + p_ov * totalLen;
            const bridgeHeadPct = Math.max(0, Math.min(100, ((bridgeTotalLen - p_ov * totalLen) / bridgeTotalLen) * 100));
            // Initial clean state (restored identically on scrub back to 0 without onLeaveBack snap)
            if (sMaskPreRectEl)
                gsap.set(sMaskPreRectEl, { opacity: 1 });
            if (sBridgeMaskPathEl)
                gsap.set(sBridgeMaskPathEl, { drawSVG: '0% 100%' });
            if (storiesSWrapEl)
                gsap.set(storiesSWrapEl, { opacity: 1 });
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
            gsap.set(storyTrackEl, { drawSVG: `${ovPctStr} ${ovPctStr}`, opacity: 0 });
            if (storyTrackDashedEl)
                gsap.set(storyTrackDashedEl, { opacity: 0 });
            if (storyTrailMaskEl)
                gsap.set(storyTrailMaskEl, { drawSVG: '0% 0%' });
            const c1PiguraGroups = Array.from(document.querySelectorAll('#story-cluster-1 .c1-pigura-group'));
            const c1PiguraBundles = c1PiguraList.map((pig, pi) => {
                const group = c1PiguraGroups[pi];
                const baseEl = group?.querySelector('.c1-pigura-base');
                const edgeEl = group?.querySelector('.c1-pigura-edge');
                const detailEls = group ? Array.from(group.querySelectorAll('.c1-pigura-detail')) : [];
                const basePair = MorphSVGPlugin.normalizeStrings(planePathData, pig.rectD, {});
                const itemPairs = pig.items.map((item) => MorphSVGPlugin.normalizeStrings(item.seedD, item.targetD, { shapeIndex: 0 }));
                return { group, baseEl, edgeEl, detailEls, pig, basePair, itemPairs };
            });
            gsap.set('#stories .story-frame', { opacity: 0, scale: 0.88, transformOrigin: 'center center' });
            gsap.set(c1PiguraGroups, { opacity: 0 });
            c1PiguraBundles.forEach(({ baseEl, edgeEl, detailEls, pig }) => {
                if (baseEl)
                    gsap.set(baseEl, { attr: { d: planePathData }, stroke: '#2b2620', fill: '#f7f2e9', strokeWidth: 3.5, strokeOpacity: 1 });
                if (edgeEl)
                    gsap.set(edgeEl, { opacity: 0 });
                detailEls.forEach((el, i) => gsap.set(el, { attr: { d: pig.items[i].seedD }, opacity: 0 }));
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
            const stageEl = document.querySelector('.stories-stage');
            const svgEl = document.querySelector('.stories-svg');
            const getStageY = (svgY) => {
                if (!stageEl)
                    return 0;
                const scale = stageEl.clientWidth / 1200;
                return Math.min(0, -(svgY * scale - window.innerHeight * 0.48));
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
            // Pin .stories-stage di checkpoint: exit outline kiri->kanan 2 arah, S buka kiri & merentang, + overlap ke track 100% sinkron maju/mundur
            const toggleClusterExtras = (idx, show) => {
                const extrasSelector = `#story-cluster-${idx + 1} .story-frame-extra`;
                gsap.to(extrasSelector, {
                    opacity: show ? 1 : 0,
                    scale: show ? 1 : 0.88,
                    stagger: show ? 0.08 : 0,
                    duration: show ? 0.28 : 0.16,
                    ease: 'power2.out',
                    overwrite: 'auto'
                });
            };
            const storiesTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '.stories-stage',
                    start: 'top top',
                    end: '+=620%',
                    scrub: true,
                    pin: true,
                    anticipatePin: 1,
                    invalidateOnRefresh: true
                }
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
                    const bridgeStartPct = w * bridgeHeadPct;
                    const bridgeEndPct = 100 - w * (100 - bridgeHeadPct);
                    const trackStartP = p_ov * (1 - w);
                    if (sBridgeMaskPathEl) {
                        gsap.set(sBridgeMaskPathEl, {
                            drawSVG: `${bridgeStartPct.toFixed(2)}% ${bridgeEndPct.toFixed(2)}%`
                        });
                    }
                    if (storiesSWrapEl) {
                        gsap.set(storiesSWrapEl, { opacity: w < 0.995 ? 1 : 0 });
                    }
                    gsap.set(storyTrackEl, {
                        opacity: head > trackStartP + 0.0005 ? 1 : 0,
                        drawSVG: `${(trackStartP * 100).toFixed(2)}% ${(head * 100).toFixed(2)}%`
                    });
                    if (storyTrackDashedEl)
                        gsap.set(storyTrackDashedEl, { opacity: 0 });
                    if (storyTrailMaskEl)
                        gsap.set(storyTrailMaskEl, { drawSVG: '0% 0%' });
                    return;
                }
                if (storiesSWrapEl) {
                    gsap.set(storiesSWrapEl, { opacity: 0 });
                }
                if (isFirstSeg && sBridgeMaskPathEl) {
                    gsap.set(sBridgeMaskPathEl, {
                        drawSVG: `${bridgeHeadPct.toFixed(2)}% ${bridgeHeadPct.toFixed(2)}%`
                    });
                }
                const traveled = Math.max(0, head - segStart);
                const solidStart = traveled <= solidLen ? segStart : head - solidLen;
                gsap.set(storyTrackEl, {
                    opacity: head > solidStart + 0.0005 ? 1 : 0,
                    drawSVG: `${(solidStart * 100).toFixed(2)}% ${(head * 100).toFixed(2)}%`
                });
                if (storyTrailMaskEl && storyTrackDashedEl) {
                    if (traveled <= solidLen) {
                        gsap.set(storyTrackDashedEl, { opacity: 0 });
                        gsap.set(storyTrailMaskEl, {
                            drawSVG: `${(segStart * 100).toFixed(2)}% ${(segStart * 100).toFixed(2)}%`
                        });
                    }
                    else {
                        const minDashStart = Math.max(segStart, solidStart - dashSpan);
                        const eased = Math.pow(Math.max(0, Math.min(1, progressInSeg)), powerExp);
                        const dashStart = minDashStart + (solidStart - minDashStart) * eased * 0.45;
                        const hasDash = solidStart - dashStart > 0.001;
                        gsap.set(storyTrackDashedEl, { opacity: hasDash ? 1 : 0 });
                        gsap.set(storyTrailMaskEl, {
                            drawSVG: `${(dashStart * 100).toFixed(2)}% ${(solidStart * 100).toFixed(2)}%`
                        });
                    }
                }
            };
            // Terbang langsung mulai dari ujung extendedHeadCurve (618.0104, 423.723) sambil membuka sayap
            let prevP = p_ov;
            checkpointProgress.forEach((nextP, idx) => {
                const cp = checkpoints[idx];
                const mainFrameSelector = `#story-cluster-${idx + 1} .story-frame-main`;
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
                storiesTl
                    .to(flightProxy, {
                    t: 1,
                    duration: flightDur,
                    ease: 'none',
                    onUpdate: () => {
                        const curP = segOrigin + segLen * flightProxy.t;
                        if (idx === 0) {
                            const showPlane = flightProxy.t > 0.01 && curP >= p_ov + 0.0005;
                            gsap.set(storyPlaneEl, { opacity: showPlane ? 1 : 0 });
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
                if (svgEl) {
                    storiesTl.to(svgEl, {
                        y: () => getStageY(cp.y),
                        duration: flightDur,
                        ease: 'none'
                    }, '<');
                }
                // 2. Stop di checkpoint: garis solid dipecah bertahap jadi garis putus-putus sambil menghabiskan diri masuk ke pesawat yang morphing jadi pigura
                const arriveSolidStart = Math.max(segStart, nextP - 0.046);
                const arriveDashStart = Math.max(segStart, arriveSolidStart - 0.012);
                const arriveProxy = { p: 0 };
                storiesTl.to(storyPlaneEl, {
                    rotation: 0,
                    duration: 0.15,
                    ease: 'power2.out'
                });
                const morphStartT = Math.max(0, storiesTl.duration() - 0.15);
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
                        gsap.set(storyTrackEl, {
                            opacity: hasSolid ? 1 : 0,
                            drawSVG: `${(curSolidStart * 100).toFixed(2)}% ${(nextP * 100).toFixed(2)}%`
                        });
                        if (storyTrailMaskEl && storyTrackDashedEl) {
                            gsap.set(storyTrackDashedEl, { opacity: hasDash ? 1 : 0 });
                            gsap.set(storyTrailMaskEl, {
                                drawSVG: `${(curDashStart * 100).toFixed(2)}% ${(curSolidStart * 100).toFixed(2)}%`
                            });
                        }
                    }
                }, morphStartT);
                if (idx === 0) {
                    // Swapping atomik tepat di bentuk pesawat agar 0% bayangan transparan:
                    // 1) 3 garis pesawat mengembang simetris menjadi 3 kotak simetris (belakang -> tengah -> depan)
                    // 2) Tepat dari tepi & pusat masing-masing kotak, bingkai 3D & placeholder hijau mengekstrusi masuk secara geometris tanpa shadow & tanpa ghost fade
                    storiesTl
                        .fromTo(storyPlaneEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, morphStartT)
                        .fromTo(c1PiguraGroups, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, morphStartT);
                    c1PiguraBundles.forEach(({ baseEl, edgeEl, detailEls, pig, basePair, itemPairs }, pi) => {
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
                                // Samar-samar berubah ke warna target pigura sejak kotak mulai memekar dari pesawat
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
                    storiesTl.to({}, { duration: 0.35 }, morphStartT + 0.76);
                }
                else {
                    storiesTl
                        .fromTo(storyPlaneEl, { attr: { d: planePathData } }, {
                        morphSVG: { shape: frameCenterData, precompile: planeToFramePair },
                        duration: 0.6,
                        ease: 'power2.inOut',
                        immediateRender: false,
                        onComplete: () => toggleClusterExtras(idx, true),
                        onReverseComplete: () => toggleClusterExtras(idx, false)
                    }, morphStartT);
                    storiesTl
                        .set(mainFrameSelector, { opacity: 1 })
                        .set(storyPlaneEl, { opacity: 0 })
                        .to({}, { duration: 0.35 });
                }
                // 3. Scroll lanjut: pesawat muncul di jalur keluar kotak (mulai jejak baru dari outP)
                if (idx < checkpointProgress.length - 1) {
                    const outP = Math.min(1, nextP + 0.018);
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
        }
        // bab 5 DrawSVG garis menggambar menuju Our Member
        gsap.fromTo('#drawPath', { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none',
            scrollTrigger: { trigger: '#bab5', start: 'top 80%', end: 'bottom 60%', scrub: 1 } });
    });
});
onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown);
    hoverCleanups.splice(0).forEach((fn) => fn());
    stopAudioEngine();
    cancelAutoClose();
    if (audioEl) {
        audioEl.src = '';
        audioEl = null;
    }
    if (ambienceEl) {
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
__VLS_asFunctionalElement(__VLS_intrinsicElements.h1, __VLS_intrinsicElements.h1)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "line" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "sub" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "scroll" },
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
    ...{ class: "bab2" },
    id: "bab2",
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
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c1" },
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
    src: "/foto-1.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-shade" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-face card-back" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c2" },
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
    src: "/foto-5.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-shade" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-face card-back" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c3" },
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
    src: "/foto-4.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-shade" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-face card-back" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c4" },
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
    src: "/foto-2.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-shade" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-face card-back" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c5" },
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
    src: "/foto-3.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-shade" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-face card-back" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c6" },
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
    src: "/foto-3.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-shade" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-face card-back" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stamp" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.br, __VLS_intrinsicElements.br)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "stories" },
    id: "stories",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stories-stage" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    ...{ class: "stories-svg" },
    viewBox: "0 0 1200 3260",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    preserveAspectRatio: "xMidYMin meet",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.defs, __VLS_intrinsicElements.defs)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.mask, __VLS_intrinsicElements.mask)({
    id: "trailDashMask",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesTrailMaskPath",
    d: "\u004d\u0020\u0037\u0035\u0039\u002c\u0033\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0036\u0033\u0036\u002c\u0034\u0032\u0037\u0020\u0034\u0037\u0036\u002c\u0034\u0036\u0037\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0036\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0035\u0035\u0030\u0020\u0038\u0038\u0030\u002c\u0031\u0037\u0034\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0031\u0037\u0038\u0030\u0020\u0039\u0034\u0030\u002c\u0031\u0039\u0037\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0031\u0036\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0032\u0030\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0033\u0039\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0035\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0036\u0032\u0030\u0020\u0038\u0032\u0030\u002c\u0032\u0038\u0032\u0030\u0020\u0036\u0030\u0030\u002c\u0033\u0030\u0030\u0030",
    stroke: "#fff",
    'stroke-width': "12",
    'stroke-linecap': "butt",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.mask, __VLS_intrinsicElements.mask)({
    id: "sBridgeConsumeMask",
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
    d: "\u004d\u0020\u0037\u0035\u0039\u002c\u0033\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0036\u0033\u0036\u002c\u0034\u0032\u0037\u0020\u0034\u0037\u0036\u002c\u0034\u0036\u0037\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0036\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0035\u0035\u0030\u0020\u0038\u0038\u0030\u002c\u0031\u0037\u0034\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0031\u0037\u0038\u0030\u0020\u0039\u0034\u0030\u002c\u0031\u0039\u0037\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0031\u0036\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0032\u0030\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0033\u0039\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0035\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0036\u0032\u0030\u0020\u0038\u0032\u0030\u002c\u0032\u0038\u0032\u0030\u0020\u0036\u0030\u0030\u002c\u0033\u0030\u0030\u0030",
    stroke: "#2b2620",
    'stroke-width': "2.5",
    'stroke-dasharray': "9 14",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
    mask: "url(#trailDashMask)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesTrack",
    d: "\u004d\u0020\u0037\u0035\u0039\u002c\u0033\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0036\u0033\u0036\u002c\u0034\u0032\u0037\u0020\u0034\u0037\u0036\u002c\u0034\u0036\u0037\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0036\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0035\u0035\u0030\u0020\u0038\u0038\u0030\u002c\u0031\u0037\u0034\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0031\u0037\u0038\u0030\u0020\u0039\u0034\u0030\u002c\u0031\u0039\u0037\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0031\u0036\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0032\u0030\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0033\u0039\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0035\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0036\u0032\u0030\u0020\u0038\u0032\u0030\u002c\u0032\u0038\u0032\u0030\u0020\u0036\u0030\u0030\u002c\u0033\u0030\u0030\u0030",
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
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-1",
    ...{ class: "story-frame-wrap" },
    transform: "translate(320, 480)",
});
for (const [p] of __VLS_getVForSourceType((__VLS_ctx.c1PiguraList))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
        key: (p.id),
        ...{ class: "c1-pigura-group" },
        'data-pigura': (p.id),
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "c1-pigura-base" },
        d: "M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z",
        fill: "#f7f2e9",
        stroke: "#2b2620",
        'stroke-width': "3.5",
        'stroke-linejoin': "round",
    });
    for (const [item] of __VLS_getVForSourceType((p.items))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
            key: (item.id),
            ...{ class: (['c1-pigura-detail', 'phase-' + item.phaseGroup]) },
            d: (item.seedD),
            fill: (item.fill),
            stroke: (item.stroke || 'none'),
            'stroke-opacity': (item.strokeOpacity ?? 1),
            'stroke-width': (item.strokeWidth ?? 0),
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        ...{ class: "c1-pigura-edge" },
        d: (p.rectD),
        fill: "none",
        stroke: (p.edgeStroke),
        'stroke-opacity': (p.edgeOpacity),
        'stroke-width': "0.9",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-2",
    ...{ class: "story-frame-wrap" },
    transform: "translate(880, 900)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M 45,-160 L 215,-160 L 215,40 L 45,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-main" },
    d: "M -100,-110 L 100,-110 L 100,40 L -100,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -5,10 L 175,10 L 175,180 L -5,180 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-3",
    ...{ class: "story-frame-wrap" },
    transform: "translate(320, 1320)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -215,-160 L -45,-160 L -45,40 L -215,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-main" },
    d: "M -100,-110 L 100,-110 L 100,40 L -100,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -175,10 L 5,10 L 5,180 L -175,180 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-4",
    ...{ class: "story-frame-wrap" },
    transform: "translate(880, 1740)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M 45,-160 L 215,-160 L 215,40 L 45,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-main" },
    d: "M -100,-110 L 100,-110 L 100,40 L -100,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -5,10 L 175,10 L 175,180 L -5,180 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-5",
    ...{ class: "story-frame-wrap" },
    transform: "translate(320, 2160)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -215,-160 L -45,-160 L -45,40 L -215,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-main" },
    d: "M -100,-110 L 100,-110 L 100,40 L -100,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -175,10 L 5,10 L 5,180 L -175,180 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-6",
    ...{ class: "story-frame-wrap" },
    transform: "translate(880, 2580)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M 45,-160 L 215,-160 L 215,40 L 45,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-main" },
    d: "M -100,-110 L 100,-110 L 100,40 L -100,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -5,10 L 175,10 L 175,180 L -5,180 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-7",
    ...{ class: "story-frame-wrap" },
    transform: "translate(600, 3000)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -165,-145 L 5,-145 L 5,45 L -165,45 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-main" },
    d: "M -100,-110 L 100,-110 L 100,40 L -100,40 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    ...{ class: "story-frame story-frame-extra" },
    d: "M -5,15 L 165,15 L 165,185 L -5,185 Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesPlane",
    d: "M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z",
    fill: "#f7f2e9",
    stroke: "#2b2620",
    'stroke-width': "3.5",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "bab4" },
    id: "bab4",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "stack" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "vcard" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.video, __VLS_intrinsicElements.video)({
    autoplay: true,
    muted: true,
    loop: true,
    playsinline: true,
    src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "vcard" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.video, __VLS_intrinsicElements.video)({
    autoplay: true,
    muted: true,
    loop: true,
    playsinline: true,
    src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "vcard" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.video, __VLS_intrinsicElements.video)({
    autoplay: true,
    muted: true,
    loop: true,
    playsinline: true,
    src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "vcard" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.video, __VLS_intrinsicElements.video)({
    autoplay: true,
    muted: true,
    loop: true,
    playsinline: true,
    src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "bab5" },
    id: "bab5",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
    viewBox: "0 0 1000 520",
    ...{ style: {} },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "drawPath",
    d: "M120,60 C60,300 420,420 560,240 C680,90 420,60 520,300 C600,480 900,420 940,140",
    fill: "none",
    stroke: "#35d461",
    'stroke-width': "5",
    'stroke-linecap': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "end" },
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
/** @type {__VLS_StyleScopedClasses['hero']} */ ;
/** @type {__VLS_StyleScopedClasses['grid']} */ ;
/** @type {__VLS_StyleScopedClasses['shade']} */ ;
/** @type {__VLS_StyleScopedClasses['mid']} */ ;
/** @type {__VLS_StyleScopedClasses['line']} */ ;
/** @type {__VLS_StyleScopedClasses['sub']} */ ;
/** @type {__VLS_StyleScopedClasses['scroll']} */ ;
/** @type {__VLS_StyleScopedClasses['bab2']} */ ;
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
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c1']} */ ;
/** @type {__VLS_StyleScopedClasses['card-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card-flip']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-front']} */ ;
/** @type {__VLS_StyleScopedClasses['card-shade']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c2']} */ ;
/** @type {__VLS_StyleScopedClasses['card-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card-flip']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-front']} */ ;
/** @type {__VLS_StyleScopedClasses['card-shade']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c3']} */ ;
/** @type {__VLS_StyleScopedClasses['card-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card-flip']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-front']} */ ;
/** @type {__VLS_StyleScopedClasses['card-shade']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c4']} */ ;
/** @type {__VLS_StyleScopedClasses['card-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card-flip']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-front']} */ ;
/** @type {__VLS_StyleScopedClasses['card-shade']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c5']} */ ;
/** @type {__VLS_StyleScopedClasses['card-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card-flip']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-front']} */ ;
/** @type {__VLS_StyleScopedClasses['card-shade']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c6']} */ ;
/** @type {__VLS_StyleScopedClasses['card-exit']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card-flip']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-front']} */ ;
/** @type {__VLS_StyleScopedClasses['card-shade']} */ ;
/** @type {__VLS_StyleScopedClasses['card-face']} */ ;
/** @type {__VLS_StyleScopedClasses['card-back']} */ ;
/** @type {__VLS_StyleScopedClasses['stamp']} */ ;
/** @type {__VLS_StyleScopedClasses['stories']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-stage']} */ ;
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
/** @type {__VLS_StyleScopedClasses['c1-pigura-group']} */ ;
/** @type {__VLS_StyleScopedClasses['c1-pigura-base']} */ ;
/** @type {__VLS_StyleScopedClasses['c1-pigura-edge']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-main']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-main']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-main']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-main']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-main']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-main']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame']} */ ;
/** @type {__VLS_StyleScopedClasses['story-frame-extra']} */ ;
/** @type {__VLS_StyleScopedClasses['bab4']} */ ;
/** @type {__VLS_StyleScopedClasses['stack']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard']} */ ;
/** @type {__VLS_StyleScopedClasses['vcard']} */ ;
/** @type {__VLS_StyleScopedClasses['bab5']} */ ;
/** @type {__VLS_StyleScopedClasses['end']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            storyLeadLetters: storyLeadLetters,
            storyFinalS: storyFinalS,
            isIsland: isIsland,
            isHidden: isHidden,
            isMusicOpen: isMusicOpen,
            searchQuery: searchQuery,
            currentTrackId: currentTrackId,
            isPlaying: isPlaying,
            isShuffle: isShuffle,
            filteredTracks: filteredTracks,
            currentTrack: currentTrack,
            stampLines: stampLines,
            isAmbiencePlaying: isAmbiencePlaying,
            toggleAmbience: toggleAmbience,
            toggleTrackPlay: toggleTrackPlay,
            skipTrack: skipTrack,
            toggleMusicPopover: toggleMusicPopover,
            cancelAutoClose: cancelAutoClose,
            scheduleAutoClose: scheduleAutoClose,
            c1PiguraList: c1PiguraList,
            scrollToTop: scrollToTop,
            scrollToPictures: scrollToPictures,
            scrollToStories: scrollToStories,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
