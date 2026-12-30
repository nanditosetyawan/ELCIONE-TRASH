<script setup lang="ts">
// ============================================================================
// SECTION: JENDELA PENGATURAN KURSOR KUCING (EDITORIAL WARM PAPER + COOLICONS)
// ============================================================================
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  getCatCursorSettings,
  getCatCursorStyles,
  resetCatCursorSettings,
  subscribeCatCursorSettings,
  updateCatCursorSettings,
  type CatCursorSettings,
  type CatStyleDef,
  type CatToyPref
} from './index'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

// Coolicons v5.5.0 line/round SVG paths (viewBox 0 0 24 24)
const ICON_CLOSE = 'M6 6L18 18M18 6L6 18'
const ICON_CHECK = 'M6 12L10 16L18 8'
const ICON_POWER =
  'M17 7C20.31371 9.76142 20.76142 14.68629 18 18C14.8775 21.747 9.1225 21.747 6 18C3.23858 14.68629 3.68629 9.76142 7 7M12 3V11'
const ICON_CURSOR =
  'M12 6L18 8C19.10707 8.36902 19.73805 9.63098 19 10L17 11C16.01608 11.49196 16.01608 13.01608 17 14L19 16C19.55228 16.55228 19.55228 17.44772 19 18L18 19C17.44772 19.55228 16.55228 19.55228 16 19L14 17C13.01608 16.01608 11.49196 16.01608 11 17L10 19C9.63098 19.73805 8.36902 19.10707 8 18L4 6C3.58798 4.76393 4.76393 3.58798 6 4L12 6Z'
const ICON_VOL_HIGH =
  'M11 7V17C11 18.10707 9.73805 18.73805 9 18L8 17C7.35971 16.35971 6.64029 16 6 16H5C3.89543 16 3 15.10457 3 14V10C3 8.89543 3.89543 8 5 8H6C6.64029 8 7.35971 7.64029 8 7L9 6C9.73805 5.26195 11 5.89293 11 7ZM15 8C16.6148 10.42221 16.6148 13.57779 15 16M18 5C21.20234 9.11729 21.20234 14.88271 18 19'
const ICON_VOL_OFF =
  'M8 8C6.89543 8 6 8.89543 6 10V14C6 15.10457 6.89543 16 8 16H9C9.64029 16 10.35971 16.35971 11 17L12 18C12.73805 18.73805 14 18.10707 14 17V14M14 8V7C14 5.89293 12.73805 5.26195 12 6M2 2L22 22'
const ICON_SLIDER =
  'M8 6C8 7.10457 8.89543 8 10 8C11.10457 8 12 7.10457 12 6C12 4.89543 11.10457 4 10 4C8.89543 4 8 4.89543 8 6ZM14 12C14 13.10457 14.89543 14 16 14C17.10457 14 18 13.10457 18 12C18 10.89543 17.10457 10 16 10C14.89543 10 14 10.89543 14 12ZM6 18C6 19.10457 6.89543 20 8 20C9.10457 20 10 19.10457 10 18C10 16.89543 9.10457 16 8 16C6.89543 16 6 16.89543 6 18ZM3 6H8M12 6H21M3 12H14M18 12H21M3 18H6M10 18H21'
const ICON_UNDO =
  'M5 15C5.77033 16.79744 7.20256 18.22967 9 19C10.91574 19.82103 13.08426 19.82103 15 19C16.79744 18.22967 18.22967 16.79744 19 15C19.82103 13.08426 19.82103 10.91574 19 9C18.22967 7.20256 16.79744 5.77033 15 5C13.08426 4.17897 10.91574 4.17897 9 5C7.20256 5.77033 5.77033 7.20256 5 9M11 9H5V3'

type StyleTab = 'all' | 'cats' | 'animals' | 'heroes'

const settings = ref<CatCursorSettings>(getCatCursorSettings())
const styles = ref<CatStyleDef[]>([])
const activeTab = ref<StyleTab>('all')
let unsubscribe: (() => void) | null = null

