// ============================================================================
// SECTION: CSP-SAFE FONT REGISTRATION (BASE_URL AWARE FOR ROOT & GH PAGES)
// ============================================================================
let fontsRegistrationPromise: Promise<void> | null = null

const KALAM_LATIN_EXT_RANGE =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF'

const KALAM_LATIN_RANGE =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'

export const registerMobileFonts = (): Promise<void> => {
  if (fontsRegistrationPromise) return fontsRegistrationPromise

  fontsRegistrationPromise = (async () => {
    if (typeof document === 'undefined' || typeof FontFace === 'undefined' || !document.fonts) {
      return
    }

    const base = import.meta.env.BASE_URL
    const faces = [
      new FontFace('Bagel Fat One', `url("${base}BagelFatOne-Regular.ttf") format("truetype")`, {
        style: 'normal',
        weight: '400',
        display: 'swap'
      }),
      new FontFace(
        'Kalam',
        `url("${base}fonts/kalam-400-latin-ext.woff2") format("woff2")`,
        {
          style: 'normal',
          weight: '400',
          display: 'swap',
          unicodeRange: KALAM_LATIN_EXT_RANGE
        }
      ),
      new FontFace(
        'Kalam',
        `url("${base}fonts/kalam-400-latin.woff2") format("woff2")`,
        {
          style: 'normal',
          weight: '400',
          display: 'swap',
          unicodeRange: KALAM_LATIN_RANGE
        }
      )
    ]

    for (const face of faces) {
      document.fonts.add(face)
    }

    await Promise.allSettled(faces.map((face) => face.load()))
  })()

  return fontsRegistrationPromise
}
