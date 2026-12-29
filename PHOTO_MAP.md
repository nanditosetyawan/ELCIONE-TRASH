# Peta Foto & Media ELCIONE (`PHOTO_MAP.md`)

Panduan lengkap seluruh slot foto, video, dan aset visual di proyek **ELCIONE** dari halaman paling atas (`#hero`) hingga bawah (`footer.end`).

Setiap slot foto aktif sekarang memiliki **1 file tersendiri** di dalam folder `public/photos/<section>/` agar tinggal timpa (*replace*) dengan nama file yang sama saat ingin mengganti foto tanpa mengganggu bagian lain. Seluruh isi `public/photos/` juga sudah otomatis terlindungi oleh `public/robots.txt` (`Disallow: /photos/`) dan proteksi anti-drag / klik-kanan / `noimageindex`.

---

## Ringkasan Total Slot Media

| No | Section | ID HTML | Folder Aset | Jumlah | Status |
| :---: | :--- | :--- | :--- | :---: | :--- |
| 1 | Hero (`ELCIONE`) | `#hero` | `public/photos/01-hero/` | **4 foto** | Aktif (1 foto = 1 file) |
| 2 | Intro (`Hey everyone.`) | `#intro` | `public/photos/02-intro/` | **4 foto** | Aktif (1 foto = 1 file) |
| 3 | Pictures (`SEE ALL`) | `#bab2` | `public/photos/03-see-all/` | **7 foto** | Aktif (1 foto = 1 file) |
| 4 | Pictures Gallery Cards | `#bab3` | `public/photos/04-gallery-cards/` | **6 foto** | Aktif (1 foto = 1 file) |
| 5 | Our Stories (Pigura Pesawat) | `#stories` | `public/photos/05-our-stories/` | **23 slot** | Placeholder SVG (`src/stories/pigura.ts`), folder siap pakai |
| 6 | See Video (Stacked Cards) | `#bab4` | `src/videos/` | **4 video** | Aktif (MP4 landscape 16:9) |
| 7 | Our Member | `#bab5` | — | **0 foto** | Teks 13 nama & garis hijau SVG |
| 8 | Thank You | `#thankyou` | — | **0 foto** | Teks `THANK YOU.` & kanvas kembang api |
| 9 | Footer (`ELCIONE`) | `footer.end` | — | **0 foto** | Teks & navigasi |

- **Total foto aktif saat ini**: **21 file unik** (`4 + 4 + 7 + 6`)
- **Total slot foto pigura mendatang**: **23 slot** (`#stories`)
- **Total video aktif**: **4 video** (`#bab4`)

---

## Cara Mengganti Foto (Cepat & Aman)

1. Cari section & posisi foto pada tabel di bawah.
2. Siapkan foto baru dengan orientasi yang sesuai (landscape/portrait sesuai kolom **Rasio**) lalu simpan dengan **nama file yang sama persis** di folder tujuannya (timpa file lama).
3. Tidak perlu mengubah kode apa pun di `src/App.vue` selama nama file & ekstensi `.jpg` tetap sama.

---

## Section 1 — Hero (`#hero` / Latar Belakang `ELCIONE`)

- **Folder**: `public/photos/01-hero/`
- **Referensi kode**: `src/App.vue` (elemen `<section class="hero" id="hero">`)

| Slot | Nama File | Posisi di Layar | Rasio Disarankan | Asal Duplikat Lama |
| :---: | :--- | :--- | :---: | :--- |
| 1 | `public/photos/01-hero/hero-01.jpg` | Grid kiri atas | Landscape (`~16:9`) | `foto-1.jpg` |
| 2 | `public/photos/01-hero/hero-02.jpg` | Grid kanan atas | Landscape (`~16:9`) | `foto-4.jpg` |
| 3 | `public/photos/01-hero/hero-03.jpg` | Grid kiri bawah | Landscape (`~16:9`) | `foto-3.jpg` |
| 4 | `public/photos/01-hero/hero-04.jpg` | Grid kanan bawah | Landscape (`~16:9`) | `foto-5.jpg` |

---

## Section 2 — Intro (`#intro` / `"Hey everyone."`)

- **Folder**: `public/photos/02-intro/`
- **Referensi kode**: `src/App.vue` (array `introStackPhotos`)

| Slot | ID Elemen | Nama File | Posisi di Tumpukan Kanan | Rasio CSS | Kemiringan | Asal Duplikat Lama |
| :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | `#ip1` | `public/photos/02-intro/intro-01.jpg` | Kiri atas (belakang) | `4:3` | `-3°` | `foto-1.jpg` |
| 2 | `#ip2` | `public/photos/02-intro/intro-02.jpg` | Kanan atas (belakang) | `16:10` | `+2.5°` | `foto-3.jpg` |
| 3 | `#ip3` | `public/photos/02-intro/intro-03.jpg` | Tengah utama (paling depan) | `16:10` | `-1°` | `foto-4.jpg` |
| 4 | `#ip4` | `public/photos/02-intro/intro-04.jpg` | Kanan bawah | `4:3` | `+3.5°` | `foto-5.jpg` |

