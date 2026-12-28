<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { tracks, type Track } from './music/tracks'
import { ambienceSources } from './ambience/sounds'
gsap.registerPlugin(ScrollTrigger, ScrollSmoother, DrawSVGPlugin, MorphSVGPlugin, MotionPathPlugin)

const isIsland = ref(false)
const isHidden = ref(false)
const isMusicOpen = ref(false)
const searchQuery = ref('')
const currentTrackId = ref<number | null>(null)
const isPlaying = ref(false)
const isShuffle = ref(false)

const filteredTracks = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return tracks
  return tracks.filter(
    (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
  )
})

const currentTrack = computed(
  () => tracks.find((t) => t.id === currentTrackId.value) ?? null
)

const stampLines = ['ordinary days,', 'laughter we keep']
const isAmbiencePlaying = ref(false)
let ambienceEl: HTMLAudioElement | null = null

let audioEl: HTMLAudioElement | null = null
let closeDelayTimer: number | null = null

const syncNavbarMusicVolume = () => {
  if (audioEl) {
    audioEl.volume = isAmbiencePlaying.value ? 0.18 : 1
  }
}

const toggleAmbience = () => {
  isAmbiencePlaying.value = !isAmbiencePlaying.value
  syncNavbarMusicVolume()

  const src = ambienceSources[0]
  if (!src) {
    return
  }

  if (isAmbiencePlaying.value) {
    if (!ambienceEl) {
      ambienceEl = new Audio(src)
      ambienceEl.onended = () => {
        isAmbiencePlaying.value = false
        syncNavbarMusicVolume()
      }
    }
    ambienceEl.volume = 0.85
    ambienceEl.play().catch(() => {})
  } else if (ambienceEl) {
    ambienceEl.pause()
  }
}

const stopAudioEngine = () => {
  if (audioEl) {
    audioEl.pause()
    audioEl.onended = null
  }
}

const pickNextTrack = (list: Track[], currentId: number | null, dir: -1 | 1 = 1): Track | null => {
  if (list.length === 0) return null
  if (list.length === 1) return list[0]
  if (isShuffle.value) {
    const candidates = list.filter((t) => t.id !== currentId)
    return candidates[Math.floor(Math.random() * candidates.length)]
  }
  const idx = list.findIndex((t) => t.id === currentId)
  const nextIdx = idx === -1 ? 0 : (idx + dir + list.length) % list.length
  return list[nextIdx]
}

const advanceNextTrack = (current: Track) => {
  if (!isPlaying.value) return
  const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks
  if (list.length <= 1) {
    startTrackAudio(current)
    return
  }
  const nextTrack = pickNextTrack(list, current.id, 1)
  if (!nextTrack) return
  currentTrackId.value = nextTrack.id
  startTrackAudio(nextTrack)
}

const startTrackAudio = (track: Track) => {
  stopAudioEngine()
  if (!audioEl) {
    audioEl = new Audio()
  }
  const targetHref = new URL(track.src, window.location.href).href
  if (audioEl.src !== targetHref) {
    audioEl.src = track.src
  } else {
    audioEl.currentTime = 0
  }
  audioEl.onended = () => advanceNextTrack(track)
  syncNavbarMusicVolume()
  audioEl.play().catch(() => {})
}

const toggleTrackPlay = (track: Track) => {
  if (currentTrackId.value === track.id) {
    if (isPlaying.value) {
      isPlaying.value = false
      stopAudioEngine()
    } else {
      isPlaying.value = true
      startTrackAudio(track)
    }
    return
  }
  currentTrackId.value = track.id
  isPlaying.value = true
  startTrackAudio(track)
}

const skipTrack = (dir: -1 | 1) => {
  const list = filteredTracks.value.length > 0 ? filteredTracks.value : tracks
  const next = pickNextTrack(list, currentTrackId.value, dir)
  if (!next) return
  currentTrackId.value = next.id
  isPlaying.value = true
  startTrackAudio(next)
}

const toggleMusicPopover = () => {
  if (!isIsland.value) return
  isMusicOpen.value = !isMusicOpen.value
}

const cancelAutoClose = () => {
  if (closeDelayTimer !== null) {
    window.clearTimeout(closeDelayTimer)
    closeDelayTimer = null
  }
}

const scheduleAutoClose = () => {
  cancelAutoClose()
  closeDelayTimer = window.setTimeout(() => {
    isMusicOpen.value = false
  }, 220)
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isMusicOpen.value) {
    isMusicOpen.value = false
  }
}

let smoother: ScrollSmoother | null = null
let ctx: gsap.Context
let lastScrollY = 0
let downStartTime: number | null = null

const handleScroll = (currentY: number) => {
  const nextIsland = currentY > 30
  if (!nextIsland && isMusicOpen.value) {
    isMusicOpen.value = false
  }
  isIsland.value = nextIsland

  if (currentY <= 30) {
    isHidden.value = false
    downStartTime = null
    lastScrollY = currentY
    return
  }

  if (currentY > lastScrollY + 1) {
    // Scrolling down
    if (downStartTime === null) {
      downStartTime = Date.now()
    } else if (Date.now() - downStartTime >= 5000) {
      isHidden.value = true
      isMusicOpen.value = false
    }
  } else if (currentY < lastScrollY - 2) {
    // Scrolling up even a little bit
    isHidden.value = false
    downStartTime = null
  }

  lastScrollY = currentY
}

