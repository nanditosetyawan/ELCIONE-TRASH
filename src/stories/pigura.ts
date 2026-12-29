// ============================================================================
// SECTION: TIPE & DATA CLUSTER PIGURA OUR STORIES (23 FRAME)
// ============================================================================
// Pilihan material/gaya bingkai pigura
export type PiguraVariant = 'besi' | 'kayu' | 'putih'


// Konfigurasi satu bingkai pigura di dalam koordinat cluster
export interface PiguraSpec {
  id: string
  photoSlot: number
  variant: PiguraVariant
  x: number
  y: number
  w: number
  h: number
}


// Konfigurasi posisi pusat dan koleksi pigura untuk satu cluster cerita
export interface StoryClusterSpec {
  clusterId: number
  cx: number
  cy: number
  piguras: PiguraSpec[]
}



// ============================================================================
// SECTION: DAFTAR PIGURA CLUSTER 1 SAMPAI CLUSTER 7
// ============================================================================
// Cluster 1 (dipertahankan persis sesuai settingan akhir)
export const cluster1Piguras: PiguraSpec[] = [
  // Paling belakang: Potret (Besi Matte)
  { id: 'c1-back', photoSlot: 1, variant: 'besi', x: -215, y: -160, w: 192, h: 200 },
  // Tengah: Landscape (Kayu Natural)
  { id: 'c1-mid', photoSlot: 2, variant: 'kayu', x: -50, y: -116, w: 228, h: 168 },
  // Paling depan: Kotak (Putih Galeri)
  { id: 'c1-front', photoSlot: 3, variant: 'putih', x: -175, y: 10, w: 200, h: 192 }
]


// Cluster 2: 3 pigura sisi kanan atas cerita
export const cluster2Piguras: PiguraSpec[] = [
  { id: 'c2-back', photoSlot: 4, variant: 'besi', x: 45, y: -165, w: 185, h: 205 },
  { id: 'c2-mid', photoSlot: 5, variant: 'putih', x: -120, y: -115, w: 220, h: 162 },
  { id: 'c2-front', photoSlot: 6, variant: 'kayu', x: -15, y: 8, w: 196, h: 188 }
]


// Cluster 3: 3 pigura sisi kiri jalur
export const cluster3Piguras: PiguraSpec[] = [
  { id: 'c3-back', photoSlot: 7, variant: 'kayu', x: -215, y: -158, w: 188, h: 206 },
  { id: 'c3-mid', photoSlot: 8, variant: 'putih', x: -55, y: -112, w: 224, h: 164 },
  { id: 'c3-front', photoSlot: 9, variant: 'besi', x: -170, y: 12, w: 194, h: 190 }
]


// Cluster 4: 3 pigura sisi kanan tengah
export const cluster4Piguras: PiguraSpec[] = [
  { id: 'c4-back', photoSlot: 10, variant: 'kayu', x: 40, y: -162, w: 186, h: 204 },
  { id: 'c4-mid', photoSlot: 11, variant: 'besi', x: -118, y: -118, w: 226, h: 166 },
  { id: 'c4-front', photoSlot: 12, variant: 'putih', x: -10, y: 10, w: 198, h: 190 }
]


// Cluster 5: 3 pigura sisi kiri bawah
export const cluster5Piguras: PiguraSpec[] = [
  { id: 'c5-back', photoSlot: 13, variant: 'putih', x: -212, y: -160, w: 184, h: 202 },
  { id: 'c5-mid', photoSlot: 14, variant: 'besi', x: -52, y: -114, w: 222, h: 165 },
  { id: 'c5-front', photoSlot: 15, variant: 'kayu', x: -172, y: 14, w: 196, h: 188 }
]


// Cluster 6: 3 pigura sisi kanan bawah
export const cluster6Piguras: PiguraSpec[] = [
  { id: 'c6-back', photoSlot: 16, variant: 'putih', x: 42, y: -158, w: 188, h: 204 },
  { id: 'c6-mid', photoSlot: 17, variant: 'kayu', x: -115, y: -112, w: 220, h: 164 },
  { id: 'c6-front', photoSlot: 18, variant: 'besi', x: -12, y: 12, w: 195, h: 188 }
]


