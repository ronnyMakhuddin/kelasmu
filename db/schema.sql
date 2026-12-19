-- LMS SMK Mamba'ul Ulum — skema "lms" (terpisah dari aplikasi lain di database yang sama)
CREATE SCHEMA IF NOT EXISTS lms;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS lms.users (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  nama text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin','guru','siswa')),
  aktif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lms.jurusan (
  id serial PRIMARY KEY,
  erapor_id bigint UNIQUE,
  kode text NOT NULL,
  nama text NOT NULL
);

CREATE TABLE IF NOT EXISTS lms.guru (
  id serial PRIMARY KEY,
  user_id int NOT NULL UNIQUE REFERENCES lms.users(id) ON DELETE CASCADE,
  erapor_id bigint UNIQUE,
  nip text,
  jk text CHECK (jk IN ('L','P')),
  no_hp text
);

CREATE TABLE IF NOT EXISTS lms.kelas (
  id serial PRIMARY KEY,
  erapor_id bigint UNIQUE,
  nama text NOT NULL,
  tingkat int NOT NULL CHECK (tingkat IN (10,11,12)),
  jurusan_id int REFERENCES lms.jurusan(id) ON DELETE SET NULL,
  wali_guru_id int REFERENCES lms.guru(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS lms.siswa (
  id serial PRIMARY KEY,
  user_id int NOT NULL UNIQUE REFERENCES lms.users(id) ON DELETE CASCADE,
  erapor_id bigint UNIQUE,
  nis text,
  nisn text,
  jk text CHECK (jk IN ('L','P')),
  kelas_id int REFERENCES lms.kelas(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS lms.mapel (
  id serial PRIMARY KEY,
  erapor_id bigint UNIQUE,
  kode text NOT NULL,
  nama text NOT NULL,
  kelompok text NOT NULL DEFAULT 'Umum'
);

-- Satu "kelas online": guru X mengajar mapel Y di kelas Z
CREATE TABLE IF NOT EXISTS lms.pengajaran (
  id serial PRIMARY KEY,
  erapor_id bigint UNIQUE,
  guru_id int NOT NULL REFERENCES lms.guru(id) ON DELETE CASCADE,
  mapel_id int NOT NULL REFERENCES lms.mapel(id) ON DELETE CASCADE,
  kelas_id int NOT NULL REFERENCES lms.kelas(id) ON DELETE CASCADE,
  tahun_ajaran text NOT NULL DEFAULT '2026/2027',
  UNIQUE (guru_id, mapel_id, kelas_id, tahun_ajaran)
);

CREATE TABLE IF NOT EXISTS lms.materi (
  id serial PRIMARY KEY,
  pengajaran_id int NOT NULL REFERENCES lms.pengajaran(id) ON DELETE CASCADE,
  judul text NOT NULL,
  konten text NOT NULL DEFAULT '',
  link text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lms.materi_selesai (
  materi_id int NOT NULL REFERENCES lms.materi(id) ON DELETE CASCADE,
  siswa_id int NOT NULL REFERENCES lms.siswa(id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (materi_id, siswa_id)
);

CREATE TABLE IF NOT EXISTS lms.tugas (
  id serial PRIMARY KEY,
  pengajaran_id int NOT NULL REFERENCES lms.pengajaran(id) ON DELETE CASCADE,
  judul text NOT NULL,
  instruksi text NOT NULL DEFAULT '',
  deadline timestamptz,
  nilai_maks int NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lms.pengumpulan (
  id serial PRIMARY KEY,
  tugas_id int NOT NULL REFERENCES lms.tugas(id) ON DELETE CASCADE,
  siswa_id int NOT NULL REFERENCES lms.siswa(id) ON DELETE CASCADE,
  jawaban text NOT NULL DEFAULT '',
  link text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  nilai numeric(5,2),
  catatan text,
  dinilai_at timestamptz,
  UNIQUE (tugas_id, siswa_id)
);

CREATE TABLE IF NOT EXISTS lms.diskusi (
  id serial PRIMARY KEY,
  pengajaran_id int NOT NULL REFERENCES lms.pengajaran(id) ON DELETE CASCADE,
  user_id int NOT NULL REFERENCES lms.users(id) ON DELETE CASCADE,
  isi text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lms.pengumuman (
  id serial PRIMARY KEY,
  judul text NOT NULL,
  isi text NOT NULL,
  target text NOT NULL DEFAULT 'semua' CHECK (target IN ('semua','guru','siswa')),
  created_by int REFERENCES lms.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS siswa_kelas_idx ON lms.siswa(kelas_id);
CREATE INDEX IF NOT EXISTS pengajaran_guru_idx ON lms.pengajaran(guru_id);
CREATE INDEX IF NOT EXISTS pengajaran_kelas_idx ON lms.pengajaran(kelas_id);
CREATE INDEX IF NOT EXISTS materi_p_idx ON lms.materi(pengajaran_id);
CREATE INDEX IF NOT EXISTS tugas_p_idx ON lms.tugas(pengajaran_id);
CREATE INDEX IF NOT EXISTS diskusi_p_idx ON lms.diskusi(pengajaran_id);