const scrollToTop = () => {
  if (smoother) {
    smoother.scrollTo(0, true)
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const scrollToPictures = () => {
  if (smoother) {
    smoother.scrollTo('#bab2', true, 'top top')
  } else {
    document.querySelector('#bab2')?.scrollIntoView({ behavior: 'smooth' })
  }
}

const scrollToStories = () => {
  if (smoother) {
    smoother.scrollTo('#stories', true, 'top top')
  } else {
    document.querySelector('#stories')?.scrollIntoView({ behavior: 'smooth' })
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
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
gsap.to('#hero .mid',{opacity:0,y:-120,scale:.72,ease:'none',
  scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true}});
gsap.to('#hero .scroll',{opacity:0,y:-60,ease:'none',
  scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true}});
ScrollTrigger.create({trigger:'#hero',start:'top top',end:'+=100%',pin:true,pinSpacing:false});
gsap.fromTo('#bab2',{yPercent:0},{yPercent:0,ease:'none'});
// bab 2: judul "Pictures" muncul smooth di tengah saat halaman kosong, jeda dulu, lalu memudar & mengecil cepat di tempat sambil foto masuk 1 per 1
gsap.set('.title2-wrap', { xPercent: -50, yPercent: -50 });
gsap.fromTo('.title2-wrap',
  { opacity: 0, scale: .82, y: 40, filter: 'blur(10px)' },
  { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out',
    scrollTrigger: { trigger: '#bab2', start: 'top 80%', end: 'top 10%', scrub: 1 } }
);
const order=[1,2,3,4,5,6,8],tilts: Record<number, number> = {1:0,2:-1,3:1,4:0,5:0,6:0,8:0};
const enterFrom: Record<number, gsap.TweenVars> = {
  1: { opacity:0, y:-70, scale:.72, filter:'blur(12px)' },
  2: { opacity:0, x:-140, y:30, rotate:-6, scale:.85, filter:'blur(12px)' },
  3: { opacity:0, x:140, y:30, rotate:6, scale:.85, filter:'blur(12px)' },
  4: { opacity:0, y:130, scale:.78, filter:'blur(12px)' },
  5: { opacity:0, x:90, y:50, scale:.55, rotate:5, filter:'blur(12px)' },
  6: { opacity:0, x:-100, y:100, scale:.75, rotate:-4, filter:'blur(12px)' },
  8: { opacity:0, scale:.55, y:40, filter:'blur(16px)' }
};
const tl2=gsap.timeline({scrollTrigger:{trigger:'#bab2',start:'top top',end:'+=460%',scrub:1,pin:true}});
tl2.to({},{duration:.8});
tl2.to('#title2',{opacity:0,scale:.6,filter:'blur(14px)',duration:1.4,ease:'power3.in',immediateRender:false});
tl2.to({},{duration:.6});
gsap.set('.bab2 .stamp .ch', { opacity: 0 });
order.forEach((n, idx)=>{
  tl2.fromTo('#p'+n, enterFrom[n],
    {opacity:1,x:0,y:0,scale:1,rotate:tilts[n],filter:'blur(0px)',duration:1,ease:'power3.out'});
  if (idx === order.length - 1) {
    tl2.fromTo('.speaker-icon',{opacity:0,y:24},{opacity:1,y:0,duration:.9,ease:'power3.out'},'<');
    tl2.to('.bab2 .stamp',{opacity:1,duration:.1,
      onStart:()=>{ gsap.fromTo('.bab2 .stamp .ch',{opacity:0},{opacity:1,stagger:.03,duration:.02,ease:'none',overwrite:true}) },
      onReverseComplete:()=>{ gsap.set('.bab2 .stamp .ch',{opacity:0}) }
    },'<');
  }
  tl2.to({},{duration:.45});
});
// transisi bab 2 ke bab 3: parallax menggelinding ke kiri/kanan (atas lebih cepat dari bawah) & background selayar berubah mulus
const exitRolls: Array<{ sel: string; x: number; y: number; rot: number }> = [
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
gsap.fromTo('body, #smooth-wrapper, #bab2',{backgroundColor:'#f7f2e9'},{backgroundColor:'#17140f',ease:'none',
  scrollTrigger:{trigger:'#bab3',start:'top 80%',end:'top 20%',scrub:true}});
gsap.to('body, #smooth-wrapper, #bab2',{backgroundColor:'#f7f2e9',ease:'none',immediateRender:false,
  scrollTrigger:{trigger:'#stories',start:'top 80%',end:'top 20%',scrub:true}});
// bab 3 horizontal scrolling + animasi masuk vertikal + 3D perspektif mulus tanpa kedut
const track=document.querySelector('#track');
if (track) {
  const getScrollDist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
  const bab3Cards = Array.from(document.querySelectorAll('#bab3 .card')) as HTMLElement[];
  const card3dList = bab3Cards
    .map((card) => ({ card, el: card.querySelector('.card-3d') as HTMLElement | null }))
    .filter((item): item is { card: HTMLElement; el: HTMLElement } => item.el !== null);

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

  gsap.to(track,{x:()=>-getScrollDist(),ease:'none',force3D:true,
    onUpdate: updateCards3D,
    scrollTrigger:{trigger:'#bab3',start:'top top',end:()=>'+='+getScrollDist(),scrub:true,pin:true,anticipatePin:1,invalidateOnRefresh:true,
      onEnter: updateCards3D,
      onEnterBack: updateCards3D,
      onRefresh: updateCards3D
    }});

  gsap.fromTo('#bab3 .card-enter',
    { y: 80, scale: .92, opacity: 0 },
    { y: 0, scale: 1, opacity: 1, stagger: .06, ease: 'none', force3D: true,
      scrollTrigger: { trigger: '#bab3', start: 'top 90%', end: 'top 25%', scrub: true } }
  );

  updateCards3D();
}
// bab 4 stacked cards, kartu video menumpuk dan yang lama mengecil
document.querySelectorAll('.vcard').forEach((card,i,cards)=>{
  if(i===cards.length-1)return;
  gsap.to(card,{scale:.92,rotate:-1.5,y:-14,filter:'brightness(.75)',ease:'none',
    scrollTrigger:{trigger:cards[i+1],start:'top bottom',end:'top top+=120',scrub:true}});
});

// bab OUR STORIES: DrawSVG tulisan tangan -> S morph jadi pesawat kertas -> MotionPath + DrawSVG track + MorphSVG 7 checkpoint
const storyTrackEl = document.querySelector('#storiesTrack') as SVGPathElement | null;
const storyTrackDashedEl = document.querySelector('#storiesTrackDashed') as SVGPathElement | null;
const storyTrailMaskEl = document.querySelector('#storiesTrailMaskPath') as SVGPathElement | null;
const storyPlaneEl = document.querySelector('#storiesPlane') as SVGPathElement | null;
const storyBridgeEl = document.querySelector('#storyMorphBridge') as SVGPathElement | null;
const exactSGlyphPath = 'M909.94 290.32Q903.90 290.32 897.79 289.08Q891.69 287.84 886.56 285.41Q881.43 282.98 878.30 279.47Q875.17 275.96 875.17 271.32Q875.17 265.38 878.95 261.81Q882.73 258.25 887.80 258.46Q891.80 258.57 895.80 260.14Q899.79 261.70 903.95 263.22Q908.11 264.73 912.32 264.73Q916.53 264.73 918.15 263.65Q919.77 262.57 919.77 260.73Q919.77 258.57 917.50 257.17Q915.24 255.76 911.78 255.01L906.49 253.71Q898.28 251.77 891.80 249.34Q885.32 246.91 881.59 242.86Q877.87 238.81 877.87 232Q877.87 224.55 881.97 219.85Q886.08 215.16 893.10 213Q900.12 210.84 908.76 210.84Q917.61 210.84 924.31 212.67Q931 214.51 934.73 217.96Q938.46 221.42 938.46 226.39Q938.46 231.68 935.59 234.65Q932.73 237.62 927.98 237.62Q924.85 237.62 921.45 236.54Q918.04 235.46 914.32 234.43Q910.59 233.41 906.38 233.41Q902.60 233.41 900.66 234.54Q898.71 235.68 898.71 237.51Q898.71 239.78 901.30 240.86Q903.90 241.94 909.84 243.45L915.88 244.86Q923.34 246.69 928.95 249.28Q934.57 251.88 937.70 256.09Q940.83 260.30 940.83 267.10Q940.83 275.31 936.94 280.44Q933.06 285.57 926.14 287.95Q919.23 290.32 909.94 290.32Z';
const storyTitleLetters = Array.from(document.querySelectorAll('#storiesTitleGroup .story-letter')) as SVGGeometryElement[];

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
  const samples: Array<{ p: number; x: number; y: number }> = [];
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
      if (s.p < minP) return;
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
    if (s.p > 0.15) return;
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

  const stageEl = document.querySelector('.stories-stage') as HTMLElement | null;
  const svgEl = document.querySelector('.stories-svg') as SVGSVGElement | null;
  const getStageY = (svgY: number) => {
    if (!stageEl) return 0;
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
  const toggleClusterExtras = (idx: number, show: boolean) => {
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
    if (storyTrackDashedEl) gsap.set(storyTrackDashedEl, { opacity: 0 });
    if (storyTrailMaskEl) gsap.set(storyTrailMaskEl, { drawSVG: '0% 0%' });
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
        if (self.progress <= 0.001) resetTrail();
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
          if (storyBridgeEl) gsap.set(storyBridgeEl, { opacity: 1 });
          return;
        }
        const curP = headP + (planeSpawnP - headP) * spawnProxy.p;
        gsap.set(storyTrackEl, {
          opacity: 1,
          drawSVG: `0% ${(curP * 100).toFixed(2)}%`
        });
        if (storyTrackDashedEl) gsap.set(storyTrackDashedEl, { opacity: 0 });
        if (storyBridgeEl) gsap.set(storyBridgeEl, { opacity: spawnProxy.p < 0.15 ? 1 : 0 });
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
  const syncTrailWindow = (head: number, segStart: number, progressInSeg: number, powerExp: number) => {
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
      } else {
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
    } else {
      prevP = nextP;
    }
  });
}
// bab 5 DrawSVG garis menggambar menuju Our Member
gsap.fromTo('#drawPath',{drawSVG:'0%'},{drawSVG:'100%',ease:'none',
  scrollTrigger:{trigger:'#bab5',start:'top 80%',end:'bottom 60%',scrub:1}});

}) })
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  stopAudioEngine()
  cancelAutoClose()
  if (audioEl) {
    audioEl.src = ''
    audioEl = null
  }
  if (ambienceEl) {
    ambienceEl.pause()
    ambienceEl.src = ''
    ambienceEl = null
  }
  ctx?.revert()
})
</script>
<template>