// Cluster 7 (penutup): 5 pigura independen di tengah bawah (slot foto 19..23)
export const cluster7Piguras: PiguraSpec[] = [
  { id: 'c7-left', photoSlot: 19, variant: 'putih', x: -452, y: -91, w: 279, h: 201 },
  { id: 'c7-top-left', photoSlot: 21, variant: 'besi', x: -200, y: -181, w: 348, h: 229 },
  { id: 'c7-top-right', photoSlot: 20, variant: 'kayu', x: 132, y: -160, w: 259, h: 163 },
  { id: 'c7-bottom-right', photoSlot: 23, variant: 'besi', x: 76, y: -15, w: 291, h: 239 },
  { id: 'c7-bottom-left', photoSlot: 22, variant: 'kayu', x: -213, y: 28, w: 315, h: 209 }
]


// Gabungan seluruh koordinat 7 cluster di atas SVG Our Stories
export const storyClusters: StoryClusterSpec[] = [
  { clusterId: 1, cx: 320, cy: 480, piguras: cluster1Piguras },
  { clusterId: 2, cx: 880, cy: 900, piguras: cluster2Piguras },
  { clusterId: 3, cx: 320, cy: 1320, piguras: cluster3Piguras },
  { clusterId: 4, cx: 880, cy: 2070, piguras: cluster4Piguras },
  { clusterId: 5, cx: 320, cy: 2490, piguras: cluster5Piguras },
  { clusterId: 6, cx: 880, cy: 2910, piguras: cluster6Piguras },
  { clusterId: 7, cx: 600, cy: 3585, piguras: cluster7Piguras }
]

// ============================================================================
// SECTION: PEMBENTUK GEOMETRI & MORPH BINGKAI 3D PIGURA
// ============================================================================
// Data satu item bagian bingkai/kanvas yang di-morph GSAP
export interface PiguraMorphItem {
  id: string
  phaseGroup: 'frame' | 'bg' | 'detail'
  targetD: string
  seedD: string
  fill: string
  stroke?: string
  strokeOpacity?: number
  strokeWidth?: number
}


// Hasil akhir struktur SVG siap pakai per pigura
export interface PiguraBuiltData {
  id: string
  rectD: string
  edgeStroke: string
  edgeOpacity: number
  baseStrokeTarget: string
  baseFillTarget: string
  items: PiguraMorphItem[]
}


// Palet warna 3 varian bingkai (besi matte, kayu hangat, putih galeri)
const PALETTES: Record<
  PiguraVariant,
  {
    bevel: [string, string, string, string]
    crown: [string, string, string, string]
    inner: [string, string, string, string]
    edgeStroke: string
    edgeOpacity: number
    baseStrokeTarget: string
    baseFillTarget: string
    miterStroke: string
    miterOpacity: number
  }
> = {
  besi: {
    bevel: ['#788290', '#616A76', '#1E2127', '#121418'],
    crown: ['#4B525C', '#3E444D', '#2D3138', '#252930'],
    inner: ['#121418', '#1E2127', '#545C68', '#646D7A'],
    edgeStroke: '#0F1115',
    edgeOpacity: 0.55,
    baseStrokeTarget: '#4B525C',
    baseFillTarget: '#F1F3F5',
    miterStroke: '#0B0C0F',
    miterOpacity: 0.58
  },
  kayu: {
    bevel: ['#E8C8A0', '#D9B182', '#9C6D3F', '#80552C'],
    crown: ['#DFB98C', '#D6AA79', '#BF8F5D', '#B07E4C'],
    inner: ['#724A24', '#8C5E33', '#D6AA79', '#E5C195'],
    edgeStroke: '#6E4722',
    edgeOpacity: 0.45,
    baseStrokeTarget: '#C99B69',
    baseFillTarget: '#F8EFE3',
    miterStroke: '#5C3A1A',
    miterOpacity: 0.42
  },
  putih: {
    bevel: ['#FFFFFF', '#FAF9F6', '#D2D2CB', '#BCBCB4'],
    crown: ['#FAF9F5', '#F2F2ED', '#E3E3DD', '#DCDBD4'],
    inner: ['#AEAEA6', '#C2C2BA', '#F2F2ED', '#FFFFFF'],
    edgeStroke: '#B9B9B1',
    edgeOpacity: 0.55,
    baseStrokeTarget: '#B9B9B1',
    baseFillTarget: '#FFFFFF',
    miterStroke: '#989890',
    miterOpacity: 0.35
  }
}

