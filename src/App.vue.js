import { computed, onMounted, onUnmounted, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { tracks } from './music/tracks';
import { ambienceSources } from './ambience/sounds';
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
        // bab 3 horizontal scrolling + animasi masuk vertikal + 3D perspektif mulus tanpa kedut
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
        const exactSGlyphPath = 'M909.94 290.32Q903.90 290.32 897.79 289.08Q891.69 287.84 886.56 285.41Q881.43 282.98 878.30 279.47Q875.17 275.96 875.17 271.32Q875.17 265.38 878.95 261.81Q882.73 258.25 887.80 258.46Q891.80 258.57 895.80 260.14Q899.79 261.70 903.95 263.22Q908.11 264.73 912.32 264.73Q916.53 264.73 918.15 263.65Q919.77 262.57 919.77 260.73Q919.77 258.57 917.50 257.17Q915.24 255.76 911.78 255.01L906.49 253.71Q898.28 251.77 891.80 249.34Q885.32 246.91 881.59 242.86Q877.87 238.81 877.87 232Q877.87 224.55 881.97 219.85Q886.08 215.16 893.10 213Q900.12 210.84 908.76 210.84Q917.61 210.84 924.31 212.67Q931 214.51 934.73 217.96Q938.46 221.42 938.46 226.39Q938.46 231.68 935.59 234.65Q932.73 237.62 927.98 237.62Q924.85 237.62 921.45 236.54Q918.04 235.46 914.32 234.43Q910.59 233.41 906.38 233.41Q902.60 233.41 900.66 234.54Q898.71 235.68 898.71 237.51Q898.71 239.78 901.30 240.86Q903.90 241.94 909.84 243.45L915.88 244.86Q923.34 246.69 928.95 249.28Q934.57 251.88 937.70 256.09Q940.83 260.30 940.83 267.10Q940.83 275.31 936.94 280.44Q933.06 285.57 926.14 287.95Q919.23 290.32 909.94 290.32Z';
        const storyTitleLetters = Array.from(document.querySelectorAll('#storiesTitleGroup .story-letter'));
        if (storyTrackEl && storyPlaneEl) {
            // Center simetris di (0,0) agar alignOrigin [0.5, 0.5] tepat di (cp.x, cp.y) tanpa offset
            const lineSeedData = 'M -26,0 L 26,0 L -26,0 L -12,0 L 12,0 L -12,0 Z';
            const planePathData = 'M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z';
            // Frame tengah-kanan dinaikkan sedikit (-35px) sesuai garis merah
            const frameCenterData = 'M -100,-110 L 100,-110 L 100,40 L -100,40 Z';
            // Bentuk garis awal lintasan (persis 35% pertama segmen 1 path) agar S tunggal Bagel Fat One langsung morph jadi garis track
            const trackHeadCurve = 'M 918,272 C 880,308 825,342 759,372';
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
            // Cari progress awal tepat di ujung trackHeadCurve (759, 372)
            let headP = 0.04;
            let headBestDist = Infinity;
            samples.forEach((s) => {
                if (s.p > 0.15)
                    return;
                const d = (s.x - 759) ** 2 + (s.y - 372) ** 2;
                if (d < headBestDist) {
                    headBestDist = d;
                    headP = s.p;
                }
            });
            const planeSpawnP = Math.min(checkpointProgress[0] - 0.02, headP + 0.005);
            // Awalnya track solid dan track putus-putus benar-benar tersembunyi (opacity: 0 pada dashed agar tidak bocor di bawah OUR STORIES)
            gsap.set(storyTrackEl, { drawSVG: '0% 0%', opacity: 1 });
            if (storyTrackDashedEl) {
                gsap.set(storyTrackDashedEl, { opacity: 0 });
            }
            if (storyTrailMaskEl) {
                gsap.set(storyTrailMaskEl, { drawSVG: '0% 0%' });
            }
            gsap.set(storyTitleLetters, {
                opacity: 0,
                strokeDasharray: 600,
                strokeDashoffset: 600,
                fill: 'rgba(43,38,32,0)'
            });
            if (storyBridgeEl) {
                gsap.set(storyBridgeEl, { attr: { d: exactSGlyphPath }, strokeWidth: 3 });
            }
            gsap.set('#stories .story-frame', { opacity: 0, scale: 0.88, transformOrigin: 'center center' });
            gsap.set(storyPlaneEl, {
                attr: { d: lineSeedData },
                opacity: 0,
                scale: 1,
                motionPath: {
                    path: storyTrackEl,
                    align: storyTrackEl,
                    alignOrigin: [0.5, 0.5],
                    autoRotate: true,
                    start: planeSpawnP,
                    end: planeSpawnP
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
            // Intro tunggal (bebas double S):
            // 1. Gores semua huruf kiri->kanan (termasuk S asli sebagai path) -> 2. Diam -> 3. O..E memudar ke S -> 4. S asli langsung morph menjadi garis awal lintasan
            const leadLetters = storyTitleLetters.slice(0, -1);
            const introTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '#storiesTitleGroup',
                    start: 'top 85%',
                    end: 'top 32%',
                    scrub: 1
                }
            });
            introTl
                .to(storyTitleLetters, {
                opacity: 1,
                strokeDashoffset: 0,
                stagger: 0.08,
                duration: 0.45,
                ease: 'none'
            })
                .to(storyTitleLetters, {
                fill: 'rgba(43,38,32,1)',
                stagger: 0.06,
                duration: 0.3,
                ease: 'power1.out'
            }, '-=0.35')
                .to({}, { duration: 0.35 })
                .to(storyTitleLetters, {
                fill: 'rgba(43,38,32,0)',
                stagger: 0.04,
                duration: 0.2,
                ease: 'power1.in'
            })
                .to(leadLetters, {
                strokeDashoffset: -600,
                opacity: 0,
                stagger: 0.05,
                duration: 0.3,
                ease: 'none'
            }, '-=0.16');
            if (storyBridgeEl) {
                introTl.to(storyBridgeEl, {
                    morphSVG: trackHeadCurve,
                    strokeWidth: 2.5,
                    stroke: '#2b2620',
                    duration: 0.45,
                    ease: 'power2.inOut'
                }, '-=0.08');
            }
            // 3. Pin .stories-stage di checkpoint: morphing ada DI DALAM storiesTl sehingga 100% sinkron saat maju maupun mundur ke atas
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
            const resetTrail = () => {
                gsap.set(storyTrackEl, { drawSVG: '0% 0%', opacity: 0 });
                if (storyTrackDashedEl)
                    gsap.set(storyTrackDashedEl, { opacity: 0 });
                if (storyTrailMaskEl)
                    gsap.set(storyTrailMaskEl, { drawSVG: '0% 0%' });
            };
            const storiesTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '.stories-stage',
                    start: 'top top',
                    end: '+=580%',
                    scrub: 1,
                    pin: true,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                    onLeaveBack: resetTrail,
                    onRefresh: (self) => {
                        if (self.progress <= 0.001)
                            resetTrail();
                    }
                }
            });
            // Awal: pastikan track solid & dashed tetap mati (opacity 0) sampai storiesTl benar-benar mulai (progress > 0.001)
            resetTrail();
            const spawnProxy = { p: 0 };
            storiesTl
                .to(spawnProxy, {
                p: 1,
                duration: 0.28,
                ease: 'power1.out',
                onUpdate: () => {
                    const st = storiesTl.scrollTrigger;
                    if (!st || st.progress <= 0.001) {
                        resetTrail();
                        if (storyBridgeEl)
                            gsap.set(storyBridgeEl, { opacity: 1 });
                        return;
                    }
                    const curP = headP + (planeSpawnP - headP) * spawnProxy.p;
                    gsap.set(storyTrackEl, {
                        opacity: 1,
                        drawSVG: `0% ${(curP * 100).toFixed(2)}%`
                    });
                    if (storyTrackDashedEl)
                        gsap.set(storyTrackDashedEl, { opacity: 0 });
                    if (storyBridgeEl)
                        gsap.set(storyBridgeEl, { opacity: spawnProxy.p < 0.15 ? 1 : 0 });
                }
            })
                .set(storyPlaneEl, { opacity: 1, immediateRender: false }, 0.04)
                .to(storyPlaneEl, {
                morphSVG: planePathData,
                duration: 0.24,
                ease: 'power2.out'
            }, 0.04);
            // 1. Terbang mengikuti track:
            //    - Didominasi garis solid panjang (4.6%)
            //    - Di belakang solid baru muncul bertahap 1..2..3 putus-putus (span 2.2%)
            //    - Opacity dimatikan ketika 0-length agar tidak meninggalkan titik nyangkut
            const syncTrailWindow = (head, segStart, progressInSeg, powerExp) => {
                const traveled = Math.max(0, head - segStart);
                const solidLen = 0.046;
                const dashSpan = 0.022;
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
            let prevP = planeSpawnP;
            checkpointProgress.forEach((nextP, idx) => {
                const cp = checkpoints[idx];
                const mainFrameSelector = `#story-cluster-${idx + 1} .story-frame-main`;
                const segOrigin = prevP;
                const segStart = idx === 0 ? 0 : segOrigin;
                const segLen = Math.max(0.001, nextP - segOrigin);
                const powerExp = idx % 2 === 0 ? 2.2 : 2.6;
                const flightProxy = { t: 0 };
                storiesTl
                    .to(flightProxy, {
                    t: 1,
                    duration: 1.25,
                    ease: 'none',
                    onUpdate: () => {
                        const curP = segOrigin + segLen * flightProxy.t;
                        syncTrailWindow(curP, segStart, flightProxy.t, powerExp);
                    }
                })
                    .to(storyPlaneEl, {
                    motionPath: {
                        path: storyTrackEl,
                        align: storyTrackEl,
                        alignOrigin: [0.5, 0.5],
                        autoRotate: true,
                        start: segOrigin,
                        end: nextP
                    },
                    duration: 1.25,
                    ease: 'none'
                }, '<');
                if (svgEl) {
                    storiesTl.to(svgEl, {
                        y: () => getStageY(cp.y),
                        duration: 1.25,
                        ease: 'none'
                    }, '<');
                }
                // 2. Stop di checkpoint: garis solid dipecah bertahap jadi garis putus-putus sambil menghabiskan diri masuk ke pesawat yang morphing jadi frame (tanpa titik sisa)
                const arriveSolidStart = Math.max(segStart, nextP - 0.046);
                const arriveDashStart = Math.max(segStart, arriveSolidStart - 0.012);
                const arriveProxy = { p: 0 };
                storiesTl
                    .to(storyPlaneEl, {
                    rotation: 0,
                    duration: 0.15,
                    ease: 'power2.out'
                })
                    .to(arriveProxy, {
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
                }, '<')
                    .to(storyPlaneEl, {
                    morphSVG: frameCenterData,
                    duration: 0.6,
                    ease: 'power2.inOut',
                    onComplete: () => toggleClusterExtras(idx, true),
                    onReverseComplete: () => toggleClusterExtras(idx, false)
                }, '<');
                storiesTl
                    .set(mainFrameSelector, { opacity: 1 })
                    .set(storyPlaneEl, { opacity: 0 })
                    .to({}, { duration: 0.35 });
                // 3. Scroll lanjut: pesawat muncul di jalur keluar kotak (mulai jejak baru dari outP)
                if (idx < checkpointProgress.length - 1) {
                    const outP = Math.min(1, nextP + 0.018);
                    storiesTl
                        .set(storyPlaneEl, {
                        morphSVG: planePathData,
                        scale: 0.22,
                        opacity: 0
                    })
                        .to(storyPlaneEl, {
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
                        ease: 'back.out(1.6)'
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
    __VLS_asFunctionalElement(__VLS_intrinsicElements.img)({
        src: (__VLS_ctx.currentTrack.cover),
        alt: "",
        ...{ class: "nav-disc-img" },
    });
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
        __VLS_asFunctionalElement(__VLS_intrinsicElements.img)({
            src: (track.cover),
            alt: (track.title),
        });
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
    width: "22",
    height: "34",
    viewBox: "0 0 22 34",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    d: "M11 0v28M3 21l8 9 8-9",
    stroke: "#fff",
    'stroke-width': "2.5",
    fill: "none",
    'stroke-linecap': "round",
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
    ...{ class: "card-enter" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-3d" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-1.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c2" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-enter" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-3d" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-5.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c3" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-enter" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-3d" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-4.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c4" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-enter" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-3d" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-2.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c5" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-enter" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-3d" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-3.jpg",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card c6" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-enter" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "card-3d" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.img, __VLS_intrinsicElements.img)({
    src: "/foto-3.jpg",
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
    d: "\u004d\u0020\u0039\u0031\u0038\u002c\u0032\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0038\u0031\u0030\u002c\u0033\u0037\u0035\u0020\u0035\u0036\u0030\u002c\u0034\u0036\u0030\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0036\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0035\u0035\u0030\u0020\u0038\u0038\u0030\u002c\u0031\u0037\u0034\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0031\u0037\u0038\u0030\u0020\u0039\u0034\u0030\u002c\u0031\u0039\u0037\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0031\u0036\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0032\u0030\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0033\u0039\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0035\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0036\u0032\u0030\u0020\u0038\u0032\u0030\u002c\u0032\u0038\u0032\u0030\u0020\u0036\u0030\u0030\u002c\u0033\u0030\u0030\u0030",
    stroke: "#fff",
    'stroke-width': "12",
    'stroke-linecap': "butt",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesTrackDashed",
    d: "\u004d\u0020\u0039\u0031\u0038\u002c\u0032\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0038\u0031\u0030\u002c\u0033\u0037\u0035\u0020\u0035\u0036\u0030\u002c\u0034\u0036\u0030\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0036\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0035\u0035\u0030\u0020\u0038\u0038\u0030\u002c\u0031\u0037\u0034\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0031\u0037\u0038\u0030\u0020\u0039\u0034\u0030\u002c\u0031\u0039\u0037\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0031\u0036\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0032\u0030\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0033\u0039\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0035\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0036\u0032\u0030\u0020\u0038\u0032\u0030\u002c\u0032\u0038\u0032\u0030\u0020\u0036\u0030\u0030\u002c\u0033\u0030\u0030\u0030",
    stroke: "#2b2620",
    'stroke-width': "2.5",
    'stroke-dasharray': "9 14",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
    mask: "url(#trailDashMask)",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storiesTrack",
    d: "\u004d\u0020\u0039\u0031\u0038\u002c\u0032\u0037\u0032\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0038\u0031\u0030\u002c\u0033\u0037\u0035\u0020\u0035\u0036\u0030\u002c\u0034\u0036\u0030\u0020\u0033\u0032\u0030\u002c\u0034\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0034\u0038\u0036\u0020\u0032\u0036\u0030\u002c\u0037\u0030\u0030\u0020\u0038\u0038\u0030\u002c\u0039\u0030\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0039\u0034\u0035\u0020\u0039\u0034\u0030\u002c\u0031\u0031\u0033\u0030\u0020\u0033\u0032\u0030\u002c\u0031\u0033\u0032\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0031\u0033\u0036\u0030\u0020\u0032\u0036\u0030\u002c\u0031\u0035\u0035\u0030\u0020\u0038\u0038\u0030\u002c\u0031\u0037\u0034\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0031\u0037\u0038\u0030\u0020\u0039\u0034\u0030\u002c\u0031\u0039\u0037\u0030\u0020\u0033\u0032\u0030\u002c\u0032\u0031\u0036\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0032\u0033\u0030\u002c\u0032\u0032\u0030\u0030\u0020\u0032\u0036\u0030\u002c\u0032\u0033\u0039\u0030\u0020\u0038\u0038\u0030\u002c\u0032\u0035\u0038\u0030\u000a\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0020\u0043\u0020\u0039\u0036\u0030\u002c\u0032\u0036\u0032\u0030\u0020\u0038\u0032\u0030\u002c\u0032\u0038\u0032\u0030\u0020\u0036\u0030\u0030\u002c\u0033\u0030\u0030\u0030",
    stroke: "#2b2620",
    'stroke-width': "2.5",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "storiesTitleGroup",
    'text-anchor': "middle",
    'font-family': "'Bagel Fat One', sans-serif",
    'font-size': "108",
    stroke: "#2b2620",
    'stroke-width': "3",
    'stroke-linecap': "round",
    'stroke-linejoin': "round",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "235",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "315",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "392",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "498",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "568",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "645",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "724",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "780",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.text, __VLS_intrinsicElements.text)({
    ...{ class: "story-letter" },
    x: "836",
    y: "290",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
    id: "storyMorphBridge",
    ...{ class: "story-letter" },
    d: "M909.94 290.32Q903.90 290.32 897.79 289.08Q891.69 287.84 886.56 285.41Q881.43 282.98 878.30 279.47Q875.17 275.96 875.17 271.32Q875.17 265.38 878.95 261.81Q882.73 258.25 887.80 258.46Q891.80 258.57 895.80 260.14Q899.79 261.70 903.95 263.22Q908.11 264.73 912.32 264.73Q916.53 264.73 918.15 263.65Q919.77 262.57 919.77 260.73Q919.77 258.57 917.50 257.17Q915.24 255.76 911.78 255.01L906.49 253.71Q898.28 251.77 891.80 249.34Q885.32 246.91 881.59 242.86Q877.87 238.81 877.87 232Q877.87 224.55 881.97 219.85Q886.08 215.16 893.10 213Q900.12 210.84 908.76 210.84Q917.61 210.84 924.31 212.67Q931 214.51 934.73 217.96Q938.46 221.42 938.46 226.39Q938.46 231.68 935.59 234.65Q932.73 237.62 927.98 237.62Q924.85 237.62 921.45 236.54Q918.04 235.46 914.32 234.43Q910.59 233.41 906.38 233.41Q902.60 233.41 900.66 234.54Q898.71 235.68 898.71 237.51Q898.71 239.78 901.30 240.86Q903.90 241.94 909.84 243.45L915.88 244.86Q923.34 246.69 928.95 249.28Q934.57 251.88 937.70 256.09Q940.83 260.30 940.83 267.10Q940.83 275.31 936.94 280.44Q933.06 285.57 926.14 287.95Q919.23 290.32 909.94 290.32Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.g, __VLS_intrinsicElements.g)({
    id: "story-cluster-1",
    ...{ class: "story-frame-wrap" },
    transform: "translate(320, 480)",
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
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c2']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c3']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c4']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c5']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['card']} */ ;
/** @type {__VLS_StyleScopedClasses['c6']} */ ;
/** @type {__VLS_StyleScopedClasses['card-enter']} */ ;
/** @type {__VLS_StyleScopedClasses['card-3d']} */ ;
/** @type {__VLS_StyleScopedClasses['stamp']} */ ;
/** @type {__VLS_StyleScopedClasses['stories']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-stage']} */ ;
/** @type {__VLS_StyleScopedClasses['stories-svg']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
/** @type {__VLS_StyleScopedClasses['story-letter']} */ ;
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