<header id="island" :class="{ 'is-island': isIsland, 'is-hidden': isHidden }">
  <button type="button" class="nav-brand" @click="scrollToTop">ELCIONE</button>
  <div class="nav-right">
    <nav class="nav-links" aria-label="Primary">
      <button type="button" @click="scrollToPictures">Pictures</button>
      <button type="button" @click="scrollToStories">Stories</button>
      <button type="button">OUR MEMBER</button>
    </nav>
    <div
      class="music-anchor"
      :class="{ 'is-visible': isIsland }"
      @mouseenter="cancelAutoClose"
      @mouseleave="scheduleAutoClose"
    >
      <button
        type="button"
        class="island-play-btn"
        :class="{ 'is-playing': isPlaying && currentTrack }"
        :aria-label="isMusicOpen ? 'Tutup pemutar musik' : 'Buka pemutar musik'"
        :aria-expanded="isMusicOpen"
        :tabindex="isIsland ? 0 : -1"
        @click="toggleMusicPopover"
      >
        <span v-if="currentTrack && isPlaying" class="nav-disc-wrap" aria-hidden="true">
          <img :src="currentTrack.cover" alt="" class="nav-disc-img" />
        </span>
        <svg v-else width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4.5 3.2L13 8L4.5 12.8V3.2Z" fill="currentColor"/>
        </svg>
      </button>

      <div
        class="music-popover"
        :class="{ 'is-open': isMusicOpen && isIsland }"
        role="dialog"
        aria-label="Pilihan lagu"
      >
        <div class="music-search-wrap">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="4.8" stroke="currentColor" stroke-width="1.6"/>
            <path d="M10.8 10.8L14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
          <input
            v-model="searchQuery"
            type="search"
            class="music-search"
            placeholder="Cari lagu..."
            aria-label="Cari lagu"
          />
        </div>

        <div class="music-toolbar">
          <span class="music-total">Total Music: {{ filteredTracks.length }}</span>
          <div class="shuffle-wrap">
            <span class="shuffle-tip" role="tooltip">
              {{ isShuffle ? 'Klik for sequential' : 'Klik for shuffle' }}
            </span>
            <button
              type="button"
              class="shuffle-btn"
              :class="{ 'is-active': isShuffle }"
              :aria-label="isShuffle ? 'Matikan acak lagu' : 'Acak lagu'"
              :aria-pressed="isShuffle"
              @click="isShuffle = !isShuffle"
            >
              <svg v-if="isShuffle" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M11.5 2.5L14 4.75L11.5 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2 4.75H5.2C6.4 4.75 7.2 5.4 8 6.5L9.2 8.2C10 9.3 10.8 11.25 12.2 11.25H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M11.5 9L14 11.25L11.5 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2 11.25H5.2C6.2 11.25 7 10.7 7.7 9.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M8.8 6.2C9.5 5.3 10.4 4.75 11.8 4.75H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
              </svg>
              <svg v-else width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2.5 5H13.5M13.5 5L11 2.8M13.5 5L11 7.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2.5 11H13.5M13.5 11L11 8.8M13.5 11L11 13.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        </div>

        <ul v-if="filteredTracks.length > 0" class="music-list">
          <li
            v-for="track in filteredTracks"
            :key="track.id"
            class="music-item"
            :class="{ 'is-active': currentTrackId === track.id }"
          >
            <div
              class="track-cover"
              :class="{
                'is-circle': currentTrackId === track.id && isPlaying,
                'is-spinning': currentTrackId === track.id && isPlaying
              }"
            >
              <img :src="track.cover" :alt="track.title" />
            </div>

            <div class="track-meta">
              <div class="track-title">{{ track.title }}</div>
              <div class="track-artist">{{ track.artist }}</div>
            </div>

            <div class="track-controls">
              <template v-if="currentTrackId === track.id">
                <button
                  type="button"
                  class="mini-ctrl-btn"
                  aria-label="Lagu sebelumnya"
                  @click="skipTrack(-1)"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M3.5 3.5V12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M12.5 3.8L5.8 8L12.5 12.2V3.8Z" fill="currentColor"/>
                  </svg>
                </button>
                <button
                  type="button"
                  class="mini-ctrl-btn is-primary"
                  :aria-label="isPlaying ? 'Jeda lagu' : 'Putar lagu'"
                  @click="toggleTrackPlay(track)"
                >
                  <svg v-if="isPlaying" width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <rect x="4" y="3.2" width="2.8" height="9.6" rx="1" fill="currentColor"/>
                    <rect x="9.2" y="3.2" width="2.8" height="9.6" rx="1" fill="currentColor"/>
                  </svg>
                  <svg v-else width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M4.5 3.2L13 8L4.5 12.8V3.2Z" fill="currentColor"/>
                  </svg>
                </button>
                <button
                  type="button"
                  class="mini-ctrl-btn"
                  aria-label="Lagu berikutnya"
                  @click="skipTrack(1)"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M12.5 3.5V12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M3.5 3.8L10.2 8L3.5 12.2V3.8Z" fill="currentColor"/>
                  </svg>
                </button>
              </template>
              <button
                v-else
                type="button"
                class="mini-ctrl-btn is-primary"
                :aria-label="'Putar ' + track.title"
                @click="toggleTrackPlay(track)"
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M4.5 3.2L13 8L4.5 12.8V3.2Z" fill="currentColor"/>
                </svg>
              </button>
            </div>
          </li>
        </ul>

        <div v-else class="music-empty">Lagu tidak ditemukan</div>
      </div>
    </div>
  </div>
