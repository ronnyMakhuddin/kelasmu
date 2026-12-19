# KelasMU — LMS SMK Mamba’ul Ulum Mojokerto

Learning Management System untuk guru dan siswa SMK Mamba’ul Ulum: materi (teks, video YouTube, tautan Drive), tugas + pengumpulan + penilaian, diskusi per kelas, rekap nilai, dan pengumuman.

- **Next.js 15** (App Router, Server Actions) + **Tailwind CSS 4**
- **Neon Postgres** — semua tabel ada di skema `lms` (tidak mengganggu aplikasi lain di database yang sama)
- Data **guru, siswa, kelas, mapel, dan pembagian mengajar** diambil dari **e-Rapor (Supabase)** lewat fungsi `lms.sync_erapor()`
- Efek interaksi **Sakuga VFX** (MIT, [finktheartist/sakuga-vfx](https://github.com/finktheartist/sakuga-vfx)) pada tombol kirim dan sakelar “selesai”
- Spesifikasi desain: [DESIGN.md](DESIGN.md)

## Peran & login

| Peran | Username | Password awal |
|---|---|---|
| Admin | `admin` | `admin123` → **segera ganti** di menu Akun |
| Guru | sama dengan e-Rapor | sama dengan e-Rapor |
| Siswa | NISN | NIS |

## Fitur

- **Admin**: dasbor, data guru/siswa/kelas/jurusan/mapel, kelas online (guru × mapel × kelas), pengumuman, reset password, sinkron dari e-Rapor.
- **Guru**: kelas online miliknya, terbitkan materi & tugas, nilai pengumpulan + catatan, rekap nilai per kelas, lihat siapa yang sudah membaca materi, moderasi diskusi.
- **Siswa**: daftar mapel, baca materi & tandai selesai, kumpulkan tugas (teks/tautan), lihat nilai, diskusi.

## Deploy ke Vercel

1. Import repo ini di Vercel (framework terdeteksi otomatis: Next.js).
2. **Storage → Connect Database →** pilih database Neon yang sudah ada. Vercel mengisi `DATABASE_URL` otomatis.
3. **Settings → Environment Variables**, tambahkan:
   - `AUTH_SECRET` — string acak panjang (`openssl rand -base64 32`).
   - (opsional) `ERAPOR_DATABASE_URL` — connection string Postgres proyek Supabase e-Rapor (atau hubungkan database Supabase lewat Storage dengan prefix `ERAPOR`, yang menghasilkan `ERAPOR_POSTGRES_URL`).
4. Deploy.

Skema database sudah dibuat di Neon. Untuk database baru, jalankan:

```bash
DATABASE_URL=... npm run db:setup   # menjalankan db/schema.sql dan db/seed.sql
```

## Pengembangan lokal

```bash
cp .env.example .env.local   # isi DATABASE_URL dan AUTH_SECRET
npm install
npm run dev
```