---

## Section 3 — Pictures / `SEE ALL` (`#bab2`)

- **Folder**: `public/photos/03-see-all/`
- **Referensi kode**: `src/App.vue` (elemen `<section class="bab2" id="bab2">`)

| Slot | ID Elemen | Nama File | Posisi di Kolase | Rasio CSS | Asal Duplikat Lama |
| :---: | :---: | :--- | :--- | :---: | :--- |
| 1 | `#p1` | `public/photos/03-see-all/see-all-01.jpg` | Atas tengah-kiri (`left: 40%, top: 18%`) | `4:3` | `foto-5.jpg` |
| 2 | `#p2` | `public/photos/03-see-all/see-all-02.jpg` | Kiri atas besar (`left: 15%, top: 21%`) | `16:10` | `foto-3.jpg` |
| 3 | `#p3` | `public/photos/03-see-all/see-all-03.jpg` | Kanan atas besar (`left: 54%, top: 20%`) | `16:10` | `foto-3.jpg` |
| 4 | `#p4` | `public/photos/03-see-all/see-all-04.jpg` | Kanan bawah besar (`left: 46%, top: 60%`) | `16:9` | `foto-2.jpg` |
| 5 | `#p5` | `public/photos/03-see-all/see-all-05.jpg` | Kanan tengah (`left: 71%, top: 38%`) | `4:3` | `foto-1.jpg` |
| 6 | `#p6` | `public/photos/03-see-all/see-all-06.jpg` | Kiri bawah besar (`left: 13%, top: 54%`) | `16:10` | `foto-1.jpg` |
| 7 | `#p8` | `public/photos/03-see-all/see-all-07.jpg` | Tengah paling depan (`left: 34%, top: 34%`) | `16:10` | `foto-3.jpg` |

---

## Section 4 — Pictures Dark Gallery Cards (`#bab3` / 6 Kartu 3D Flip)

- **Folder**: `public/photos/04-gallery-cards/`
- **Referensi kode**: `src/App.vue` (array `bab3CardsData`)

| Slot | ID Kartu | Nama File | Rasio CSS | Catatan Sisi Belakang Kartu | Asal Duplikat Lama |
| :---: | :---: | :--- | :---: | :--- | :--- |
| 1 | `#c1` | `public/photos/04-gallery-cards/card-01.jpg` | `16:10` | *"Lorong kelas jam istirahat, tawa yang selalu bikin lupa waktu."* | `foto-1.jpg` |
| 2 | `#c2` | `public/photos/04-gallery-cards/card-02.jpg` | `3:4` (Portrait) | *"Gerbang sekolah sore itu, langkah pelan sebelum pulang sendiri."* | `foto-5.jpg` |
| 3 | `#c3` | `public/photos/04-gallery-cards/card-03.jpg` | `4:3` | *"Meja kayu penuh coretan, tempat obrolan receh tak ada habisnya."* | `foto-4.jpg` |
| 4 | `#c4` | `public/photos/04-gallery-cards/card-04.jpg` | `16:9` | *"Tangga belakang yang hangat, duduk lama sambil menunggu hujan."* | `foto-2.jpg` |
| 5 | `#c5` | `public/photos/04-gallery-cards/card-05.jpg` | `4:3` | *"Tengah lapangan siang terik, tetap kumpul demi satu cerita lucu."* | `foto-3.jpg` |
| 6 | `#c6` | `public/photos/04-gallery-cards/card-06.jpg` | `16:10` | *"Sore terakhir di halaman, semua masih tertawa seperti biasa."* | `foto-3.jpg` |

---

## Section 5 — Our Stories (`#stories` / 23 Slot Pigura SVG Placeholder)

- **Folder siap pakai**: `public/photos/05-our-stories/`
- **Referensi kode**: `src/stories/pigura.ts` (`storyClusters`)
- **Status saat ini**: masih menggunakan placeholder gambar bukit hijau SVG. Saat nanti ingin diganti menjadi foto asli, simpan 23 file berurutan `story-01.jpg` sampai `story-23.jpg` di folder `public/photos/05-our-stories/` sesuai slot berikut:

