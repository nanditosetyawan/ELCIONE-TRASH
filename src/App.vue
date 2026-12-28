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
import { storyLeadLetters, storyFinalS } from './stories/letters'
import { storyClusters, buildPiguraData } from './stories/pigura'
import { storyCaptions } from './stories/captions'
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
const bab3StampLines = ['into the dark,', 'still laughing']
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

const storyClusterList = storyClusters.map((c) => ({
  clusterId: c.clusterId,
  cx: c.cx,
  cy: c.cy,
  piguras: c.piguras.map((p) => buildPiguraData(p))
}))
const hoverCleanups: Array<() => void> = []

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
// transisi hero ke bab 2: hero diam ter-pin, teks memudar & mengecil ke atas tanpa bergeser naik ke atas
gsap.set('#hero .hero-copy',{transformOrigin:'50% 0%',force3D:true});
gsap.to('#hero .hero-copy',{opacity:0,scale:.48,ease:'none',force3D:true,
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
// bab 3 horizontal scrolling + animasi masuk vertikal + 3D perspektif + hover GSAP 3D flip + exit parallax ke OUR STORIES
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

  // Hover 60fps GSAP: efek suram + zoom dulu, lalu berputar 3D campuran kanan/kiri/sudut ke sisi belakang polosan putih
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flipVariants: Array<{ dirY: number; midX: number; midZ: number }> = [
    { dirY: 1, midX: 11, midZ: 4 },
    { dirY: -1, midX: -12, midZ: -4 },
    { dirY: 1, midX: -14, midZ: -5 },
    { dirY: -1, midX: 13, midZ: 4 },
    { dirY: 1, midX: 9, midZ: -4 },
    { dirY: -1, midX: -10, midZ: 5 }
  ];

  bab3Cards.forEach((card, idx) => {
    const flipEl = card.querySelector('.card-flip') as HTMLElement | null;
    const frontEl = card.querySelector('.card-front') as HTMLElement | null;
    const backEl = card.querySelector('.card-back') as HTMLElement | null;
    const imgEl = card.querySelector('.card-front img') as HTMLImageElement | null;
    const shadeEl = card.querySelector('.card-shade') as HTMLElement | null;
    if (!flipEl || !frontEl || !backEl || !imgEl || !shadeEl) return;

    gsap.set(flipEl, { transformOrigin: 'center center', transformPerspective: 1200, transformStyle: 'preserve-3d', force3D: true });
    gsap.set(shadeEl, { opacity: 0, force3D: true });
    gsap.set(imgEl, { scale: 1, transformOrigin: 'center center', force3D: true });
    if (reduceMotion) gsap.set(backEl, { opacity: 0 });

    let activeVariant = flipVariants[idx % flipVariants.length];
    let lastVariantIdx = idx % flipVariants.length;

    const buildHoverTl = (variant: { dirY: number; midX: number; midZ: number }) => {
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
  const cardExitOffsets: Record<number, number> = {
    0: -260, // c1 (16:10)
    1: -300, // c2 (3:4)
    2: -280, // c3 (4:3)
    3: -240, // c4 (16:9)
    4: -275, // c5 (4:3)
    5: -265  // c6 (16:10)
  };
  bab3Cards.forEach((card, idx) => {
    const exitEl = card.querySelector('.card-exit') as HTMLElement | null;
    if (!exitEl) return;
    gsap.fromTo(exitEl,
      { y: 0, opacity: 1 },
      {
        y: cardExitOffsets[idx] ?? -270,
        opacity: 0,
        ease: 'none',
        force3D: true,
        immediateRender: false,
        scrollTrigger: {
          trigger: '#stories',
          start: 'top 95%',
          endTrigger: '.stories-stage',
          end: 'top 15%',
          scrub: true
        }
      }
    );
  });

  const bab3Stamp = document.querySelector('#bab3 .stamp') as HTMLElement | null;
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
    gsap.fromTo(bab3Stamp,
      { y: 0, opacity: 1 },
      {
        y: -320,
        opacity: 0,
        ease: 'none',
        force3D: true,
        immediateRender: false,
        scrollTrigger: {
          trigger: '#stories',
          start: 'top 95%',
          endTrigger: '.stories-stage',
          end: 'top 15%',
          scrub: true
        }
      }
    );
  }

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
const storiesSWrapEl = document.querySelector('#storiesSWrap') as SVGGElement | null;
const sMaskPreRectEl = document.querySelector('#sMaskPreRect') as SVGRectElement | null;
const sBridgeMaskPathEl = document.querySelector('#sBridgeMaskPath') as SVGPathElement | null;
const storyIntroWrapEl = document.querySelector('#storiesTitleGroup .story-intro-wrap') as SVGGElement | null;
const storyExitWrapEl = document.querySelector('#storiesTitleGroup .story-exit-wrap') as SVGGElement | null;
const storyIntroStrokeEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-intro-stroke')) as SVGGeometryElement[];
const storyIntroFillEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-intro-fill')) as SVGGeometryElement[];
const storyExitFillEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-exit-fill')) as SVGGeometryElement[];
const storyExitLetterEls = Array.from(document.querySelectorAll('#storiesTitleGroup .story-exit-letter')).map(
  (g) => Array.from(g.querySelectorAll('.story-exit-branch')) as SVGPathElement[]
);
const sEraseTopEl = document.querySelector('#sEraseTop') as SVGPathElement | null;
const sEraseMidEl = document.querySelector('#sEraseMid') as SVGPathElement | null;
const sEraseBotEl = document.querySelector('#sEraseBot') as SVGPathElement | null;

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

  // Compute exact overlap progress p_ov on #storiesTrack for (618.0104, 423.723)
  const overlapTarget = { x: 618.0104, y: 423.723 };
  let p_ov = 0.03024;
  let bestOvDist = Infinity;
  samples.forEach((s) => {
    if (s.p > checkpointProgress[0]) return;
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
  if (sMaskPreRectEl) gsap.set(sMaskPreRectEl, { opacity: 1 });
  if (sBridgeMaskPathEl) gsap.set(sBridgeMaskPathEl, { drawSVG: '0% 100%' });
  if (storiesSWrapEl) gsap.set(storiesSWrapEl, { opacity: 1 });
  if (storyIntroWrapEl) gsap.set(storyIntroWrapEl, { opacity: 1 });
  if (storyExitWrapEl) gsap.set(storyExitWrapEl, { opacity: 0 });
  gsap.set(storyIntroStrokeEls, { drawSVG: '0% 0%', opacity: 0 });
  gsap.set(storyIntroFillEls, { opacity: 0 });
  gsap.set(storyExitFillEls, { opacity: 1 });
  storyExitLetterEls.forEach((branches) => {
    gsap.set(branches, { drawSVG: '0% 100%', opacity: 1 });
  });
  if (sEraseTopEl) gsap.set(sEraseTopEl, { drawSVG: '0% 100%', opacity: 1 });
  if (sEraseMidEl) gsap.set(sEraseMidEl, { drawSVG: '0% 100%', opacity: 1 });
  if (sEraseBotEl) gsap.set(sEraseBotEl, { drawSVG: '0% 100%', opacity: 1 });
  if (storyBridgeEl) gsap.set(storyBridgeEl, { attr: { d: storyFinalS.morphOpen }, strokeWidth: 3 });
  gsap.set(storyTrackEl, { drawSVG: `${ovPctStr} ${ovPctStr}`, opacity: 0 });
  if (storyTrackDashedEl) gsap.set(storyTrackDashedEl, { opacity: 0 });
  if (storyTrailMaskEl) gsap.set(storyTrailMaskEl, { drawSVG: '0% 0%' });
  const clusterBundles = storyClusterList.map((cl) => {
    const groups = Array.from(document.querySelectorAll(`#story-cluster-${cl.clusterId} .c-pigura-group`)) as SVGGElement[];
    const items = cl.piguras.map((pig, pi) => {
      const group = groups[pi];
      const baseEl = group?.querySelector('.c-pigura-base') as SVGPathElement | null;
      const edgeEl = group?.querySelector('.c-pigura-edge') as SVGPathElement | null;
      const detailEls = group ? (Array.from(group.querySelectorAll('.c-pigura-detail')) as SVGPathElement[]) : [];
      const basePair = MorphSVGPlugin.normalizeStrings(planePathData, pig.rectD, {});
      const itemPairs = pig.items.map((item) => MorphSVGPlugin.normalizeStrings(item.seedD, item.targetD, { shapeIndex: 0 }));
      return { group, baseEl, edgeEl, detailEls, pig, basePair, itemPairs };
    });
    gsap.set(groups, { opacity: 0 });
    items.forEach(({ baseEl, edgeEl, detailEls, pig }) => {
      if (baseEl) gsap.set(baseEl, { attr: { d: planePathData }, stroke: '#2b2620', fill: '#f7f2e9', strokeWidth: 3.5, strokeOpacity: 1 });
      if (edgeEl) gsap.set(edgeEl, { opacity: 0 });
      detailEls.forEach((el, i) => gsap.set(el, { attr: { d: pig.items[i].seedD }, opacity: 0 }));
    });
    return { groups, items };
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

  const stageEl = document.querySelector('.stories-stage') as HTMLElement | null;
  const svgEl = document.querySelector('.stories-svg') as SVGSVGElement | null;
  const storyDecorEl = document.querySelector('.stories-decor') as HTMLElement | null;
  const storyKincirWrapEl = document.querySelector('.stories-kincir-wrap') as HTMLElement | null;
  const storyKincirSpinEl = document.querySelector('.stories-kincir-spin') as HTMLElement | null;
  const storyKincirBlueSpinEl = document.querySelector('.stories-kincir-blue-spin') as HTMLElement | null;
  const storyCaptionsEl = document.querySelector('.stories-captions') as HTMLElement | null;
  const reduceStoryMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (storyDecorEl) {
    gsap.set(storyDecorEl, { y: 0, force3D: true });
  }
  if (storyKincirWrapEl) {
    gsap.set(storyKincirWrapEl, { opacity: 0, scale: reduceStoryMotion ? 1 : 0.92, transformOrigin: '50% 50%', force3D: true });
  }
  if (storyKincirSpinEl) {
    gsap.set(storyKincirSpinEl, { transformOrigin: '50% 50%', rotation: 0, force3D: true });
    gsap.to(storyKincirSpinEl, {
      rotation: -360,
      duration: 9,
      ease: 'none',
      repeat: -1,
      force3D: true
    });
  }
  if (storyKincirBlueSpinEl) {
    gsap.set(storyKincirBlueSpinEl, { transformOrigin: '50% 50%', rotation: 0, force3D: true });
    gsap.to(storyKincirBlueSpinEl, {
      rotation: 360,
      duration: 9,
      ease: 'none',
      repeat: -1,
      force3D: true
    });
  }
  const storyCaptionMap = new Map<number, HTMLElement>();
  if (storyCaptionsEl) {
    gsap.set(storyCaptionsEl, { y: 0, force3D: true });
    storyCaptionsEl.querySelectorAll<HTMLElement>('.story-caption-slot').forEach((el) => {
      const cid = Number(el.dataset.cluster);
      if (!Number.isNaN(cid)) {
        storyCaptionMap.set(cid, el);
      }
      gsap.set(el, { opacity: 0, y: reduceStoryMotion ? 0 : 12, force3D: true });
    });
  }
  const stageLayers = [svgEl, storyDecorEl, storyCaptionsEl].filter((el): el is SVGSVGElement | HTMLElement => el !== null);
  const getStageY = (svgY: number) => {
    if (!stageEl) return 0;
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

  storiesTl.fromTo(storyExitFillEls,
    { opacity: 1 },
    { opacity: 0, stagger: 0.012, duration: 0.07, ease: 'power1.in', immediateRender: false },
    0.04
  );

  // Setiap huruf O U R S T O R I E terputus di sisi kiri lalu 2 cabang gerak ke kanan / kanan bawah sampai bertemu hilang (stagger overlap mulus)
  storyExitLetterEls.forEach((branches, i) => {
    const tStart = 0.18 + i * 0.032;
    storiesTl
      .fromTo(branches,
        { drawSVG: '0% 100%' },
        { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false },
        tStart
      )
      .fromTo(branches,
        { opacity: 1 },
        { opacity: 0, duration: 0.004, immediateRender: false },
        tStart + 0.176
      );
  });

  // Huruf S terakhir: ikut putus dari sisi kiri ke arah kanan lalu merentang lurus jadi kurva lintasan tanpa pernah menjadi pipih
  if (sEraseMidEl && sEraseBotEl) {
    const midBot = [sEraseMidEl, sEraseBotEl];
    storiesTl
      .fromTo(midBot,
        { drawSVG: '0% 100%' },
        { drawSVG: '100% 100%', duration: 0.15, ease: 'power1.in', immediateRender: false },
        0.46
      )
      .fromTo(midBot,
        { opacity: 1 },
        { opacity: 0, duration: 0.004, immediateRender: false },
        0.606
      );
  }
  if (sEraseTopEl) {
    storiesTl
      .fromTo(sEraseTopEl,
        { drawSVG: '0% 100%' },
        { drawSVG: '100% 100%', duration: 0.18, ease: 'power1.inOut', immediateRender: false },
        0.46
      )
      .fromTo(sEraseTopEl,
        { opacity: 1 },
        { opacity: 0, duration: 0.004, immediateRender: false },
        0.636
      );
  }

  if (storyBridgeEl) {
    storiesTl.fromTo(storyBridgeEl,
      { attr: { d: storyFinalS.morphOpen }, strokeWidth: 3 },
      {
        morphSVG: { shape: extendedHeadCurve, precompile: sUncurlPair, type: 'linear' },
        strokeWidth: 2.5,
        stroke: '#2b2620',
        duration: 0.58,
        ease: 'none',
        immediateRender: false
      },
      0.64
    );
  }

  if (sMaskPreRectEl) {
    storiesTl.fromTo(sMaskPreRectEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, 1.22);
  }

  const syncTrailWindow = (head: number, segStart: number, progressInSeg: number, powerExp: number, isFirstSeg: boolean) => {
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
      if (storyTrackDashedEl) gsap.set(storyTrackDashedEl, { opacity: 0 });
      if (storyTrailMaskEl) gsap.set(storyTrailMaskEl, { drawSVG: '0% 0%' });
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

  // Terbang langsung mulai dari ujung extendedHeadCurve (618.0104, 423.723) sambil membuka sayap
  let prevP = p_ov;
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
      storiesTl.fromTo(storyPlaneEl,
        { attr: { d: centerSeedData }, strokeWidth: 2.5 },
        {
          morphSVG: { shape: planePathData, precompile: planeEmergePair },
          strokeWidth: 3.5,
          duration: 0.28,
          ease: 'power2.out',
          immediateRender: false
        },
        1.23
      );
    }

    const segFlightStartT = idx === 0 ? 1.22 : storiesTl.duration();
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

    if (stageLayers.length) {
      storiesTl.to(stageLayers, {
        y: () => getStageY(cp.y),
        duration: flightDur,
        ease: 'none'
      }, '<');
    }

    if (idx === 2 && storyKincirWrapEl) {
      storiesTl.fromTo(
        storyKincirWrapEl,
        { opacity: 0, scale: reduceStoryMotion ? 1 : 0.92 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.65,
          ease: 'power2.out',
          immediateRender: false
        },
        segFlightStartT + 0.2
      );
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

    // Setiap checkpoint 1..7 independen: swap atomik pesawat -> 3 kotak bergradasi warna -> ekstrusi bingkai 3D & placeholder hijau
    storiesTl
      .fromTo(storyPlaneEl, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, morphStartT)
      .fromTo(clusterBundle.groups, { opacity: 0 }, { opacity: 1, duration: 0.001, immediateRender: false }, morphStartT);

    clusterBundle.items.forEach(({ baseEl, edgeEl, detailEls, pig, basePair, itemPairs }, pi) => {
      const tA = morphStartT + pi * 0.025;
      const tB = tA + 0.34;
      if (baseEl) {
        storiesTl
          .fromTo(
            baseEl,
            { attr: { d: planePathData }, stroke: '#2b2620', fill: '#f7f2e9', strokeWidth: 3.5, strokeOpacity: 1 },
            {
              morphSVG: { shape: pig.rectD, precompile: basePair },
              duration: 0.34,
              ease: 'power2.inOut',
              immediateRender: false
            },
            tA
          )
          .fromTo(
            baseEl,
            { stroke: '#2b2620', fill: '#f7f2e9' },
            {
              stroke: pig.baseStrokeTarget,
              fill: pig.baseFillTarget,
              duration: 0.28,
              ease: 'power1.inOut',
              immediateRender: false
            },
            tA + 0.06
          )
          .fromTo(
            baseEl,
            { strokeWidth: 3.5, strokeOpacity: 1 },
            { strokeWidth: 0, strokeOpacity: 0, duration: 0.14, ease: 'power1.out', immediateRender: false },
            tB
          );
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
          .fromTo(
            el,
            { attr: { d: item.seedD } },
            {
              morphSVG: { shape: item.targetD, precompile: itemPairs[ki] },
              duration: dur,
              ease: isDetail ? 'back.out(1.15)' : 'power2.out',
              immediateRender: false
            },
            tItem
          );
      });
    });

    const framesDoneOffset = (Math.max(1, clusterBundle.items.length) - 1) * 0.025 + 0.71;
    const captionEl = storyCaptionMap.get(storyClusterList[idx]?.clusterId ?? -1);
    if (captionEl) {
      storiesTl.fromTo(
        captionEl,
        { opacity: 0, y: reduceStoryMotion ? 0 : 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          ease: 'power2.out',
          immediateRender: false
        },
        morphStartT + framesDoneOffset
      );
      storiesTl.to({}, { duration: 0.52 }, morphStartT + framesDoneOffset);
    } else {
      storiesTl.to({}, { duration: 0.35 }, morphStartT + framesDoneOffset);
    }

    // 3. Scroll lanjut: pesawat muncul di jalur keluar kotak (mulai jejak baru dari outP)
    if (idx < checkpointProgress.length - 1) {
      const outP = Math.min(1, nextP + 0.018);
      storiesTl.fromTo(
        storyPlaneEl,
        {
          attr: { d: planePathData },
          scale: 0.22,
          opacity: 0
        },
        {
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
        }
      );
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
  hoverCleanups.splice(0).forEach((fn) => fn())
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
          <img v-if="currentTrack.cover" :src="currentTrack.cover" alt="" class="nav-disc-img" />
          <span v-else class="nav-disc-fallback">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M6.5 11.75V4.2L13 3V10.55" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="4.75" cy="11.75" r="1.75" stroke="currentColor" stroke-width="1.5"/>
              <circle cx="11.25" cy="10.55" r="1.75" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </span>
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
              <img v-if="track.cover" :src="track.cover" :alt="track.title" />
              <svg v-else class="track-cover-fallback" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6.5 11.75V4.2L13 3V10.55" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="4.75" cy="11.75" r="1.75" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="11.25" cy="10.55" r="1.75" stroke="currentColor" stroke-width="1.5"/>
              </svg>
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
<div class="mid"><div class="hero-copy"><h1>ELCIONE</h1><svg class="hero-wave" width="136" height="14" viewBox="0 0 136 14" fill="none" aria-hidden="true"><path d="M4,7 Q20,2.5 36,7 T68,7 T100,7 T132,7" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg><div class="sub">OURS MEMORY</div></div></div>
<div class="scroll"><span class="scroll-bob">Scroll<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11.293 17.707L7.293 13.707C6.902 13.317 6.902 12.683 7.293 12.293C7.683 11.902 8.317 11.902 8.707 12.293L11 14.586V7C11 6.448 11.448 6 12 6C12.552 6 13 6.448 13 7V14.586L15.293 12.293C15.683 11.902 16.317 11.902 16.707 12.293C17.098 12.683 17.098 13.317 16.707 13.707L12.707 17.707C12.317 18.098 11.683 18.098 11.293 17.707Z" fill="currentColor"/></svg></span></div>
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
<div class="title2-wrap"><h2 id="title2">SEE ALL</h2></div>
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
<div class="card c1"><div class="card-exit"><div class="card-enter"><div class="card-3d"><div class="card-flip"><div class="card-face card-front"><img src="/foto-1.jpg"><div class="card-shade"></div></div><div class="card-face card-back"></div></div></div></div></div></div>
<div class="card c2"><div class="card-exit"><div class="card-enter"><div class="card-3d"><div class="card-flip"><div class="card-face card-front"><img src="/foto-5.jpg"><div class="card-shade"></div></div><div class="card-face card-back"></div></div></div></div></div></div>
<div class="card c3"><div class="card-exit"><div class="card-enter"><div class="card-3d"><div class="card-flip"><div class="card-face card-front"><img src="/foto-4.jpg"><div class="card-shade"></div></div><div class="card-face card-back"></div></div></div></div></div></div>
<div class="card c4"><div class="card-exit"><div class="card-enter"><div class="card-3d"><div class="card-flip"><div class="card-face card-front"><img src="/foto-2.jpg"><div class="card-shade"></div></div><div class="card-face card-back"></div></div></div></div></div></div>
<div class="card c5"><div class="card-exit"><div class="card-enter"><div class="card-3d"><div class="card-flip"><div class="card-face card-front"><img src="/foto-3.jpg"><div class="card-shade"></div></div><div class="card-face card-back"></div></div></div></div></div></div>
<div class="card c6"><div class="card-exit"><div class="card-enter"><div class="card-3d"><div class="card-flip"><div class="card-face card-front"><img src="/foto-3.jpg"><div class="card-shade"></div></div><div class="card-face card-back"></div></div></div></div></div></div>
</div><div class="stamp" aria-label="into the dark, still laughing"><span v-for="(line, li) in bab3StampLines" :key="'b3-' + li" class="stamp-line"><span v-for="(ch, ci) in line" :key="ci" class="ch">{{ ch === ' ' ? '\u00A0' : ch }}</span></span></div></section>
<section class="stories" id="stories">
  <h2 class="sr-only">Our Stories</h2>
  <div class="stories-stage">
    <svg class="stories-svg" viewBox="0 0 1200 3845" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      <defs>
        <!-- Mask DrawSVG untuk jejak putus-putus di belakang bagian solid pesawat (mulai tepat di ujung trackHeadCurve 759,372) -->
        <mask id="trailDashMask">
          <path
            id="storiesTrailMaskPath"
            d="M 759,372
               C 636,427 476,467 320,480
               C 230,486 260,700 880,900
               C 960,945 940,1130 320,1320
               C 230,1370 260,1880 880,2070
               C 960,2110 940,2300 320,2490
               C 230,2530 260,2720 880,2910
               C 960,2950 820,3405 600,3585"
            stroke="#fff"
            stroke-width="12"
            stroke-linecap="butt"
            stroke-linejoin="round"
          />
        </mask>
        <mask id="sBridgeConsumeMask">
          <rect id="sMaskPreRect" x="580" y="180" width="400" height="270" fill="#fff" />
          <path
            id="sBridgeMaskPath"
            d="M 918,272 C 880,308 825,342 759,372 C 715.95,391.25 668.3675,408.6625 618.0104,423.723"
            stroke="#fff"
            stroke-width="10"
            stroke-linecap="butt"
            stroke-linejoin="round"
          />
        </mask>
      </defs>

      <!-- Jejak ekor putus-putus yang memudar hilang mengikuti arah gerak pesawat -->
      <path
        id="storiesTrackDashed"
        d="M 759,372
           C 636,427 476,467 320,480
           C 230,486 260,700 880,900
           C 960,945 940,1130 320,1320
           C 230,1370 260,1880 880,2070
           C 960,2110 940,2300 320,2490
           C 230,2530 260,2720 880,2910
           C 960,2950 820,3405 600,3585"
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
        d="M 759,372
           C 636,427 476,467 320,480
           C 230,486 260,700 880,900
           C 960,945 940,1130 320,1320
           C 230,1370 260,1880 880,2070
           C 960,2110 940,2300 320,2490
           C 230,2530 260,2720 880,2910
           C 960,2950 820,3405 600,3585"
        stroke="#2b2620"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- Judul OUR STORIES memakai vektor asli Bagel Fat One; intro menggambar outline+fill, exit memutus outline sisi kiri ke kanan 2 arah lalu S terbuka & merentang ke jalur pesawat -->
      <g id="storiesTitleGroup" stroke="#2b2620" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <g class="story-intro-wrap">
          <path
            v-for="(item, li) in storyLeadLetters"
            :key="'if-' + li"
            class="story-intro-fill"
            :d="item.fillD"
            fill="#2b2620"
            fill-rule="evenodd"
            stroke="none"
          />
          <path class="story-intro-fill" :d="storyFinalS.fillD" fill="#2b2620" stroke="none" />
          <path
            v-for="(item, li) in storyLeadLetters"
            :key="'is-' + li"
            class="story-intro-stroke"
            :d="item.fillD"
            fill="none"
          />
          <path class="story-intro-stroke" :d="storyFinalS.fillD" fill="none" />
        </g>

        <g class="story-exit-wrap">
          <path
            v-for="(item, li) in storyLeadLetters"
            :key="'ef-' + li"
            class="story-exit-fill"
            :d="item.fillD"
            fill="#2b2620"
            fill-rule="evenodd"
            stroke="none"
          />
          <path class="story-exit-fill" :d="storyFinalS.fillD" fill="#2b2620" stroke="none" />
          <g v-for="(item, li) in storyLeadLetters" :key="'el-' + li" class="story-exit-letter">
            <path
              v-for="(b, bi) in item.branches"
              :key="'eb-' + li + '-' + bi"
              class="story-exit-branch"
              :d="b"
              fill="none"
            />
          </g>
          <path id="sEraseTop" :d="storyFinalS.eraseTop" fill="none" />
          <path id="sEraseMid" :d="storyFinalS.eraseMid" fill="none" />
          <path id="sEraseBot" :d="storyFinalS.eraseBot" fill="none" />
          <g id="storiesSWrap" mask="url(#sBridgeConsumeMask)">
            <path id="storyMorphBridge" :d="storyFinalS.morphOpen" fill="none" />
          </g>
        </g>
      </g>

      <!-- 7 Checkpoint independen: masing-masing berisi 3 pigura 3D kombinasi warna, ukuran & slot foto terpisah -->
      <g
        v-for="cl in storyClusterList"
        :key="'cl-' + cl.clusterId"
        :id="'story-cluster-' + cl.clusterId"
        class="story-frame-wrap"
        :transform="`translate(${cl.cx}, ${cl.cy})`"
      >
        <g v-for="p in cl.piguras" :key="p.id" class="c-pigura-group" :data-pigura="p.id">
          <path
            class="c-pigura-base"
            d="M -38,-22 L 38,0 L -38,22 L -18,4 L 14,0 L -18,-4 Z"
            fill="#f7f2e9"
            stroke="#2b2620"
            stroke-width="3.5"
            stroke-linejoin="round"
          />
          <path
            v-for="item in p.items"
            :key="item.id"
            :class="['c-pigura-detail', 'phase-' + item.phaseGroup]"
            :d="item.seedD"
            :fill="item.fill"
            :stroke="item.stroke || 'none'"
            :stroke-opacity="item.strokeOpacity ?? 1"
            :stroke-width="item.strokeWidth ?? 0"
          />
          <path
            class="c-pigura-edge"
            :d="p.rectD"
            fill="none"
            :stroke="p.edgeStroke"
            :stroke-opacity="p.edgeOpacity"
            stroke-width="0.9"
          />
        </g>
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
    <div class="stories-decor" aria-hidden="true">
      <div class="stories-kincir-wrap">
        <div class="stories-kincir-spin">
          <img
            class="stories-kincir"
            src="/kincir-merah.svg"
            alt=""
            width="1000"
            height="1000"
            decoding="async"
          />
        </div>
      </div>
      <div class="stories-kincir-blue-wrap">
        <div class="stories-kincir-blue-spin">
          <img
            class="stories-kincir-blue"
            src="/kincir-biru.svg"
            alt=""
            width="1000"
            height="1000"
            decoding="async"
          />
        </div>
      </div>
    </div>
    <ol class="stories-captions" aria-label="Our Stories chapters">
      <li
        v-for="cap in storyCaptions"
        :key="'cap-' + cap.clusterId"
        :data-cluster="cap.clusterId"
        class="story-caption-slot"
        :style="{
          left: cap.leftPct + '%',
          top: cap.topPct + '%',
          width: cap.widthPct + '%',
          textAlign: cap.align
        }"
      >
        <p class="story-caption">
          <span
            v-for="(line, li) in cap.lines"
            :key="li"
            class="story-caption-line"
          >{{ line }}<template v-if="li === 0">{{ ' ' }}</template></span>
        </p>
      </li>
    </ol>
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
.nav-disc-fallback{width:100%;height:100%;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#2b2620;color:#fdfaf3;border:1.5px solid #2b2620}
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
.shuffle-wrap:hover .shuffle-tip,.shuffle-wrap:has(.shuffle-btn:focus-visible) .shuffle-tip{opacity:1;transform:translate3d(0,-50%,0) scale(1)}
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
.track-cover{position:relative;width:40px;height:40px;flex-shrink:0;border-radius:6px;overflow:hidden;border:1px solid rgba(43,38,32,.1);display:flex;align-items:center;justify-content:center;background:#f7f2e9;color:#2b2620;transition:border-radius .4s cubic-bezier(.22,1,.36,1)}
.track-cover.is-circle{border-radius:50%}
.track-cover.is-spinning{animation:vinylSpin 7s linear infinite}
.track-cover img{width:100%;height:100%;object-fit:cover;display:block}
.track-cover-fallback{display:block;flex-shrink:0}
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
.hero .hero-copy{display:flex;flex-direction:column;align-items:center;will-change:transform,opacity}
.hero h1{font-family:'Bagel Fat One';font-size:clamp(80px,13vw,200px);line-height:1}
.hero .hero-wave{margin:18px 0;display:block}
.hero .sub{font-family:'Bagel Fat One';font-size:clamp(20px,2.4vw,34px);letter-spacing:.14em}
.hero .scroll{position:absolute;bottom:34px;left:50%;transform:translateX(-50%);color:#fff;text-align:center;z-index:5}
.hero .scroll-bob{display:inline-block;animation:pulse 1.6s ease-in-out infinite}
.hero .scroll svg{display:block;margin:6px auto 0}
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
.bab2 h2{font-family:'Bagel Fat One';font-size:clamp(68px,10.5vw,165px);line-height:1;margin:0}
.stamp{position:absolute;right:4vw;bottom:4vh;z-index:40;font-size:11px;letter-spacing:.14em;line-height:1.9;text-transform:uppercase;color:#6f6455;text-align:right;background:transparent;padding:6px 10px}
/* bab 3 horizontal, background gelap dibedakan */
.bab3{height:100vh;background:transparent;color:#f5f0e6;overflow:hidden}
#track{display:flex;align-items:center;gap:6vw;height:100%;padding:0 8vw;width:max-content;will-change:transform}
.card{flex:0 0 auto;position:relative;transform:rotate(-2deg);cursor:pointer;perspective:1400px}
.card:hover{z-index:20}
.card-exit,.card-enter,.card-3d,.card-flip{width:100%;height:100%;transform-style:preserve-3d;will-change:transform}
.card-face{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;backface-visibility:hidden;outline:1px solid transparent;box-shadow:0 24px 54px rgba(0,0,0,.5)}
.card-front img{display:block;width:100%;height:100%;object-fit:cover}
.card-shade{position:absolute;inset:0;background:#17140f;opacity:0;pointer-events:none}
.card-back{background:#ffffff;transform:rotateY(180deg)}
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
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.stories{position:relative;background:transparent;color:#2b2620}
.stories-stage{position:relative;width:100%;height:100vh;overflow:hidden}
.stories-svg{display:block;width:100%;height:auto;overflow:visible;will-change:transform}
.stories-decor{position:absolute;top:0;left:0;width:100%;aspect-ratio:1200/3845;pointer-events:none;overflow:hidden;will-change:transform;z-index:1}
.stories-kincir-wrap{position:absolute;left:74.5%;top:34.07%;width:45%;aspect-ratio:1/1;transform-origin:50% 50%;will-change:transform,opacity}
.stories-kincir-spin{width:100%;height:100%;transform-origin:50% 50%;will-change:transform}
.stories-kincir{display:block;width:100%;height:100%;object-fit:contain;transform:scaleX(-1);transform-origin:50% 50%}
.stories-kincir-blue-wrap{position:absolute;left:-17.5%;top:75.45%;width:45%;aspect-ratio:1/1;transform-origin:50% 50%}
.stories-kincir-blue-spin{width:100%;height:100%;transform-origin:50% 50%;will-change:transform}
.stories-kincir-blue{display:block;width:100%;height:100%;object-fit:contain;transform-origin:50% 50%}
.stories-captions{position:absolute;top:0;left:0;width:100%;aspect-ratio:1200/3845;list-style:none;padding:0;margin:0;pointer-events:none;will-change:transform;z-index:2}
.story-caption-slot{position:absolute;will-change:opacity,transform}
.story-caption{margin:0;font-family:'Bagel Fat One';font-weight:400;font-size:clamp(14px,3.9vw,76px);line-height:1.12;letter-spacing:.015em;color:#2b2620;transform:translateY(-50%)}
.story-caption-line{display:block;white-space:nowrap}
.story-frame{fill:#f7f2e9;stroke:#2b2620;stroke-width:3.5;stroke-linejoin:round}
/* bab DrawSVG */
.bab5{height:100vh;background:#141414;color:#f5f0e6;display:flex;align-items:center;justify-content:center}
.bab5 h2{position:absolute;font-family:'Bagel Fat One';font-size:clamp(56px,8vw,120px)}
.end{height:70vh;display:flex;align-items:center;justify-content:center;font-family:'Bagel Fat One';font-size:52px;background:#f7f2e9}

</style>
