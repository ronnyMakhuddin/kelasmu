# Spesifikasi UI — LMS SMK Mamba’ul Ulum Mojokerto

Referensi visual: logo sekolah (perisai segi lima abu-abu, roda gigi putih dengan bintang oranye, globe hijau-merah, tangan oranye, pita "MOJOKERTO" bergaris hitam).

## 1. Karakter & Gaya Desain (UI Style)
**Clean Corporate + Manga Ink.** Kartu putih seperti kertas dengan garis tepi tinta gelap tebal dan bayangan datar tanpa blur (meniru garis luar logo yang tegas). Kesan: rapi, ramah, sedikit playful untuk siswa SMK, tetap formal untuk guru. Efek anime (Sakuga) hanya muncul saat aksi penting dipakai.

## 2. Palet Warna & Token (HEX & Tailwind)
| Peran | HEX | Token |
|---|---|---|
| Latar utama | `#F4F4F2` | `bg-paper` |
| Kartu / surface | `#FFFFFF` | `bg-white` |
| Abu perisai (soft) | `#BCBEC0` | `bg-shield`, bayangan |
| Tinta (heading, garis) | `#231F20` | `text-ink`, `border-ink` |
| Body | `#3D3A3B` | `text-ink/85` |
| Muted | `#7A7778` | `text-muted` |
| Aksen utama (oranye bintang) | `#F7941D` | `bg-brand` |
| Sekunder (hijau globe) | `#00A651` | `bg-leaf` |
| Bahaya (merah globe) | `#ED1C24` | `bg-danger` |
| Peringatan | `#F7941D` 15% | `bg-brand/15` |

## 3. Tipografi & Hierarki
Font **Plus Jakarta Sans**. H1 28px/800 tracking-tight; H2 20px/700; body 15px/500 leading-relaxed; label 12px/700 UPPERCASE tracking-wider (meniru huruf kapital tebal pada logo).

## 4. Struktur Layout & Navigasi
- Desktop: sidebar kiri 264px (logo + menu per peran), konten max-w-6xl, padding 24–32px.
- Mobile: top bar dengan logo + tombol menu (drawer), konten satu kolom, padding 16px.
- Grid kartu: 1 kolom (mobile) → 2–3 kolom (md/lg), gap 16–20px.

## 5. Bedah Komponen Detail
- **Kartu**: `rounded-2xl border-[2.5px] border-ink bg-white shadow-[5px_6px_0_#BCBEC0]`.
- **Kartu kelas online**: strip warna atas (oranye/hijau/ink bergantian), nama mapel, kelas, guru.
- **Tombol**: `rounded-xl border-[2.5px] border-ink` + bayangan datar 3px; primer oranye, sekunder putih, hijau untuk aksi "nilai/selesai".
- **Input**: `rounded-xl border-2 border-ink/25 focus:border-ink` putih.
- **Badge**: pill kecil, uppercase 11px.
- **Tab**: segmented pill di halaman kelas online (Materi · Tugas · Diskusi · Nilai).
- **Tabel**: header uppercase abu, baris berzebra tipis, scroll horizontal di mobile.

## 6. Detail Visual & Interaksi
- Radius `rounded-xl`/`rounded-2xl`, bayangan datar (tanpa blur), garis 2.5px.
- Ikon: **Lucide**.
- Hover kartu: naik 2px dan bayangan bertambah; tombol ditekan: bayangan hilang (efek “cap”).
- **Sakuga VFX** (core MIT dari finktheartist/sakuga-vfx), palet diganti ke tinta + oranye:
  - `<sk-submit>`: tombol kirim. Ketukan: tekan (squash) → **hit** (burst di belakang tombol + kata ドン/ポン/カチッ) → follow-through (asap kecil) → settle (pegas).
  - `<sk-check>`: sakelar "Tandai selesai" materi: カチッ + kilau (kira) saat dinyalakan, puff kecil saat dimatikan.
  - Tidak ada animasi saat diam; `prefers-reduced-motion` mematikan semua efek, status tetap berubah.

## 7. Design System Blueprint (Untuk Webapp Builder)
```
Font Plus Jakarta Sans. bg #F4F4F2, kartu putih rounded-2xl border 2.5px #231F20 shadow 5px 6px 0 #BCBEC0.
Aksen #F7941D (primer), #00A651 (sukses/sekunder), #ED1C24 (bahaya), muted #7A7778.
Sidebar kiri (desktop) / drawer (mobile) dengan logo. Ikon Lucide.
Tombol rounded-xl border ink + bayangan datar 3px, ditekan = translate 2px tanpa bayangan.
Aksi penting memakai komponen Sakuga (<sk-submit>, <sk-check>), selebihnya statis.
```