</header>
<div id="smooth-wrapper"><div id="smooth-content">
<section class="hero" id="hero">
<div class="grid"><img src="/foto-1.jpg"><img src="/foto-4.jpg"><img src="/foto-3.jpg"><img src="/foto-5.jpg"></div>
<div class="shade"></div>
<div class="mid"><h1>ELCIONE</h1><div class="line"></div><div class="sub">OURS MEMORY</div></div>
<div class="scroll">Scroll<svg width="22" height="34" viewBox="0 0 22 34"><path d="M11 0v28M3 21l8 9 8-9" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg></div>
</section>
<section class="bab2" id="bab2">
<div class="bab2-inner">
<div class="ph" id="p1"><div class="ph-roll"><img src="/foto-5.jpg"></div></div>
<div class="ph" id="p2"><div class="ph-roll"><img src="/foto-3.jpg"></div></div>
<div class="ph" id="p3"><div class="ph-roll"><img src="/foto-3.jpg"></div></div>
<div class="ph" id="p4"><div class="ph-roll"><img src="/foto-2.jpg"></div></div>
<div class="ph" id="p5"><div class="ph-roll"><img src="/foto-1.jpg"></div></div>
<div class="ph" id="p6"><div class="ph-roll"><img src="/foto-1.jpg"></div></div>
<div class="ph" id="p8"><div class="ph-roll"><img src="/foto-3.jpg"></div></div>
<div class="title2-wrap"><h2 id="title2">Pictures</h2></div>
<button
  type="button"
  class="speaker-icon"
  :class="{ 'is-active': isAmbiencePlaying }"
  :aria-label="isAmbiencePlaying ? 'Jeda suara ambience' : 'Putar suara ambience'"
  :aria-pressed="isAmbiencePlaying"
  @click="toggleAmbience"
>
  <span class="speaker-roll">
    <svg v-if="isAmbiencePlaying" width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="19" y="15" width="9" height="34" rx="4.5" fill="#2b2620"/>
      <rect x="36" y="15" width="9" height="34" rx="4.5" fill="#2b2620"/>
    </svg>
    <svg v-else class="speaker-idle-svg" width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 25.5C12 23.567 13.567 22 15.5 22H21.5L32.8 13.5C34.45 12.26 36.8 13.44 36.8 15.5V48.5C36.8 50.56 34.45 51.74 32.8 50.5L21.5 42H15.5C13.567 42 12 40.433 12 38.5V25.5Z" fill="#2b2620"/>
      <path class="wave-1" d="M43.5 24C46 26.8 47.2 29.5 47.2 32C47.2 34.5 46 37.2 43.5 40" stroke="#2b2620" stroke-width="4" stroke-linecap="round"/>
      <path class="wave-2" d="M49.5 18C53.5 22.5 55 27.2 55 32C55 36.8 53.5 41.5 49.5 46" stroke="#2b2620" stroke-width="4" stroke-linecap="round"/>
    </svg>
  </span>
</button>
<div class="stamp" aria-label="ordinary days, laughter we keep">
  <div class="stamp-roll">
    <span v-for="(line, li) in stampLines" :key="li" class="stamp-line">
      <span v-for="(ch, ci) in line" :key="ci" class="ch">{{ ch === ' ' ? '\u00A0' : ch }}</span>
    </span>
  </div>