const toyOptions: Array<{ id: CatToyPref; label: string }> = [
  { id: 'any', label: 'Acak' },
  { id: 'yarn', label: 'Benang' },
  { id: 'mouse', label: 'Tikus' },
  { id: 'feather', label: 'Bulu' },
  { id: 'fish', label: 'Ikan' },
  { id: 'none', label: 'Off' }
]

const styleTabs: Array<{ id: StyleTab; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'cats', label: 'Kucing' },
  { id: 'animals', label: 'Hewan' },
  { id: 'heroes', label: 'Hero' }
]

const filteredStyles = computed(() => {
  if (activeTab.value === 'all') return styles.value
  if (activeTab.value === 'heroes') {
    return styles.value.filter((s) => s.power && s.power !== 'none')
  }
  if (activeTab.value === 'animals') {
    return styles.value.filter((s) => (s.animal || 'cat') !== 'cat' && (!s.power || s.power === 'none'))
  }
  return styles.value.filter((s) => (s.animal || 'cat') === 'cat' && (!s.power || s.power === 'none'))
})

const activeStyleName = computed(() => {
  const found = styles.value.find((s) => s.id === settings.value.styleId)
  return found?.name ?? 'Midnight'
})

const sizePercent = computed(() => Math.round((settings.value.size / 0.9) * 100))
const volumePercent = computed(() => Math.round(settings.value.volume * 100))
const sizeFillPct = computed(() => `${(((sizePercent.value - 50) / (150 - 50)) * 100).toFixed(1)}%`)
const volumeFillPct = computed(() => `${(settings.value.volume * 100).toFixed(1)}%`)

const selectStyle = (id: string) => {
  updateCatCursorSettings({ styleId: id })
}

const toggleEnabled = () => {
  updateCatCursorSettings({ enabled: !settings.value.enabled })
}

const toggleShowDot = () => {
  updateCatCursorSettings({ showDot: !settings.value.showDot })
}

const onSizeInput = (e: Event) => {
  const pct = Number((e.target as HTMLInputElement).value)
  if (Number.isFinite(pct)) {
    updateCatCursorSettings({ size: Math.round(pct * 9) / 1000 })
  }
}

const onVolumeInput = (e: Event) => {
  const val = Number((e.target as HTMLInputElement).value)
  if (Number.isFinite(val)) updateCatCursorSettings({ volume: val })
}

const selectToy = (toy: CatToyPref) => {
  updateCatCursorSettings({ toy })
}

const onReset = () => {
  resetCatCursorSettings()
  activeTab.value = 'all'
}

const onEscKey = (e: KeyboardEvent) => {
  if (props.open && e.key === 'Escape') {
    emit('close')
  }
}

const loadStylesIfNeeded = async () => {
  if (styles.value.length > 0) return
  styles.value = await getCatCursorStyles()
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      void loadStylesIfNeeded()
    }
  },
  { immediate: true }
)

onMounted(() => {
  unsubscribe = subscribeCatCursorSettings((next) => {
    settings.value = next
  })
  window.addEventListener('keydown', onEscKey)
})

onUnmounted(() => {
  unsubscribe?.()
  unsubscribe = null
  window.removeEventListener('keydown', onEscKey)
})
</script>

