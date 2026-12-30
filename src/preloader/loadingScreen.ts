// ============================================================================
// SECTION: LAYAR LOADING AWAL ELCIONE (MINIMALIS GELAP: CINCIN, PERSEN, LOADING)
// ============================================================================
import type { PreloadProgress } from './cachePreloader'

const OVERLAY_ID = 'elcione-preloader'
const STYLE_ID = 'elcione-preloader-style'

export interface LoadingScreenHandle {
  update: (p: PreloadProgress) => void
  finish: (options: { fastFromCache: boolean }) => Promise<void>
}

export const createStartupLoadingScreen = (): LoadingScreenHandle => {
  document.documentElement.classList.add('elcione-preloading')

  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    style.setAttribute('data-elcione-preloader', 'true')
    style.textContent = `
html.elcione-preloading,
html.elcione-preloading body {
  overflow: hidden !important;
}
@keyframes elcLoadingRingSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
#${OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 9500;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 24px;
  background: var(--surface-dark, #17140f);
  color: #f5f0e6;
  opacity: 1;
  transition: opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity;
  -webkit-user-select: none;
  user-select: none;
}
#${OVERLAY_ID}.is-leaving {
  opacity: 0;
  pointer-events: none;
}
#${OVERLAY_ID} .elc-ring-wrap {
  position: relative;
  width: 84px;
  height: 84px;
  display: flex;
  align-items: center;
  justify-content: center;
}
#${OVERLAY_ID} .elc-ring-svg {
  width: 100%;
  height: 100%;
  display: block;
  transform-origin: 50% 50%;
  will-change: transform;
  animation: elcLoadingRingSpin 1s linear infinite;
}
#${OVERLAY_ID} .elc-ring-track {
  fill: none;
  stroke: rgba(245, 240, 230, 0.14);
  stroke-width: 2;
}
#${OVERLAY_ID} .elc-ring-arc {
  fill: none;
  stroke: #35d461;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-dasharray: 66 173;
}
#${OVERLAY_ID} .elc-load-pct {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Space Mono', ui-monospace, monospace;
  font-size: 14px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  color: #f5f0e6;
}
#${OVERLAY_ID} .elc-load-label {
  font-family: 'Space Mono', ui-monospace, monospace;
  font-size: 11px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.34em;
  padding-left: 0.34em;
  text-transform: uppercase;
  color: rgba(245, 240, 230, 0.52);
}
`
    document.head.appendChild(style)
  }

  let root = document.getElementById(OVERLAY_ID) as HTMLDivElement | null
  if (!root) {
    root = document.createElement('div')
    root.id = OVERLAY_ID
    root.setAttribute('role', 'status')
    root.setAttribute('aria-live', 'polite')
    root.setAttribute('aria-label', 'Loading')
    root.innerHTML = `
      <div class="elc-ring-wrap">
        <svg class="elc-ring-svg" viewBox="0 0 84 84" aria-hidden="true">
          <circle class="elc-ring-track" cx="42" cy="42" r="38" />
          <circle class="elc-ring-arc" cx="42" cy="42" r="38" />
        </svg>
        <span class="elc-load-pct">0%</span>
      </div>
      <span class="elc-load-label">LOADING</span>
    `
    document.body.appendChild(root)
  }

  const pctEl = root.querySelector<HTMLElement>('.elc-load-pct')
  let closed = false

  const update = (p: PreloadProgress) => {
    if (closed) return
    if (pctEl) {
      pctEl.textContent = `${p.percent}%`
    }
  }

  const finish = async (options: { fastFromCache: boolean }) => {
    if (closed) return
    closed = true
    if (pctEl) pctEl.textContent = '100%'

    // Pertahankan jeda & timing pelepasan tirai loading persis seperti sebelumnya
    await new Promise<void>((resolve) =>
      window.setTimeout(resolve, options.fastFromCache ? 160 : 240)
    )

    document.documentElement.classList.remove('elcione-preloading')

    root.classList.add('is-leaving')
    await new Promise<void>((resolve) => window.setTimeout(resolve, 440))
    root.remove()
    style.remove()
  }

  return { update, finish }
}