</div>
</div>
</section>
<section class="bab3" id="bab3"><div id="track">
<div class="card c1"><div class="card-enter"><div class="card-3d"><img src="/foto-1.jpg"></div></div></div>
<div class="card c2"><div class="card-enter"><div class="card-3d"><img src="/foto-5.jpg"></div></div></div>
<div class="card c3"><div class="card-enter"><div class="card-3d"><img src="/foto-4.jpg"></div></div></div>
<div class="card c4"><div class="card-enter"><div class="card-3d"><img src="/foto-2.jpg"></div></div></div>
<div class="card c5"><div class="card-enter"><div class="card-3d"><img src="/foto-3.jpg"></div></div></div>
<div class="card c6"><div class="card-enter"><div class="card-3d"><img src="/foto-3.jpg"></div></div></div>
</div><div class="stamp">into the dark,<br>still laughing</div></section>
<section class="stories" id="stories">
  <div class="stories-stage">
    <svg class="stories-svg" viewBox="0 0 1200 3260" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMin meet">
      <defs>
        <!-- Mask DrawSVG untuk jejak putus-putus di belakang bagian solid pesawat -->
        <mask id="trailDashMask">
          <path
            id="storiesTrailMaskPath"
            d="M 918,272
               C 810,375 560,460 320,480
               C 230,486 260,700 880,900
               C 960,945 940,1130 320,1320
               C 230,1360 260,1550 880,1740
               C 960,1780 940,1970 320,2160
               C 230,2200 260,2390 880,2580
               C 960,2620 820,2820 600,3000"
            stroke="#fff"
            stroke-width="12"
            stroke-linecap="butt"
            stroke-linejoin="round"
          />
        </mask>
      </defs>

      <!-- Jejak ekor putus-putus yang memudar hilang mengikuti arah gerak pesawat -->
      <path
        id="storiesTrackDashed"
        d="M 918,272
           C 810,375 560,460 320,480
           C 230,486 260,700 880,900
           C 960,945 940,1130 320,1320
           C 230,1360 260,1550 880,1740
           C 960,1780 940,1970 320,2160
           C 230,2200 260,2390 880,2580
           C 960,2620 820,2820 600,3000"
        stroke="#2b2620"
        stroke-width="2.5"
        stroke-dasharray="9 14"
        stroke-linecap="round"
        stroke-linejoin="round"
        mask="url(#trailDashMask)"
      />

      <!-- Track tipis solid di bagian depan tepat di belakang pesawat -->
      <path
        id="storiesTrack"
        d="M 918,272
           C 810,375 560,460 320,480
           C 230,486 260,700 880,900
           C 960,945 940,1130 320,1320
           C 230,1360 260,1550 880,1740
           C 960,1780 940,1970 320,2160
           C 230,2200 260,2390 880,2580
           C 960,2620 820,2820 600,3000"
        stroke="#2b2620"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- Judul OUR STORIES memakai font ELCIONE (Bagel Fat One); S terakhir adalah path vektor asli Bagel Fat One agar 1 wujud menyatu untuk MorphSVG -->
      <g id="storiesTitleGroup" text-anchor="middle" font-family="'Bagel Fat One', sans-serif" font-size="108" stroke="#2b2620" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <text class="story-letter" x="235" y="290">O</text>
        <text class="story-letter" x="315" y="290">U</text>
        <text class="story-letter" x="392" y="290">R</text>
        <text class="story-letter" x="498" y="290">S</text>
        <text class="story-letter" x="568" y="290">T</text>
        <text class="story-letter" x="645" y="290">O</text>
        <text class="story-letter" x="724" y="290">R</text>
        <text class="story-letter" x="780" y="290">I</text>
        <text class="story-letter" x="836" y="290">E</text>
        <path
          id="storyMorphBridge"
          class="story-letter"
          d="M909.94 290.32Q903.90 290.32 897.79 289.08Q891.69 287.84 886.56 285.41Q881.43 282.98 878.30 279.47Q875.17 275.96 875.17 271.32Q875.17 265.38 878.95 261.81Q882.73 258.25 887.80 258.46Q891.80 258.57 895.80 260.14Q899.79 261.70 903.95 263.22Q908.11 264.73 912.32 264.73Q916.53 264.73 918.15 263.65Q919.77 262.57 919.77 260.73Q919.77 258.57 917.50 257.17Q915.24 255.76 911.78 255.01L906.49 253.71Q898.28 251.77 891.80 249.34Q885.32 246.91 881.59 242.86Q877.87 238.81 877.87 232Q877.87 224.55 881.97 219.85Q886.08 215.16 893.10 213Q900.12 210.84 908.76 210.84Q917.61 210.84 924.31 212.67Q931 214.51 934.73 217.96Q938.46 221.42 938.46 226.39Q938.46 231.68 935.59 234.65Q932.73 237.62 927.98 237.62Q924.85 237.62 921.45 236.54Q918.04 235.46 914.32 234.43Q910.59 233.41 906.38 233.41Q902.60 233.41 900.66 234.54Q898.71 235.68 898.71 237.51Q898.71 239.78 901.30 240.86Q903.90 241.94 909.84 243.45L915.88 244.86Q923.34 246.69 928.95 249.28Q934.57 251.88 937.70 256.09Q940.83 260.30 940.83 267.10Q940.83 275.31 936.94 280.44Q933.06 285.57 926.14 287.95Q919.23 290.32 909.94 290.32Z"
        />
      </g>

      <!-- 7 Checkpoint masing-masing berisi tepat 3 frame foto kosong tumpang tindih; frame utama di lapisan tengah (kotak kanan dinaikkan) -->
      <g id="story-cluster-1" class="story-frame-wrap" transform="translate(320, 480)">
        <path class="story-frame story-frame-extra" d="M -215,-160 L -45,-160 L -45,40 L -215,40 Z" />
        <path class="story-frame story-frame-main" d="M -100,-110 L 100,-110 L 100,40 L -100,40 Z" />
        <path class="story-frame story-frame-extra" d="M -175,10 L 5,10 L 5,180 L -175,180 Z" />
      </g>
      <g id="story-cluster-2" class="story-frame-wrap" transform="translate(880, 900)">
        <path class="story-frame story-frame-extra" d="M 45,-160 L 215,-160 L 215,40 L 45,40 Z" />
        <path class="story-frame story-frame-main" d="M -100,-110 L 100,-110 L 100,40 L -100,40 Z" />
        <path class="story-frame story-frame-extra" d="M -5,10 L 175,10 L 175,180 L -5,180 Z" />
      </g>
      <g id="story-cluster-3" class="story-frame-wrap" transform="translate(320, 1320)">
        <path class="story-frame story-frame-extra" d="M -215,-160 L -45,-160 L -45,40 L -215,40 Z" />
        <path class="story-frame story-frame-main" d="M -100,-110 L 100,-110 L 100,40 L -100,40 Z" />
        <path class="story-frame story-frame-extra" d="M -175,10 L 5,10 L 5,180 L -175,180 Z" />
      </g>
      <g id="story-cluster-4" class="story-frame-wrap" transform="translate(880, 1740)">
        <path class="story-frame story-frame-extra" d="M 45,-160 L 215,-160 L 215,40 L 45,40 Z" />
        <path class="story-frame story-frame-main" d="M -100,-110 L 100,-110 L 100,40 L -100,40 Z" />
        <path class="story-frame story-frame-extra" d="M -5,10 L 175,10 L 175,180 L -5,180 Z" />
      </g>
      <g id="story-cluster-5" class="story-frame-wrap" transform="translate(320, 2160)">
        <path class="story-frame story-frame-extra" d="M -215,-160 L -45,-160 L -45,40 L -215,40 Z" />
        <path class="story-frame story-frame-main" d="M -100,-110 L 100,-110 L 100,40 L -100,40 Z" />
        <path class="story-frame story-frame-extra" d="M -175,10 L 5,10 L 5,180 L -175,180 Z" />
      </g>
      <g id="story-cluster-6" class="story-frame-wrap" transform="translate(880, 2580)">
        <path class="story-frame story-frame-extra" d="M 45,-160 L 215,-160 L 215,40 L 45,40 Z" />
        <path class="story-frame story-frame-main" d="M -100,-110 L 100,-110 L 100,40 L -100,40 Z" />
        <path class="story-frame story-frame-extra" d="M -5,10 L 175,10 L 175,180 L -5,180 Z" />
      </g>
      <g id="story-cluster-7" class="story-frame-wrap" transform="translate(600, 3000)">
        <path class="story-frame story-frame-extra" d="M -165,-145 L 5,-145 L 5,45 L -165,45 Z" />
        <path class="story-frame story-frame-main" d="M -100,-110 L 100,-110 L 100,40 L -100,40 Z" />
        <path class="story-frame story-frame-extra" d="M -5,15 L 165,15 L 165,185 L -5,185 Z" />
      </g>

      <!-- Pesawat kertas yang menyusuri track & berubah morph jadi frame kosong -->
      <path
        id="storiesPlane"
        d="M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z"
        fill="#f7f2e9"
        stroke="#2b2620"
        stroke-width="3.5"
        stroke-linejoin="round"
      />
    </svg>
  </div>
