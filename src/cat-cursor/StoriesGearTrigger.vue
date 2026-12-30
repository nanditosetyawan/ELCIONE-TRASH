<script setup lang="ts">
// ============================================================================
// SECTION: TOMBOL GERIGI OUTLINE GRADASI OUR STORIES (KHUSUS DESKTOP)
// ============================================================================
import { computed } from 'vue'

defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  (e: 'open'): void
}>()

// Membangun path gerigi presisi 12 gigi (outline kosong, tanpa fill) pada viewBox 0 0 360 360
const buildGearOutlinePath = (
  cx: number,
  cy: number,
  teeth: number,
  rRoot: number,
  rTip: number
): string => {
  const step = (Math.PI * 2) / teeth
  const pts: string[] = []
  for (let i = 0; i < teeth; i++) {
    const base = i * step
    const a0 = base
    const a1 = base + step * 0.17
    const a2 = base + step * 0.30
    const a3 = base + step * 0.52
    const a4 = base + step * 0.65
    const a5 = base + step * 0.85
    const p = (r: number, a: number) => `${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`
    pts.push(i === 0 ? `M ${p(rRoot, a0)}` : `L ${p(rRoot, a0)}`)
    pts.push(`L ${p(rRoot, a1)}`)
    pts.push(`L ${p(rTip, a2)}`)
    pts.push(`L ${p(rTip, a3)}`)
    pts.push(`L ${p(rRoot, a4)}`)
    pts.push(`L ${p(rRoot, a5)}`)
  }
  pts.push('Z')
  return pts.join(' ')
}

const gearOuterPath = computed(() => buildGearOutlinePath(180, 180, 12, 146, 168))

const spokeLines = computed(() => {
  const list: Array<{ x1: string; y1: string; x2: string; y2: string; grad: string }> = []
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 12
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    list.push({
      x1: (180 + cos * 62).toFixed(2),
      y1: (180 + sin * 62).toFixed(2),
      x2: (180 + cos * 116).toFixed(2),
      y2: (180 + sin * 116).toFixed(2),
      grad: i % 2 === 0 ? 'url(#storiesGearSpokeA)' : 'url(#storiesGearSpokeB)'
    })
  }
  return list
})
</script>

<template>
  <div class="stories-gear-wrap">
    <button
      type="button"
      class="stories-gear-btn"
      :class="{ 'is-open': isOpen }"
      aria-label="Buka pengaturan kursor kucing"
      :aria-expanded="isOpen"
      aria-haspopup="dialog"
      @click="emit('open')"
    >
      <div class="stories-gear-spin">
        <svg
          class="stories-gear-svg"
          viewBox="0 0 360 360"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="storiesGearOuterGrad" x1="20" y1="24" x2="332" y2="336" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#35d461" />
              <stop offset="34%" stop-color="#d98a4e" />
              <stop offset="68%" stop-color="#b56550" />
              <stop offset="100%" stop-color="#3d6b8a" />
            </linearGradient>
            <linearGradient id="storiesGearMidGrad" x1="310" y1="54" x2="54" y2="306" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#b56550" />
              <stop offset="50%" stop-color="#d98a4e" />
              <stop offset="100%" stop-color="#35d461" />
            </linearGradient>
            <linearGradient id="storiesGearInnerGrad" x1="115" y1="115" x2="245" y2="245" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#3d6b8a" />
              <stop offset="50%" stop-color="#35d461" />
              <stop offset="100%" stop-color="#d98a4e" />
            </linearGradient>
            <linearGradient id="storiesGearSpokeA" x1="60" y1="60" x2="300" y2="300" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#35d461" />
              <stop offset="100%" stop-color="#b56550" />
            </linearGradient>
            <linearGradient id="storiesGearSpokeB" x1="300" y1="60" x2="60" y2="300" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#3d6b8a" />
              <stop offset="100%" stop-color="#d98a4e" />
            </linearGradient>
          </defs>

          <!-- Garis gerigi luar (outline gradasi multi-warna, isi kosong) -->
          <path
            :d="gearOuterPath"
            fill="none"
            stroke="url(#storiesGearOuterGrad)"
            stroke-width="2.6"
            stroke-linejoin="round"
            stroke-linecap="round"
          />

          <!-- Cincin presisi kedua (garis putus halus beda warna gradasi) -->
          <circle
            cx="180"
            cy="180"
            r="128"
            fill="none"
            stroke="url(#storiesGearMidGrad)"
            stroke-width="1.5"
            stroke-dasharray="14 10"
            stroke-linecap="round"
            opacity="0.82"
          />

          <!-- Cincin struktur tengah -->
          <circle
            cx="180"
            cy="180"
            r="116"
            fill="none"
            stroke="url(#storiesGearOuterGrad)"
            stroke-width="1.4"
            opacity="0.65"
          />

          <!-- Jari-jari tipis berselang warna -->
          <line
            v-for="(sp, idx) in spokeLines"
            :key="idx"
            :x1="sp.x1"
            :y1="sp.y1"
            :x2="sp.x2"
            :y2="sp.y2"
            :stroke="sp.grad"
            stroke-width="1.45"
            stroke-linecap="round"
            opacity="0.72"
          />

          <!-- Cincin poros tengah & lubang dalam (tetap kosong) -->
          <circle
            cx="180"
            cy="180"
            r="62"
            fill="none"
            stroke="url(#storiesGearInnerGrad)"
            stroke-width="2.1"
          />
          <circle
            cx="180"
            cy="180"
            r="44"
            fill="none"
            stroke="url(#storiesGearMidGrad)"
            stroke-width="1.35"
            stroke-dasharray="6 8"
            stroke-linecap="round"
            opacity="0.75"
          />
        </svg>
      </div>
    </button>
  </div>
</template>

<style scoped>
.stories-gear-wrap {
  --gear-size: calc(350 * var(--u));
  position: absolute;
  right: calc(-0.5 * var(--gear-size));
  top: 19.30%;
  transform: translateY(-50%);
  width: var(--gear-size);
  aspect-ratio: 1 / 1;
  transform-origin: 50% 50%;
  overflow: visible;
  contain: layout style;
  pointer-events: none;
}

.stories-gear-btn {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  pointer-events: auto;
  cursor: pointer;
  transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease;
}

.stories-gear-btn:hover {
  transform: scale(1.035);
  filter: drop-shadow(0 0 calc(10 * var(--u)) rgba(53, 212, 97, 0.24));
}

.stories-gear-btn:active {
  transform: scale(0.985);
}

.stories-gear-btn:focus-visible {
  outline: 2px solid #35d461;
  outline-offset: calc(4 * var(--u));
}

.stories-gear-spin {
  width: 100%;
  height: 100%;
  transform-origin: 50% 50%;
  will-change: transform;
  backface-visibility: hidden;
  animation: storiesGearSpinCCW 28s linear infinite;
  animation-play-state: paused;
}

.stories-gear-spin.is-spinning {
  animation-play-state: running;
}

@keyframes storiesGearSpinCCW {
  from {
    transform: rotate(0deg) translateZ(0);
  }
  to {
    transform: rotate(-360deg) translateZ(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .stories-gear-spin {
    animation: none;
  }
}

.stories-gear-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

@media (pointer: coarse), (hover: none) {
  .stories-gear-wrap {
    display: none !important;
  }
}
</style>