// Membulatkan angka path SVG hingga 2 desimal
const f2 = (n: number) => Number(n.toFixed(2))
type Pt = [number, number]


// Mengubah 4 titik koordinat segiempat menjadi path SVG tertutup
const quadToPath = (pts: Pt[]) =>
  `M ${f2(pts[0][0])},${f2(pts[0][1])} L ${f2(pts[1][0])},${f2(pts[1][1])} L ${f2(pts[2][0])},${f2(pts[2][1])} L ${f2(pts[3][0])},${f2(pts[3][1])} Z`


// Mengubah lingkaran (matahari placeholder) menjadi path bezier SVG
const circleToPath = (cx: number, cy: number, r: number) => {
  const k = 0.55228475 * r
  return (
    `M ${f2(cx)},${f2(cy - r)} ` +
    `C ${f2(cx + k)},${f2(cy - r)} ${f2(cx + r)},${f2(cy - k)} ${f2(cx + r)},${f2(cy)} ` +
    `C ${f2(cx + r)},${f2(cy + k)} ${f2(cx + k)},${f2(cy + r)} ${f2(cx)},${f2(cy + r)} ` +
    `C ${f2(cx - k)},${f2(cy + r)} ${f2(cx - r)},${f2(cy + k)} ${f2(cx - r)},${f2(cy)} ` +
    `C ${f2(cx - r)},${f2(cy - k)} ${f2(cx - k)},${f2(cy - r)} ${f2(cx)},${f2(cy - r)} Z`
  )
}


// Mengubah siluet bukit placeholder hijau tua menjadi kurva Bezier SVG
const hillToPath = (left: number, right: number, baseY: number, peakY: number, iw: number) =>
  `M ${f2(left)},${f2(baseY)} C ${f2(left + iw * 0.04)},${f2(peakY)} ${f2(right - iw * 0.04)},${f2(peakY)} ${f2(right)},${f2(baseY)} C ${f2(right)},${f2(baseY)} ${f2(left)},${f2(baseY)} ${f2(left)},${f2(baseY)} Z`