<template>
  <Transition name="cat-modal-fade">
    <div
      v-if="open"
      class="cat-settings-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catSettingsTitle"
      @click.self="emit('close')"
    >
      <div class="cat-settings-card" @wheel.stop>
        <!-- Header -->
        <header class="cat-settings-head">
          <div class="cat-settings-title-wrap">
            <h3 id="catSettingsTitle" class="cat-settings-title">Cat Cursor</h3>
            <p class="cat-settings-sub">
              <span
                class="cat-status-dot"
                :class="{ 'is-live': settings.enabled }"
                aria-hidden="true"
              />
              <span>{{ settings.enabled ? 'Aktif: ' + activeStyleName : 'Nonaktif' }}</span>
            </p>
          </div>

          <button
            type="button"
            class="cat-settings-close"
            aria-label="Tutup pengaturan kursor"
            @click="emit('close')"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                :d="ICON_CLOSE"
                stroke="currentColor"
                stroke-width="1.85"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </header>

        <div class="cat-settings-body">
          <!-- Quick Switches (2 flush editorial cells) -->
          <section class="cat-settings-toggles" aria-label="Pengaturan utama">
            <button
              type="button"
              role="switch"
              class="cat-toggle-cell"
              :class="{ 'is-on': settings.enabled }"
              :aria-checked="settings.enabled"
              @click="toggleEnabled"
            >
              <span class="cat-toggle-left">
                <svg class="cat-toggle-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    :d="ICON_POWER"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <span class="cat-toggle-name">Kursor Kucing</span>
              </span>
              <span class="cat-switch" aria-hidden="true">
                <span class="cat-switch-knob" />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              class="cat-toggle-cell"
              :class="{ 'is-on': settings.showDot && settings.enabled }"
              :disabled="!settings.enabled"
              :aria-checked="settings.showDot"
              @click="toggleShowDot"
            >
              <span class="cat-toggle-left">
                <svg class="cat-toggle-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    :d="ICON_CURSOR"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <span class="cat-toggle-name">Bola Pointer</span>
              </span>
              <span class="cat-switch" aria-hidden="true">
                <span class="cat-switch-knob" />
              </span>
            </button>
          </section>

          <!-- Pilihan Karakter (17 jenis dari cat.js) -->
          <section class="cat-settings-section cat-picker-section" aria-label="Pilih jenis karakter">
            <div class="cat-section-bar">
              <span class="cat-section-label">KARAKTER ({{ styles.length }})</span>
              <div class="cat-tabs" role="tablist" aria-label="Filter karakter">
                <button
                  v-for="tab in styleTabs"
                  :key="tab.id"
                  type="button"
                  role="tab"
                  class="cat-tab-btn"
                  :class="{ 'is-active': activeTab === tab.id }"
                  :aria-selected="activeTab === tab.id"
                  @click="activeTab = tab.id"
                >
                  {{ tab.label }}
                </button>
              </div>
            </div>

            <div class="cat-style-grid">
              <p v-if="styles.length === 0" class="cat-style-empty">Memuat karakter...</p>
              <button
                v-for="item in filteredStyles"
                :key="item.id"
                type="button"
                class="cat-style-card"
                :class="{ 'is-active': settings.styleId === item.id }"
                :aria-pressed="settings.styleId === item.id"
                @click="selectStyle(item.id)"
              >
                <span
                  class="cat-swatch"
                  :style="{
                    background: `linear-gradient(135deg, #${item.fur} 0%, #${item.fur} 56%, #${item.fur2} 56%, #${item.fur2} 100%)`
                  }"
                  aria-hidden="true"
                >
                  <span class="cat-swatch-eye" :style="{ background: `#${item.eye}` }" />
                </span>
                <span class="cat-style-name">{{ item.name }}</span>
                <svg
                  v-if="settings.styleId === item.id"
                  class="cat-style-check"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    :d="ICON_CHECK"
                    stroke="currentColor"
                    stroke-width="2.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </div>
          </section>

          <!-- Slider Ukuran & Volume -->
          <section class="cat-settings-sliders" aria-label="Ukuran dan suara">
            <label class="cat-slider-row">
              <span class="cat-slider-top">
                <span class="cat-slider-label">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      :d="ICON_SLIDER"
                      stroke="currentColor"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  Ukuran Kucing
                </span>
                <span class="cat-slider-val">{{ sizePercent }}%</span>
              </span>
              <input
                type="range"
                class="cat-range"
                min="50"
                max="150"
                step="1"
                :value="sizePercent"
                :style="{ '--fill-pct': sizeFillPct }"
                @input="onSizeInput"
              />
            </label>

            <label class="cat-slider-row">
              <span class="cat-slider-top">
                <span class="cat-slider-label">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      :d="settings.volume > 0 ? ICON_VOL_HIGH : ICON_VOL_OFF"
                      stroke="currentColor"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  Volume Suara
                </span>
                <span class="cat-slider-val">{{ volumePercent }}%</span>
              </span>
              <input
                type="range"
                class="cat-range"
                min="0"
                max="1"
                step="0.05"
                :value="settings.volume"
                :style="{ '--fill-pct': volumeFillPct }"
                @input="onVolumeInput"
              />
            </label>
          </section>

          <!-- Mainan Idle -->
          <section class="cat-settings-section cat-toy-section" aria-label="Mainan saat diam">
            <div class="cat-section-bar">
              <span class="cat-section-label">MAINAN SAAT DIAM</span>
            </div>
            <div class="cat-toy-strip">
              <button
                v-for="t in toyOptions"
                :key="t.id"
                type="button"
                class="cat-toy-btn"
                :class="{ 'is-active': settings.toy === t.id }"
                :aria-pressed="settings.toy === t.id"
                @click="selectToy(t.id)"
              >
                {{ t.label }}
              </button>
            </div>
          </section>
        </div>

        <!-- Footer -->
        <footer class="cat-settings-foot">
          <button type="button" class="cat-reset-btn" @click="onReset">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                :d="ICON_UNDO"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Reset Default
          </button>
          <button type="button" class="cat-done-btn" @click="emit('close')">
            Selesai
          </button>
        </footer>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.cat-settings-backdrop {
  --cs-backdrop: rgba(23, 20, 15, 0.36);

  position: fixed;
  inset: 0;
  z-index: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(16px, calc(24 * var(--u)));
  background: var(--cs-backdrop);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}

