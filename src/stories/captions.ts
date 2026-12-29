// ============================================================================
// SECTION: TIPE & DATA TEKS CERITA OUR STORIES (7 CLUSTER)
// ============================================================================
// Struktur posisi dan isi teks pendek dua baris untuk setiap cluster pigura
export interface StoryCaptionSpec {
  clusterId: number
  side: 'left' | 'right'
  lines: readonly [string, string]
  leftPct: number
  topPct: number
  widthPct: number
  align: 'left' | 'right'
}



// Daftar 7 subjudul puitis yang tampil setelah pigura tiap cluster selesai terbentuk
export const storyCaptions: StoryCaptionSpec[] = [
  // Cluster 1: Teks di sisi kanan
  {
    clusterId: 1,
    side: 'right',
    lines: ['Same desks,', 'louder mornings'],
    leftPct: 55.0,
    topPct: 13.03,
    widthPct: 36.0,
    align: 'left'
  },


  // Cluster 2: Teks di sisi kiri
  {
    clusterId: 2,
    side: 'left',
    lines: ['Notes passed', 'under the bell'],
    leftPct: 5.0,
    topPct: 23.81,
    widthPct: 36.0,
    align: 'right'
  },


  // Cluster 3: Teks di sisi kanan
  {
    clusterId: 3,
    side: 'right',
    lines: ['Rainy waits', 'by the gate'],
    leftPct: 49.5,
    topPct: 34.9,
    widthPct: 36.0,
    align: 'left'
  },


  // Cluster 4: Teks di sisi kiri
  {
    clusterId: 4,
    side: 'left',
    lines: ['Staying late', 'in empty halls'],
    leftPct: 5.0,
    topPct: 54.33,
    widthPct: 36.0,
    align: 'right'
  },


  // Cluster 5: Teks di sisi kanan
  {
    clusterId: 5,
    side: 'right',
    lines: ['Every shortcut', 'home together'],
    leftPct: 55.0,
    topPct: 65.31,
    widthPct: 36.0,
    align: 'left'
  },


  // Cluster 6: Teks di sisi kiri
  {
    clusterId: 6,
    side: 'left',
    lines: ['Amber skies,', 'slow goodbyes'],
    leftPct: 5.0,
    topPct: 75.2,
    widthPct: 36.0,
    align: 'right'
  },


  // Cluster 7: Teks penutup di sisi kiri bawah
  {
    clusterId: 7,
    side: 'left',
    lines: ['Still us,', 'all along'],
    leftPct: 4.0,
    topPct: 97.97,
    widthPct: 23.0,
    align: 'right'
  }
]