| Slot (`photoSlot`) | ID Pigura | Rencana Nama File | Klaster | Bingkai | Ukuran SVG (`w × h`) | Orientasi |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| 1 | `c1-back` | `public/photos/05-our-stories/story-01.jpg` | Klaster 1 (Kiri) | Besi | `192 × 200` | Hampir kotak / Portrait |
| 2 | `c1-mid` | `public/photos/05-our-stories/story-02.jpg` | Klaster 1 (Kiri) | Kayu | `228 × 168` | Landscape |
| 3 | `c1-front` | `public/photos/05-our-stories/story-03.jpg` | Klaster 1 (Kiri) | Putih | `200 × 192` | Hampir kotak |
| 4 | `c2-back` | `public/photos/05-our-stories/story-04.jpg` | Klaster 2 (Kanan) | Besi | `185 × 205` | Portrait |
| 5 | `c2-mid` | `public/photos/05-our-stories/story-05.jpg` | Klaster 2 (Kanan) | Putih | `220 × 162` | Landscape |
| 6 | `c2-front` | `public/photos/05-our-stories/story-06.jpg` | Klaster 2 (Kanan) | Kayu | `196 × 188` | Hampir kotak |
| 7 | `c3-back` | `public/photos/05-our-stories/story-07.jpg` | Klaster 3 (Kiri) | Kayu | `188 × 206` | Portrait |
| 8 | `c3-mid` | `public/photos/05-our-stories/story-08.jpg` | Klaster 3 (Kiri) | Putih | `224 × 164` | Landscape |
| 9 | `c3-front` | `public/photos/05-our-stories/story-09.jpg` | Klaster 3 (Kiri) | Besi | `194 × 190` | Hampir kotak |
| 10 | `c4-back` | `public/photos/05-our-stories/story-10.jpg` | Klaster 4 (Kanan) | Kayu | `186 × 204` | Portrait |
| 11 | `c4-mid` | `public/photos/05-our-stories/story-11.jpg` | Klaster 4 (Kanan) | Besi | `226 × 166` | Landscape |
| 12 | `c4-front` | `public/photos/05-our-stories/story-12.jpg` | Klaster 4 (Kanan) | Putih | `198 × 190` | Hampir kotak |
| 13 | `c5-back` | `public/photos/05-our-stories/story-13.jpg` | Klaster 5 (Kiri) | Putih | `184 × 202` | Portrait |
| 14 | `c5-mid` | `public/photos/05-our-stories/story-14.jpg` | Klaster 5 (Kiri) | Besi | `222 × 165` | Landscape |
| 15 | `c5-front` | `public/photos/05-our-stories/story-15.jpg` | Klaster 5 (Kiri) | Kayu | `196 × 188` | Hampir kotak |
| 16 | `c6-back` | `public/photos/05-our-stories/story-16.jpg` | Klaster 6 (Kanan) | Putih | `188 × 204` | Portrait |
| 17 | `c6-mid` | `public/photos/05-our-stories/story-17.jpg` | Klaster 6 (Kanan) | Kayu | `220 × 164` | Landscape |
| 18 | `c6-front` | `public/photos/05-our-stories/story-18.jpg` | Klaster 6 (Kanan) | Besi | `195 × 188` | Hampir kotak |
| 19 | `c7-left` | `public/photos/05-our-stories/story-19.jpg` | Klaster 7 (Penutup) | Putih | `279 × 201` | Landscape |
| 20 | `c7-top-right` | `public/photos/05-our-stories/story-20.jpg` | Klaster 7 (Penutup) | Kayu | `259 × 163` | Landscape |
| 21 | `c7-top-left` | `public/photos/05-our-stories/story-21.jpg` | Klaster 7 (Penutup) | Besi | `348 × 229` | Landscape |
| 22 | `c7-bottom-left` | `public/photos/05-our-stories/story-22.jpg` | Klaster 7 (Penutup) | Kayu | `315 × 209` | Landscape |
| 23 | `c7-bottom-right` | `public/photos/05-our-stories/story-23.jpg` | Klaster 7 (Penutup) | Besi | `291 × 239` | Landscape |

---

## Section 6 — See Video (`#bab4` / 4 Kartu Video Bertumpuk 16:9)

- **Folder**: `src/videos/`
- **Referensi kode**: `src/videos/list.ts`

| Slot | Nama File | Rasio |
| :---: | :--- | :---: |
| 1 | `src/videos/01-merpati.mp4` | Landscape `16:9` |
| 2 | `src/videos/02-bebek.mp4` | Landscape `16:9` |
| 3 | `src/videos/03-angsa.mp4` | Landscape `16:9` |
| 4 | `src/videos/04-burung-langit.mp4` | Landscape `16:9` |

---

## Aset Dekoratif & Audio Lainnya (Bukan Foto Galeri)

| Jenis | Lokasi File | Fungsi |
| :--- | :--- | :--- |
| Favicon | `public/favicon.png` | Ikon tab browser |
| Kincir Merah | `public/kincir-merah.svg` | Dekorasi kanan `#stories` |
| Kincir Biru | `public/kincir-biru.svg` | Dekorasi kiri `#stories` |
| Motif Belakang Kartu | `public/photo-paper-backprint.svg` | Tekstur sisi belakang kartu `#bab3` |
| Musik Navbar (3 lagu) | `src/music/*.mp3` | Playlist di `#island` (`src/music/tracks.ts`) |
| Ambience Pictures | `src/ambience/sodara-sodara.mp3` | Tombol suara di `#bab2` (`src/ambience/sounds.ts`) |