.cat-settings-card {
  --cs-paper: #ffffff;
  --cs-well: #f2f2f0;
  --cs-card: #ffffff;
  --cs-ink: #2b2620;
  --cs-ink-hover: #433c33;
  --cs-muted: #6b6052;
  --cs-hairline: rgba(43, 38, 32, 0.12);
  --cs-hairline-strong: rgba(43, 38, 32, 0.24);
  --cs-accent: #228b42;
  --cs-backdrop: rgba(23, 20, 15, 0.36);

  width: min(max(500px, calc(572 * var(--u))), calc(0.92 * var(--vw)));
  max-height: min(calc(660 * var(--u)), calc(0.9 * var(--vh)));
  display: flex;
  flex-direction: column;
  border-radius: max(14px, calc(16 * var(--u)));
  background: var(--cs-paper);
  color: var(--cs-ink);
  border: 1px solid rgba(43, 38, 32, 0.15);
  box-shadow: 0 calc(24 * var(--u)) calc(56 * var(--u)) rgba(23, 20, 15, 0.22);
  overflow: hidden;
  font-family: 'Space Mono', monospace;
}

/* Header */
.cat-settings-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: max(12px, calc(16 * var(--u)));
  padding: max(13px, calc(16 * var(--u))) max(18px, calc(22 * var(--u))) max(12px, calc(14 * var(--u)));
  border-bottom: 1px solid var(--cs-hairline);
  background: var(--cs-paper);
  flex-shrink: 0;
}

.cat-settings-title-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.cat-settings-title {
  margin: 0;
  font-family: 'Bagel Fat One', sans-serif;
  font-weight: 400;
  font-size: max(22px, calc(26 * var(--u)));
  line-height: 1.08;
  color: var(--cs-ink);
}

.cat-settings-sub {
  margin: max(3px, calc(4 * var(--u))) 0 0;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: max(10.5px, calc(11 * var(--u)));
  line-height: 1.25;
  color: var(--cs-muted);
  white-space: nowrap;
}

.cat-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(43, 38, 32, 0.25);
  flex-shrink: 0;
}

.cat-status-dot.is-live {
  background: var(--cs-accent);
}