</section>
<section class="bab4" id="bab4"><div class="stack">
<div class="vcard"><video autoplay muted loop playsinline src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"></video><span>VIDEO 01</span></div>
<div class="vcard"><video autoplay muted loop playsinline src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"></video><span>VIDEO 02</span></div>
<div class="vcard"><video autoplay muted loop playsinline src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"></video><span>VIDEO 03</span></div>
<div class="vcard"><video autoplay muted loop playsinline src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"></video><span>VIDEO 04</span></div>
</div></section>
<section class="bab5" id="bab5">
<svg viewBox="0 0 1000 520" style="width:86vw"><path id="drawPath" d="M120,60 C60,300 420,420 560,240 C680,90 420,60 520,300 C600,480 900,420 940,140" fill="none" stroke="#35d461" stroke-width="5" stroke-linecap="round"/></svg>
<h2>Our Member</h2>
</section>
<section class="end">ELCIONE</section>
</div></div>

</template>
<style>
@font-face { font-family:'Bagel Fat One'; src:url('/BagelFatOne-Regular.ttf'); font-weight:400; }

*{margin:0;box-sizing:border-box}body{background:#f7f2e9;color:#2b2620;font-family:'Space Mono',monospace;overflow-x:hidden}
#island{position:fixed;top:0;left:50%;transform:translate3d(-50%,0,0);width:100vw;z-index:90;display:flex;justify-content:space-between;align-items:center;padding:28px 44px;border-radius:0;background:transparent;backdrop-filter:blur(0px) saturate(1);border:1px solid transparent;box-shadow:none;color:#fff;font-size:17px;white-space:nowrap;transition:top .55s cubic-bezier(.22,1,.36,1),width .55s cubic-bezier(.22,1,.36,1),padding .55s cubic-bezier(.22,1,.36,1),border-radius .55s cubic-bezier(.22,1,.36,1),background .55s cubic-bezier(.22,1,.36,1),backdrop-filter .55s cubic-bezier(.22,1,.36,1),border-color .55s cubic-bezier(.22,1,.36,1),box-shadow .55s cubic-bezier(.22,1,.36,1),color .45s ease,transform .45s cubic-bezier(.22,1,.36,1),opacity .4s ease}
#island.is-island{top:22px;width:min(820px,92vw);padding:12px 26px 12px 34px;border-radius:999px;background:rgba(255,255,255,.72);backdrop-filter:blur(20px) saturate(1.6);border-color:rgba(255,255,255,.85);box-shadow:0 14px 36px rgba(43,38,32,.14);color:#2b2620}
#island.is-hidden{transform:translate3d(-50%,-140%,0);opacity:0;pointer-events:none}
#island button{font-family:inherit;color:inherit;background:none;border:none;padding:0;cursor:pointer}
#island button:focus-visible,#island input:focus-visible{outline:none}
#island .nav-links button:focus-visible{text-decoration:underline;text-underline-offset:6px}
#island .nav-brand{font-family:'Bagel Fat One';font-size:30px;font-weight:400;line-height:1;transition:font-size .55s cubic-bezier(.22,1,.36,1)}
#island.is-island .nav-brand{font-size:26px}
#island .nav-right{display:flex;align-items:center;justify-content:flex-end}
#island .nav-links{display:flex;gap:36px;align-items:center;transition:gap .55s cubic-bezier(.22,1,.36,1)}
#island.is-island .nav-links{gap:28px}
#island .nav-links button{font-size:17px;transition:opacity .2s ease}
#island .nav-links button:hover{opacity:.68}

.music-anchor{position:relative;display:flex;align-items:center;max-width:0;opacity:0;margin-left:0;transform:scale(.6);pointer-events:none;transition:max-width .5s cubic-bezier(.22,1,.36,1),opacity .4s ease,margin-left .5s cubic-bezier(.22,1,.36,1),transform .5s cubic-bezier(.22,1,.36,1)}
.music-anchor.is-visible{max-width:48px;opacity:1;margin-left:18px;transform:scale(1);pointer-events:auto}
#island .island-play-btn{width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#2b2620;color:#fdfaf3;box-shadow:0 4px 12px rgba(43,38,32,.18);transition:transform .25s cubic-bezier(.22,1,.36,1),background .25s ease}
#island .island-play-btn:hover{transform:scale(1.08)}
#island .island-play-btn.is-playing{background:transparent;padding:0;overflow:hidden}
.nav-disc-wrap{position:relative;width:34px;height:34px;border-radius:50%;display:block;animation:vinylSpin 6s linear infinite}
.nav-disc-img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;border:1.5px solid #2b2620}
.nav-disc-hole{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:8px;height:8px;border-radius:50%;background:#fdfaf3;border:1.5px solid #2b2620}

.music-popover{position:absolute;top:calc(100% + 14px);right:0;width:min(380px,90vw);padding:14px;border-radius:20px;background:rgba(255,255,255,.97);backdrop-filter:blur(18px);color:#2b2620;border:1px solid rgba(43,38,32,.08);box-shadow:0 20px 44px rgba(43,38,32,.18);transform-origin:top right;opacity:0;transform:translate3d(0,-10px,0) scale(.62);pointer-events:none;transition:opacity .28s cubic-bezier(.22,1,.36,1),transform .34s cubic-bezier(.22,1,.36,1)}
.music-popover.is-open{opacity:1;transform:translate3d(0,0,0) scale(1);pointer-events:auto}
.music-search-wrap{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:10px;background:#f4f4f5;border:1px solid rgba(43,38,32,.08);margin-bottom:8px;color:#5f5549;transition:border-color .2s ease,box-shadow .2s ease}
.music-search-wrap:focus-within{border-color:rgba(43,38,32,.42);box-shadow:0 0 0 2px rgba(43,38,32,.1)}
.music-search{width:100%;border:none;background:transparent;font-family:inherit;font-size:12px;color:#2b2620}
#island .music-search:focus,#island .music-search:focus-visible{outline:none}
.music-search::placeholder{color:#7a6f61}
.music-toolbar{display:flex;align-items:center;justify-content:space-between;padding:0 4px 8px;font-size:11px;color:#6b6052}
.music-total{letter-spacing:.03em}
.shuffle-wrap{position:relative;display:inline-flex;align-items:center}
.shuffle-tip{position:absolute;right:calc(100% + 8px);top:50%;transform:translate3d(8px,-50%,0) scale(.86);transform-origin:right center;padding:4px 9px;border-radius:8px;background:#2b2620;color:#fff;font-size:10px;white-space:nowrap;opacity:0;pointer-events:none;box-shadow:0 6px 14px rgba(43,38,32,.18);transition:opacity .2s ease,transform .24s cubic-bezier(.22,1,.36,1)}
.shuffle-wrap:hover .shuffle-tip,.shuffle-wrap:focus-within .shuffle-tip{opacity:1;transform:translate3d(0,-50%,0) scale(1)}
#island .shuffle-btn{width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;color:#6b6052;background:transparent;transition:background .2s ease,color .2s ease,transform .15s ease}
#island .shuffle-btn:hover{background:rgba(43,38,32,.08);color:#2b2620}
#island .shuffle-btn.is-active{background:#2b2620;color:#fff}
.music-list{list-style:none;padding:4px 6px 6px 2px;margin:0;display:flex;flex-direction:column;gap:8px;max-height:124px;overflow-y:scroll}
.music-list::-webkit-scrollbar{width:5px}
.music-list::-webkit-scrollbar-track{background:rgba(43,38,32,.05);border-radius:999px}
.music-list::-webkit-scrollbar-thumb{background:rgba(43,38,32,.32);border-radius:999px}
.music-list::-webkit-scrollbar-button:single-button{display:block;height:10px;width:7px;background-color:transparent;background-repeat:no-repeat;background-position:center;background-size:6px 6px}
.music-list::-webkit-scrollbar-button:single-button:vertical:decrement{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M4 1.5L7.2 6H.8L4 1.5z' fill='%236b6052'/%3E%3C/svg%3E")}
.music-list::-webkit-scrollbar-button:single-button:vertical:increment{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M4 6.5L.8 2h6.4L4 6.5z' fill='%236b6052'/%3E%3C/svg%3E")}
.music-item{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:#fff;border:1px solid rgba(43,38,32,.08);box-shadow:0 4px 10px rgba(43,38,32,.08),0 2px 0 rgba(43,38,32,.06),inset 0 1px 0 rgba(255,255,255,.95);transition:transform .2s ease,box-shadow .2s ease}
.music-item:hover,.music-item.is-active{background:#fff;transform:translateY(-1px);box-shadow:0 7px 16px rgba(43,38,32,.12),0 2px 0 rgba(43,38,32,.08),inset 0 1px 0 #fff}
.track-cover{position:relative;width:40px;height:40px;flex-shrink:0;border-radius:6px;overflow:hidden;border:1px solid rgba(43,38,32,.1);transition:border-radius .4s cubic-bezier(.22,1,.36,1)}
.track-cover.is-circle{border-radius:50%}
.track-cover.is-spinning{animation:vinylSpin 7s linear infinite}
.track-cover img{width:100%;height:100%;object-fit:cover;display:block}
.cover-hole{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:9px;height:9px;border-radius:50%;background:#fff;border:1.5px solid #2b2620}
.track-meta{flex:1;min-width:0;text-align:left}
.track-title{font-size:12px;font-weight:700;color:#2b2620;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.track-artist{font-size:10px;color:#6b6052;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.track-controls{display:flex;align-items:center;gap:4px;flex-shrink:0}
#island .mini-ctrl-btn{width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;color:#2b2620;background:transparent;transition:opacity .2s ease,transform .15s ease}
#island .mini-ctrl-btn:hover{opacity:.65;transform:scale(1.08)}
#island .mini-ctrl-btn.is-primary{background:#2b2620;color:#fff;border-radius:50%;opacity:1}
#island .mini-ctrl-btn.is-primary:hover{background:#433c33;opacity:1}
.music-empty{padding:18px 8px;text-align:center;font-size:12px;color:#6b6052}
@keyframes vinylSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.nav-disc-wrap,.track-cover.is-spinning{animation:none}}
section{position:relative;overflow:hidden}
.hero{height:100vh;background:#111}
.hero .grid{position:absolute;inset:0;display:grid;grid-template-columns:58% 42%;grid-template-rows:52% 48%}
.hero .grid img{width:100%;height:100%;object-fit:cover}
.hero .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.3),rgba(0,0,0,.62) 55%,rgba(0,0,0,.68))}
.hero nav{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;padding:28px 44px;color:#fff;z-index:5}
.hero nav b{font-family:'Bagel Fat One';font-size:30px}.hero nav span{margin-left:36px}
.hero .mid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;z-index:4}
.hero h1{font-family:'Bagel Fat One';font-size:clamp(80px,13vw,200px);line-height:1}
.hero .line{width:120px;height:5px;background:#fff;border-radius:99px;margin:18px 0}
.hero .sub{font-family:'Bagel Fat One';font-size:clamp(20px,2.4vw,34px);letter-spacing:.14em}
.hero .scroll{position:absolute;bottom:34px;left:50%;transform:translateX(-50%);color:#fff;text-align:center;z-index:5}
.hero .scroll svg{display:block;margin:6px auto 0;animation:pulse 1.6s ease-in-out infinite}
@keyframes pulse{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(8px);opacity:.55}}
/* bab 2 Pictures, susunan acc rusdi tanpa foto 7 dan 9, posisi sisanya tetap */
.bab2{height:calc(100vh + 150px);z-index:10;background:#f7f2e9}
.bab2-inner{position:relative;width:100%;height:100vh;top:-4vh}
.speaker-icon{position:absolute;left:4vw;bottom:4vh;z-index:40;background:none;border:none;padding:0;cursor:pointer;transition:transform .25s cubic-bezier(.22,1,.36,1)}
.speaker-icon:hover{transform:scale(1.12) rotate(-6deg)}
.speaker-icon:focus-visible{outline:2px solid #2b2620;outline-offset:6px;border-radius:12px}
.speaker-idle-svg{animation:speakerNudge 2.6s ease-in-out infinite}
.speaker-idle-svg .wave-1{animation:wavePulse 1.6s ease-in-out infinite}
.speaker-idle-svg .wave-2{animation:wavePulse 1.6s ease-in-out .3s infinite}
@keyframes speakerNudge{0%,72%,100%{transform:scale(1) rotate(0deg)}78%{transform:scale(1.08) rotate(-6deg)}84%{transform:scale(1.08) rotate(5deg)}90%{transform:scale(1.03) rotate(-2deg)}}
@keyframes wavePulse{0%,100%{opacity:.45}50%{opacity:1}}
.stamp-line{display:block}
.stamp .ch{display:inline-block}
.speaker-roll,.stamp-roll{display:inline-block}
.ph{position:absolute;cursor:pointer}
.ph-roll{width:100%;height:100%;overflow:hidden;box-shadow:0 18px 44px rgba(43,38,32,.24);transition:box-shadow .42s cubic-bezier(.22,1,.36,1)}
.ph:hover{z-index:30}
.ph:hover .ph-roll{box-shadow:0 28px 60px rgba(43,38,32,.4)}
.ph img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .55s cubic-bezier(.22,1,.36,1),filter .4s ease}
.ph:hover img{transform:scale(1.07);filter:brightness(1.05) contrast(1.03)}
#p1{left:40vw;top:18vh;width:15vw;aspect-ratio:4/3;z-index:1}
#p2{left:15vw;top:21vh;width:28vw;aspect-ratio:16/10;z-index:2}
#p3{left:54vw;top:20vh;width:26vw;aspect-ratio:16/10;z-index:3}
#p4{left:46vw;top:60vh;width:29vw;aspect-ratio:16/9;z-index:4}
#p5{left:71vw;top:38vh;width:19vw;aspect-ratio:4/3;z-index:5}
#p6{left:13vw;top:54vh;width:32vw;aspect-ratio:16/10;z-index:6}
#p8{left:34vw;top:34vh;width:32vw;aspect-ratio:16/10;z-index:8}
.title2-wrap{position:absolute;left:50%;top:43%;z-index:20;pointer-events:none}
.bab2 h2{font-family:'Bagel Fat One';font-size:clamp(88px,14vw,220px);line-height:1;margin:0}
.stamp{position:absolute;right:4vw;bottom:4vh;z-index:40;font-size:11px;letter-spacing:.14em;line-height:1.9;text-transform:uppercase;color:#6f6455;text-align:right;background:transparent;padding:6px 10px}
/* bab 3 horizontal, background gelap dibedakan */
.bab3{height:100vh;background:transparent;color:#f5f0e6;overflow:hidden}
#track{display:flex;align-items:center;gap:6vw;height:100%;padding:0 8vw;width:max-content;will-change:transform}
.card{flex:0 0 auto;transform:rotate(-2deg);cursor:pointer}
.card-enter,.card-3d{width:100%;height:100%;backface-visibility:hidden;will-change:transform}
.card-3d{overflow:hidden;outline:1px solid transparent;box-shadow:0 24px 54px rgba(0,0,0,.5);transition:box-shadow .42s cubic-bezier(.22,1,.36,1)}
.card:hover .card-3d{box-shadow:0 32px 68px rgba(0,0,0,.72)}
.card img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .55s cubic-bezier(.22,1,.36,1),filter .4s ease}
.card:hover img{transform:scale(1.05);filter:brightness(1.05) contrast(1.03)}
.c1{width:36vw;aspect-ratio:16/10;transform:rotate(-2deg)}
.c2{width:24vw;aspect-ratio:3/4;transform:rotate(2deg)}
.c3{width:32vw;aspect-ratio:4/3;transform:rotate(-1deg)}
.c4{width:38vw;aspect-ratio:16/9;transform:rotate(1.5deg)}
.c5{width:26vw;aspect-ratio:4/3;transform:rotate(-1.5deg)}
.c6{width:34vw;aspect-ratio:16/10;transform:rotate(1deg)}
@media (max-width:768px){
  .c1,.c3,.c4,.c6{width:72vw}
  .c2,.c5{width:58vw}
}
.bab3 .stamp{background:transparent;color:#a89b8c}
/* bab 4 stacked cards 4 video */
.bab4{min-height:100vh;background:transparent;padding:14vh 0 10vh}
.stack{position:relative;width:min(72vw,980px);margin:0 auto}
.vcard{position:sticky;top:16vh;aspect-ratio:16/9;border-radius:22px;overflow:hidden;box-shadow:0 26px 60px rgba(43,38,32,.3);margin-bottom:8vh;background:#000}
.vcard video{width:100%;height:100%;object-fit:cover;display:block}
.vcard span{position:absolute;left:22px;bottom:18px;color:#fff;font-size:12px;letter-spacing:.2em}
/* bab OUR STORIES */
.stories{position:relative;background:transparent;color:#2b2620}
.stories-stage{position:relative;width:100%;height:100vh;overflow:hidden}
.stories-svg{display:block;width:100%;height:auto;overflow:visible;will-change:transform}
.story-frame{fill:#f7f2e9;stroke:#2b2620;stroke-width:3.5;stroke-linejoin:round}
/* bab DrawSVG */
.bab5{height:100vh;background:#141414;color:#f5f0e6;display:flex;align-items:center;justify-content:center}
.bab5 h2{position:absolute;font-family:'Bagel Fat One';font-size:clamp(56px,8vw,120px)}
.end{height:70vh;display:flex;align-items:center;justify-content:center;font-family:'Bagel Fat One';font-size:52px;background:#f7f2e9}

</style>
