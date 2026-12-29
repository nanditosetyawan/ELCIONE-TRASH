// ============================================================================
// SECTION: MOBILE MEDIA & UI GUARD (ANTI CONTEXT-MENU, DRAG, & SELECT)
// ============================================================================
const MEDIA_GUARD_SELECTOR =
  'img, video, picture, canvas, svg, image, .ph, .card, .vcard, .vcard-player, .track-cover, .nav-disc-wrap, .mobile-disc-wrap, #hero, .stories-viewport, .c-pigura-group, .c-pigura-exit, [data-media-guard]'

const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [contenteditable=""], [data-allow-select]'

const MEDIA_DRAGGABLE_SELECTOR = 'img, video, picture, canvas, svg, image'

const MEDIA_NOINDEX_SELECTOR =
  'img, video, picture, canvas, svg, image, .c-pigura-group, .mobile-disc-wrap, [data-media-guard]'

const resolveGuardEl = (target: EventTarget | null): Element | null => {
  if (target instanceof Element) return target
  if (target instanceof Node) return target.parentElement
  return null
}

const applyMediaAttrs = (node: Element) => {
  const needsDraggable = node.matches(MEDIA_DRAGGABLE_SELECTOR)
  if (
    node.hasAttribute('data-media-noindex') &&
    (!needsDraggable || node.getAttribute('draggable') === 'false')
  ) {
    return
  }

  if (needsDraggable) {
    if (node.getAttribute('draggable') !== 'true') {
      node.setAttribute('draggable', 'false')
    }
  }

  if (node.matches(MEDIA_NOINDEX_SELECTOR)) {
    if (!node.hasAttribute('data-nosnippet')) node.setAttribute('data-nosnippet', '')
    if (!node.hasAttribute('data-media-noindex')) node.setAttribute('data-media-noindex', 'true')
  }

  if (node.tagName === 'IMG' && !node.hasAttribute('referrerpolicy')) {
    node.setAttribute('referrerpolicy', 'no-referrer')
  }

  if (node.tagName === 'VIDEO') {
    if (!node.hasAttribute('controlslist')) {
      node.setAttribute('controlslist', 'nodownload noremoteplayback')
    }
    if (!node.hasAttribute('disablepictureinpicture')) {
      node.setAttribute('disablepictureinpicture', '')
    }
    if (!node.hasAttribute('disableremoteplayback')) {
      node.setAttribute('disableremoteplayback', '')
    }
  }
}

const lockMediaDragAttrs = (root: ParentNode) => {
  if (root instanceof Element) applyMediaAttrs(root)
  root.querySelectorAll(MEDIA_NOINDEX_SELECTOR).forEach(applyMediaAttrs)
}

export const attachMobileMediaGuard = (rootEl: HTMLElement): (() => void) => {
  lockMediaDragAttrs(rootEl)

  const mediaGuardObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const added of m.addedNodes) {
        if (added instanceof Element) lockMediaDragAttrs(added)
      }
    }
  })
  mediaGuardObserver.observe(rootEl, { childList: true, subtree: true })

  const onGuardContextMenu = (e: MouseEvent) => {
    const el = resolveGuardEl(e.target)
    if (!el || el.closest(EDITABLE_SELECTOR)) return
    if (el.closest(MEDIA_GUARD_SELECTOR)) {
      e.preventDefault()
    }
  }

  const onGuardDragStart = (e: DragEvent) => {
    const el = resolveGuardEl(e.target)
    if (
      !el ||
      el.closest(EDITABLE_SELECTOR) ||
      el.closest('[draggable="true"]') ||
      el.closest('.vcard-scrub')
    ) {
      return
    }
    e.preventDefault()
  }

  const onGuardSelectStart = (e: Event) => {
    const el = resolveGuardEl(e.target)
    if (!el || el.closest(EDITABLE_SELECTOR) || el.closest('.vcard-scrub')) return
    e.preventDefault()
  }

  rootEl.addEventListener('contextmenu', onGuardContextMenu, true)
  rootEl.addEventListener('dragstart', onGuardDragStart, true)
  rootEl.addEventListener('selectstart', onGuardSelectStart, true)

  return () => {
    mediaGuardObserver.disconnect()
    rootEl.removeEventListener('contextmenu', onGuardContextMenu, true)
    rootEl.removeEventListener('dragstart', onGuardDragStart, true)
    rootEl.removeEventListener('selectstart', onGuardSelectStart, true)
  }
}