.cat-settings-close {
  width: max(32px, calc(34 * var(--u)));
  height: max(32px, calc(34 * var(--u)));
  border-radius: max(8px, calc(9 * var(--u)));
  border: 1px solid transparent;
  background: transparent;
  color: var(--cs-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  flex-shrink: 0;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.cat-settings-close svg {
  width: max(16px, calc(17 * var(--u)));
  height: max(16px, calc(17 * var(--u)));
}

.cat-settings-close:hover {
  background: var(--cs-well);
  color: var(--cs-ink);
}

/* Body */
.cat-settings-body {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  min-height: 0;
}

.cat-settings-body::-webkit-scrollbar,
.cat-style-grid::-webkit-scrollbar {
  width: 5px;
}

.cat-settings-body::-webkit-scrollbar-thumb,
.cat-style-grid::-webkit-scrollbar-thumb {
  background: rgba(43, 38, 32, 0.22);
  border-radius: 999px;
}

/* Quick Switches (2 flush editorial cells) */
.cat-settings-toggles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-bottom: 1px solid var(--cs-hairline);
}

.cat-toggle-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: max(10px, calc(12 * var(--u)));
  padding: max(10px, calc(12 * var(--u))) max(18px, calc(22 * var(--u)));
  border: none;
  background: transparent;
  color: var(--cs-ink);
  font-family: inherit;
  text-align: left;
  transition: background-color 0.16s ease, opacity 0.16s ease;
}

.cat-toggle-cell:first-child {
  border-right: 1px solid var(--cs-hairline);
}

.cat-toggle-cell:hover:not(:disabled) {
  background: var(--cs-well);
}

.cat-toggle-cell:disabled {
  opacity: 0.45;
}

.cat-toggle-left {
  display: inline-flex;
  align-items: center;
  gap: max(8px, calc(9 * var(--u)));
  min-width: 0;
}

.cat-toggle-icon {
  width: 15px;
  height: 15px;
  color: var(--cs-muted);
  flex-shrink: 0;
  transition: color 0.16s ease;
}

.cat-toggle-cell.is-on .cat-toggle-icon {
  color: var(--cs-ink);
}

.cat-toggle-name {
  font-size: max(11px, calc(11.5 * var(--u)));
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}

.cat-switch {
  width: 34px;
  height: 19px;
  border-radius: 999px;
  background: rgba(43, 38, 32, 0.22);
  padding: 2px;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  transition: background-color 0.18s ease;
}

.cat-toggle-cell.is-on .cat-switch {
  background: var(--cs-accent);
}

.cat-switch-knob {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--cs-card);
  box-shadow: 0 2px 5px rgba(23, 20, 15, 0.34), 0 0 0 1px rgba(43, 38, 32, 0.08);
  transform: translateX(0);
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

.cat-toggle-cell.is-on .cat-switch-knob {
  transform: translateX(15px);
}

/* Sections */
.cat-settings-section {
  display: flex;
  flex-direction: column;
  gap: max(8px, calc(10 * var(--u)));
  padding: max(12px, calc(14 * var(--u))) max(18px, calc(22 * var(--u)));
}

.cat-picker-section {
  border-bottom: 1px solid var(--cs-hairline);
}

.cat-section-bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: max(10px, calc(12 * var(--u)));
}

.cat-section-label {
  font-size: max(10px, calc(10.5 * var(--u)));
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--cs-muted);
  font-weight: 700;
  white-space: nowrap;
}

/* Flat Underline Tabs */
.cat-tabs {
  display: inline-flex;
  align-items: center;
  gap: max(12px, calc(14 * var(--u)));
}

.cat-tab-btn {
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--cs-muted);
  font-family: inherit;
  font-size: max(10.5px, calc(11 * var(--u)));
  font-weight: 700;
  padding: 2px 1px 4px;
  border-radius: 0;
  white-space: nowrap;
  transition: color 0.16s ease, border-color 0.16s ease;
}

.cat-tab-btn:hover {
  color: var(--cs-ink);
}

.cat-tab-btn.is-active {
  color: var(--cs-ink);
  border-bottom-color: var(--cs-ink);
}