// Membangun data morph lengkap (latar hijau, matahari, bukit, bevel, miter) untuk 1 pigura
export const buildPiguraData = (p: PiguraSpec): PiguraBuiltData => {
  const { id, variant, x, y, w, h } = p
  const pal = PALETTES[variant]
  const pcx = x + w * 0.5
  const pcy = y + h * 0.5

  const b = 2.2
  const c = 6.0
  const d = 8.5
  const x1 = x + b
  const y1 = y + b
  const x2 = x + w - b
  const y2 = y + h - b
  const cx1 = x + c
  const cy1 = y + c
  const cx2 = x + w - c
  const cy2 = y + h - c
  const ix1 = x + d
  const iy1 = y + d
  const ix2 = x + w - d
  const iy2 = y + h - d
  const iw = Math.max(10, ix2 - ix1)
  const ih = Math.max(10, iy2 - iy1)

  const rectD = quadToPath([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h]
  ])

  const items: PiguraMorphItem[] = []

  // 1. Latar hijau #22c55e mekar simetris dari titik tengah kanvas
  items.push({
    id: `${id}-bg`,
    phaseGroup: 'bg',
    targetD: quadToPath([[ix1, iy1], [ix2, iy1], [ix2, iy2], [ix1, iy2]]),
    seedD: quadToPath([[pcx - 0.1, pcy - 0.1], [pcx + 0.1, pcy - 0.1], [pcx + 0.1, pcy + 0.1], [pcx - 0.1, pcy + 0.1]]),
    fill: '#22c55e'
  })

  // 2. Matahari & bukit placeholder hijau tua (#14532d) tumbuh presisi di dalam area hijau
  const sunCx = ix1 + iw * 0.5
  const sunCy = iy1 + ih * 0.36
  const sunR = Math.min(iw, ih) * 0.21
  items.push({
    id: `${id}-sun`,
    phaseGroup: 'detail',
    targetD: circleToPath(sunCx, sunCy, sunR),
    seedD: circleToPath(sunCx, sunCy, 0.15),
    fill: '#14532d'
  })

  const hillBaseY = iy2
  const hillPeakY = iy1 + ih * 0.66
  const hillLeft = ix1 + iw * 0.14
  const hillRight = ix1 + iw * 0.86
  items.push({
    id: `${id}-hill`,
    phaseGroup: 'detail',
    targetD: hillToPath(hillLeft, hillRight, hillBaseY, hillPeakY, iw),
    seedD: hillToPath(hillLeft, hillRight, hillBaseY, hillBaseY - 0.1, iw),
    fill: '#14532d'
  })

  // 3. 3 zona bingkai mengekstrusi masuk mulus tepat dari garis tepi luar [x, y, w, h] (tebal awal 0px, tanpa shadow)
  const edgeTop: Pt[] = [[x, y], [x + w, y], [x + w, y], [x, y]]
  const edgeLeft: Pt[] = [[x, y], [x, y], [x, y + h], [x, y + h]]
  const edgeRight: Pt[] = [[x + w, y], [x + w, y], [x + w, y + h], [x + w, y + h]]
  const edgeBottom: Pt[] = [[x, y + h], [x + w, y + h], [x + w, y + h], [x, y + h]]
  const edgeCollapsed = [edgeTop, edgeLeft, edgeRight, edgeBottom]

  const bevelQuads: Pt[][] = [
    [[x, y], [x + w, y], [x2, y1], [x1, y1]],
    [[x, y], [x1, y1], [x1, y2], [x, y + h]],
    [[x2, y1], [x + w, y], [x + w, y + h], [x2, y2]],
    [[x1, y2], [x2, y2], [x + w, y + h], [x, y + h]]
  ]
  const crownQuads: Pt[][] = [
    [[x1, y1], [x2, y1], [cx2, cy1], [cx1, cy1]],
    [[x1, y1], [cx1, cy1], [cx1, cy2], [x1, y2]],
    [[cx2, cy1], [x2, y1], [x2, y2], [cx2, cy2]],
    [[cx1, cy2], [cx2, cy2], [x2, y2], [x1, y2]]
  ]
  const innerQuads: Pt[][] = [
    [[cx1, cy1], [cx2, cy1], [ix2, iy1], [ix1, iy1]],
    [[cx1, cy1], [ix1, iy1], [ix1, iy2], [cx1, cy2]],
    [[ix2, iy1], [cx2, cy1], [cx2, cy2], [ix2, iy2]],
    [[ix1, iy2], [ix2, iy2], [cx2, cy2], [cx1, cy2]]
  ]

  bevelQuads.forEach((pts, idx) =>
    items.push({ id: `${id}-bv-${idx}`, phaseGroup: 'frame', targetD: quadToPath(pts), seedD: quadToPath(edgeCollapsed[idx]), fill: pal.bevel[idx] })
  )
  crownQuads.forEach((pts, idx) =>
    items.push({ id: `${id}-cr-${idx}`, phaseGroup: 'frame', targetD: quadToPath(pts), seedD: quadToPath(edgeCollapsed[idx]), fill: pal.crown[idx] })
  )
  innerQuads.forEach((pts, idx) =>
    items.push({ id: `${id}-in-${idx}`, phaseGroup: 'frame', targetD: quadToPath(pts), seedD: quadToPath(edgeCollapsed[idx]), fill: pal.inner[idx] })
  )

  const miterLines: Array<[Pt, Pt]> = [
    [[x, y], [ix1, iy1]],
    [[x + w, y], [ix2, iy1]],
    [[x, y + h], [ix1, iy2]],
    [[x + w, y + h], [ix2, iy2]]
  ]
  miterLines.forEach(([a, bPt], idx) => {
    items.push({
      id: `${id}-mt-${idx}`,
      phaseGroup: 'frame',
      targetD: `M ${f2(a[0])},${f2(a[1])} L ${f2(bPt[0])},${f2(bPt[1])}`,
      seedD: `M ${f2(a[0])},${f2(a[1])} L ${f2(a[0])},${f2(a[1])}`,
      fill: 'none',
      stroke: pal.miterStroke,
      strokeOpacity: pal.miterOpacity,
      strokeWidth: 0.85
    })
  })

  return {
    id,
    rectD,
    edgeStroke: pal.edgeStroke,
    edgeOpacity: pal.edgeOpacity,
    baseStrokeTarget: pal.baseStrokeTarget,
    baseFillTarget: pal.baseFillTarget,
    items
  }
}
