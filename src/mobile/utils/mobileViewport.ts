// ============================================================================
// SECTION: MOBILE VIEWPORT DETECTOR & STABLE SVH/LVH LOCK CONTROLLER
// ============================================================================
export const MOBILE_MEDIA_QUERY =
  '(max-width: 767px), ((pointer: coarse) and (max-width: 1024px)), ((max-width: 960px) and (max-height: 520px))'

export const isMobileViewportMatch = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia(MOBILE_MEDIA_QUERY).matches

export interface MobileViewportController {
  getVw: () => number
  getSvh: () => number
  getLvh: () => number
  getMu: () => number
  getMuY: () => number
  isLandscape: () => boolean
  remeasure: (notify?: boolean) => void
  cleanup: () => void
}

const isEditableFocused = (): boolean => {
  const active = document.activeElement
  if (!(active instanceof HTMLElement)) return false
  return Boolean(
    active.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
  )
}

const measureViewportUnitPx = (unitExpr: '100svh' | '100lvh', fallbackPx: number): number => {
  const host = document.body ?? document.documentElement
  if (!host) return fallbackPx

  const probe = document.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText =
    'position:fixed;top:0;left:-9999px;width:0;padding:0;margin:0;border:0;visibility:hidden;pointer-events:none;'
  probe.style.height = unitExpr

  if (!probe.style.height) {
    return fallbackPx
  }

  host.appendChild(probe)
  const measured = probe.getBoundingClientRect().height
  probe.remove()

  return Number.isFinite(measured) && measured > 0 ? Math.round(measured) : fallbackPx
}

const detectPhysicalLandscape = (vw: number, lvh: number): boolean => {
  const orientType = window.screen?.orientation?.type
  if (typeof orientType === 'string' && orientType.length > 0) {
    return orientType.startsWith('landscape')
  }
  if (isEditableFocused()) {
    return vw > lvh
  }
  return window.matchMedia('(orientation: landscape)').matches
}

export const createMobileViewportController = (
  rootEl: HTMLElement,
  onStableChange?: () => void
): MobileViewportController => {
  let lockedVw = 390
  let lockedSvh = 667
  let lockedLvh = 844
  let lockedMu = 1
  let lockedMuY = 1
  let lockedLandscape = false
  let rafId: number | null = null
  let orientTimerId: number | null = null

  const applyMeasurements = () => {
    const vw = Math.max(1, Math.round(document.documentElement.clientWidth || window.innerWidth))
    const innerH = Math.max(1, Math.round(window.innerHeight))
    const svh = measureViewportUnitPx('100svh', innerH)
    const lvh = Math.max(svh, measureViewportUnitPx('100lvh', Math.max(innerH, svh)))
    const mu = Math.max(0.82, Math.min(vw / 390, 1.13))
    const muY = Math.max(0.45, Math.min(mu, svh / 700))
    const landscape = detectPhysicalLandscape(vw, lvh)

    lockedVw = vw
    lockedSvh = svh
    lockedLvh = lvh
    lockedMu = mu
    lockedMuY = muY
    lockedLandscape = landscape

    const style = rootEl.style
    style.setProperty('--mob-vw', `${vw}px`)
    style.setProperty('--mob-svh', `${svh}px`)
    style.setProperty('--mob-lvh', `${lvh}px`)
    style.setProperty('--mu', `${mu.toFixed(4)}px`)
    style.setProperty('--mu-y', `${muY.toFixed(4)}px`)
    style.setProperty(
      '--paper-backprint-url',
      `url("${import.meta.env.BASE_URL}photo-paper-backprint.svg")`
    )

    if (!style.getPropertyValue('--lamp-fx')) style.setProperty('--lamp-fx', '82%')
    if (!style.getPropertyValue('--lamp-fy')) style.setProperty('--lamp-fy', '74%')
    if (!style.getPropertyValue('--lamp-fr')) {
      style.setProperty('--lamp-fr', 'clamp(155px, calc(185 * var(--mu)), 220px)')
    }
  }

  const checkStableUpdate = (forceNotify = false) => {
    const nextVw = Math.max(1, Math.round(document.documentElement.clientWidth || window.innerWidth))
    const nextLvh = Math.max(
      lockedSvh,
      measureViewportUnitPx('100lvh', Math.max(window.innerHeight, lockedSvh))
    )
    const nextLandscape = detectPhysicalLandscape(nextVw, nextLvh)

    const widthChanged = Math.abs(nextVw - lockedVw) > 2
    const orientationFlipped = nextLandscape !== lockedLandscape

    if (!forceNotify && !widthChanged && !orientationFlipped) {
      const nextInnerH = Math.max(1, Math.round(window.innerHeight))
      const grownLvh = Math.max(lockedLvh, nextLvh, nextInnerH)
      if (grownLvh > lockedLvh) {
        lockedLvh = grownLvh
        rootEl.style.setProperty('--mob-lvh', `${grownLvh}px`)
      }
      return
    }

    applyMeasurements()
    onStableChange?.()
  }

  const scheduleResizeCheck = () => {
    if (rafId !== null) return
    rafId = window.requestAnimationFrame(() => {
      rafId = null
      checkStableUpdate(false)
    })
  }

  const handleOrientationChange = () => {
    scheduleResizeCheck()
    if (orientTimerId !== null) {
      window.clearTimeout(orientTimerId)
    }
    // iOS Safari updates clientWidth asynchronously ~120ms after orientationchange
    orientTimerId = window.setTimeout(() => {
      orientTimerId = null
      checkStableUpdate(false)
    }, 140)
  }

  applyMeasurements()
  window.addEventListener('resize', scheduleResizeCheck, { passive: true })
  window.addEventListener('orientationchange', handleOrientationChange, { passive: true })

  return {
    getVw: () => lockedVw,
    getSvh: () => lockedSvh,
    getLvh: () => lockedLvh,
    getMu: () => lockedMu,
    getMuY: () => lockedMuY,
    isLandscape: () => lockedLandscape,
    remeasure: (notify = false) => {
      applyMeasurements()
      if (notify) onStableChange?.()
    },
    cleanup: () => {
      window.removeEventListener('resize', scheduleResizeCheck)
      window.removeEventListener('orientationchange', handleOrientationChange)
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      if (orientTimerId !== null) {
        window.clearTimeout(orientTimerId)
        orientTimerId = null
      }
    }
  }
}