/* Character Picker Grid */
.cat-style-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: max(7px, calc(8 * var(--u)));
  max-height: max(164px, calc(184 * var(--u)));
  min-height: max(118px, calc(132 * var(--u)));
  align-content: start;
  overflow-y: auto;
  padding: 1px 3px 2px 1px;
}

.cat-style-empty {
  grid-column: 1 / -1;
  margin: auto 0;
  padding: 24px 0;
  text-align: center;
  font-size: max(11px, calc(11.5 * var(--u)));
  color: var(--cs-muted);
}

.cat-style-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: max(6px, calc(8 * var(--u)));
  padding: max(7px, calc(8 * var(--u))) max(8px, calc(10 * var(--u)));
  border-radius: max(8px, calc(9 * var(--u)));
  border: 1px solid rgba(43, 38, 32, 0.1);
  background: var(--cs-card);
  color: var(--cs-ink);
  box-shadow: 0 2px 8px rgba(43, 38, 32, 0.08), 0 1px 2px rgba(43, 38, 32, 0.05);
  font-family: inherit;
  text-align: left;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.cat-style-card:hover:not(.is-active) {
  border-color: var(--cs-hairline-strong);
}

.cat-style-card.is-active {
  background: var(--cs-ink);
  border-color: var(--cs-ink);
  color: var(--cs-paper);
}

.cat-swatch {
  position: relative;
  width: max(20px, calc(22 * var(--u)));
  height: max(20px, calc(22 * var(--u)));
  border-radius: 50%;
  border: 1.5px solid rgba(43, 38, 32, 0.2);
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.cat-style-card.is-active .cat-swatch {
  border-color: rgba(247, 242, 233, 0.48);
}

.cat-swatch-eye {
  width: max(5.5px, calc(6.5 * var(--u)));
  height: max(5.5px, calc(6.5 * var(--u)));
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.3);
}

.cat-style-name {
  font-size: max(10.5px, calc(11 * var(--u)));
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}

.cat-style-check {
  width: 12px;
  height: 12px;
  color: var(--cs-paper);
  flex-shrink: 0;
}

/* Hairline Tactile Sliders */
.cat-settings-sliders {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: max(18px, calc(24 * var(--u)));
  padding: max(12px, calc(14 * var(--u))) max(18px, calc(22 * var(--u)));
  border-bottom: 1px solid var(--cs-hairline);
}

.cat-slider-row {
  display: flex;
  flex-direction: column;
  gap: max(9px, calc(10 * var(--u)));
  min-width: 0;
}

.cat-slider-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cat-slider-label {
  display: inline-flex;
  align-items: center;
  gap: max(6px, calc(7 * var(--u)));
  font-size: max(10.5px, calc(11 * var(--u)));
  font-weight: 700;
  color: var(--cs-ink);
  white-space: nowrap;
}

.cat-slider-label svg {
  width: 14px;
  height: 14px;
  color: var(--cs-muted);
  flex-shrink: 0;
}

.cat-slider-val {
  font-size: max(10.5px, calc(11 * var(--u)));
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--cs-ink);
  white-space: nowrap;
}

.cat-range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 3px;
  margin: 5px 0;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--cs-ink) 0%,
    var(--cs-ink) var(--fill-pct, 50%),
    var(--cs-hairline) var(--fill-pct, 50%),
    var(--cs-hairline) 100%
  );
  outline: none;
}

.cat-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--cs-card);
  border: 2px solid var(--cs-ink);
  box-shadow: 0 1px 3px rgba(43, 38, 32, 0.22);
}

.cat-range::-moz-range-track {
  height: 3px;
  border-radius: 999px;
  background: transparent;
}

.cat-range::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--cs-card);
  border: 2px solid var(--cs-ink);
  box-shadow: 0 1px 3px rgba(43, 38, 32, 0.22);
}

/* Recessed Mechanical Toy Segmented Strip */
.cat-toy-section {
  padding-top: max(11px, calc(13 * var(--u)));
  padding-bottom: max(12px, calc(14 * var(--u)));
}

.cat-toy-strip {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 2px;
  background: var(--cs-well);
  border-radius: max(9px, calc(10 * var(--u)));
  padding: 3px;
}

.cat-toy-btn {
  border: none;
  background: transparent;
  color: var(--cs-muted);
  font-family: inherit;
  font-size: max(10px, calc(10.5 * var(--u)));
  font-weight: 700;
  padding: max(6px, calc(7 * var(--u))) max(4px, calc(6 * var(--u)));
  border-radius: max(6px, calc(7 * var(--u)));
  white-space: nowrap;
  text-align: center;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.cat-toy-btn:hover:not(.is-active) {
  color: var(--cs-ink);
}

.cat-toy-btn.is-active {
  background: var(--cs-card);
  color: var(--cs-ink);
  box-shadow: 0 2px 7px rgba(43, 38, 32, 0.14), 0 0 0 1px rgba(43, 38, 32, 0.08);
}

/* Footer */
.cat-settings-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: max(10px, calc(12 * var(--u))) max(18px, calc(22 * var(--u)));
  border-top: 1px solid var(--cs-hairline);
  background: #fafafa;
  flex-shrink: 0;
}

.cat-reset-btn {
  display: inline-flex;
  align-items: center;
  gap: max(6px, calc(7 * var(--u)));
  border: 1px solid #c63b32;
  background: #c63b32;
  color: #ffffff;
  font-family: inherit;
  font-size: max(10.5px, calc(11 * var(--u)));
  font-weight: 700;
  padding: max(7px, calc(8 * var(--u))) max(12px, calc(14 * var(--u)));
  border-radius: max(8px, calc(9 * var(--u)));
  white-space: nowrap;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.cat-reset-btn svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.cat-reset-btn:hover {
  background: #a82f27;
  border-color: #a82f27;
  color: #ffffff;
}

.cat-done-btn {
  border: 1px solid var(--cs-ink);
  background: var(--cs-ink);
  color: var(--cs-paper);
  font-family: inherit;
  font-size: max(10.5px, calc(11 * var(--u)));
  font-weight: 700;
  padding: max(7px, calc(8 * var(--u))) max(18px, calc(22 * var(--u)));
  border-radius: max(8px, calc(9 * var(--u)));
  white-space: nowrap;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.cat-done-btn:hover {
  background: var(--cs-ink-hover);
  border-color: var(--cs-ink-hover);
}

/* Focus-visible accessibility */
.cat-settings-close:focus-visible,
.cat-tab-btn:focus-visible,
.cat-style-card:focus-visible,
.cat-toy-btn:focus-visible,
.cat-reset-btn:focus-visible,
.cat-done-btn:focus-visible {
  outline: 2px solid var(--cs-ink);
  outline-offset: 2px;
}

.cat-toggle-cell:focus-visible {
  outline: 2px solid var(--cs-ink);
  outline-offset: -2px;
}

.cat-range:focus-visible {
  outline: 2px solid var(--cs-ink);
  outline-offset: 2px;
}

/* Modal transitions */
.cat-modal-fade-enter-active,
.cat-modal-fade-leave-active {
  transition: opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.cat-modal-fade-enter-active .cat-settings-card,
.cat-modal-fade-leave-active .cat-settings-card {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
}

.cat-modal-fade-enter-from,
.cat-modal-fade-leave-to {
  opacity: 0;
}

.cat-modal-fade-enter-from .cat-settings-card,
.cat-modal-fade-leave-to .cat-settings-card {
  opacity: 0;
  transform: translate3d(0, 10px, 0) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .cat-settings-close,
  .cat-toggle-cell,
  .cat-toggle-icon,
  .cat-switch,
  .cat-switch-knob,
  .cat-tab-btn,
  .cat-style-card,
  .cat-toy-btn,
  .cat-reset-btn,
  .cat-done-btn,
  .cat-modal-fade-enter-active,
  .cat-modal-fade-leave-active,
  .cat-modal-fade-enter-active .cat-settings-card,
  .cat-modal-fade-leave-active .cat-settings-card {
    transition: none !important;
  }
}
</style>
