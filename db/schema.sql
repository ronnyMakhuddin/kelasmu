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

-- Sinkronisasi data master dari e-Rapor (Supabase). Payload JSON:
-- { tahun_ajaran, jurusan[], guru[], kelas[], mapel[], siswa[], mengajar[] }
-- Siswa baru: username = NISN, password awal = NIS. Guru baru: username & password sama dengan e-Rapor.
-- Data yang sudah ada diperbarui; password yang sudah diubah di LMS tidak ditimpa.
CREATE OR REPLACE FUNCTION lms.sync_erapor(p jsonb) RETURNS jsonb LANGUAGE plpgsql
SET search_path = lms, public, extensions AS $$
DECLARE
  r jsonb; uid int; ta text := coalesce(p->>'tahun_ajaran', '2026/2027');
  n_g int := 0; n_s int := 0; n_p int := 0;
BEGIN
  INSERT INTO lms.jurusan (erapor_id, kode, nama)
  SELECT (x->>'id')::bigint, x->>'kode', x->>'nama' FROM jsonb_array_elements(coalesce(p->'jurusan','[]')) x
  ON CONFLICT (erapor_id) DO UPDATE SET kode = excluded.kode, nama = excluded.nama;

  FOR r IN SELECT * FROM jsonb_array_elements(coalesce(p->'guru','[]')) LOOP
    SELECT user_id INTO uid FROM lms.guru WHERE erapor_id = (r->>'id')::bigint;
    IF uid IS NULL THEN
      INSERT INTO lms.users (username, password_hash, nama, role, aktif)
      VALUES (lower(r->>'username'), r->>'password_hash', r->>'nama', 'guru', coalesce((r->>'aktif')::boolean, true))
      ON CONFLICT (username) DO UPDATE SET nama = excluded.nama WHERE lms.users.role = 'guru'
      RETURNING id INTO uid;
      IF uid IS NULL THEN CONTINUE; END IF;
      INSERT INTO lms.guru (user_id, erapor_id, nip, jk, no_hp)
      VALUES (uid, (r->>'id')::bigint, r->>'nip', nullif(r->>'jk',''), r->>'telepon')
      ON CONFLICT (user_id) DO UPDATE SET erapor_id = excluded.erapor_id, nip = excluded.nip, jk = excluded.jk, no_hp = excluded.no_hp;
    ELSE
      UPDATE lms.users SET nama = r->>'nama', aktif = coalesce((r->>'aktif')::boolean, true) WHERE id = uid;
      UPDATE lms.guru SET nip = r->>'nip', jk = nullif(r->>'jk',''), no_hp = r->>'telepon' WHERE user_id = uid;
    END IF;
    n_g := n_g + 1;
  END LOOP;

  INSERT INTO lms.kelas (erapor_id, nama, tingkat, jurusan_id, wali_guru_id)
  SELECT (x->>'id')::bigint, x->>'nama',
         CASE upper(x->>'tingkat') WHEN 'X' THEN 10 WHEN 'XI' THEN 11 WHEN 'XII' THEN 12 ELSE coalesce(nullif(regexp_replace(x->>'tingkat','\D','','g'),'')::int, 10) END,
         (SELECT id FROM lms.jurusan WHERE erapor_id = (x->>'jurusan_id')::bigint),
         (SELECT id FROM lms.guru WHERE erapor_id = (x->>'wali_guru_id')::bigint)
  FROM jsonb_array_elements(coalesce(p->'kelas','[]')) x
  ON CONFLICT (erapor_id) DO UPDATE SET nama = excluded.nama, tingkat = excluded.tingkat, jurusan_id = excluded.jurusan_id, wali_guru_id = excluded.wali_guru_id;

  INSERT INTO lms.mapel (erapor_id, kode, nama, kelompok)
  SELECT (x->>'id')::bigint, coalesce(x->>'kode',''), x->>'nama', coalesce(x->>'kelompok','Umum')
  FROM jsonb_array_elements(coalesce(p->'mapel','[]')) x
  ON CONFLICT (erapor_id) DO UPDATE SET kode = excluded.kode, nama = excluded.nama, kelompok = excluded.kelompok;

  FOR r IN SELECT * FROM jsonb_array_elements(coalesce(p->'siswa','[]')) LOOP
    SELECT user_id INTO uid FROM lms.siswa WHERE erapor_id = (r->>'id')::bigint;
    IF uid IS NULL THEN
      INSERT INTO lms.users (username, password_hash, nama, role, aktif)
      VALUES (r->>'nisn', coalesce(r->>'password_hash', crypt(coalesce(r->>'nis', r->>'nisn'), gen_salt('bf', 8))), r->>'nama', 'siswa', coalesce((r->>'aktif')::boolean, true))
      ON CONFLICT (username) DO UPDATE SET nama = excluded.nama WHERE lms.users.role = 'siswa'
      RETURNING id INTO uid;
      IF uid IS NULL THEN CONTINUE; END IF;
      INSERT INTO lms.siswa (user_id, erapor_id, nis, nisn, jk, kelas_id)
      VALUES (uid, (r->>'id')::bigint, r->>'nis', r->>'nisn', nullif(r->>'jk',''), (SELECT id FROM lms.kelas WHERE erapor_id = (r->>'kelas_id')::bigint))
      ON CONFLICT (user_id) DO UPDATE SET erapor_id = excluded.erapor_id, nis = excluded.nis, nisn = excluded.nisn, jk = excluded.jk, kelas_id = excluded.kelas_id;
    ELSE
      UPDATE lms.users SET nama = r->>'nama', aktif = coalesce((r->>'aktif')::boolean, true) WHERE id = uid;
      UPDATE lms.siswa SET nis = r->>'nis', nisn = r->>'nisn', jk = nullif(r->>'jk',''),
             kelas_id = (SELECT id FROM lms.kelas WHERE erapor_id = (r->>'kelas_id')::bigint) WHERE user_id = uid;
    END IF;
    n_s := n_s + 1;
  END LOOP;

  INSERT INTO lms.pengajaran (erapor_id, guru_id, mapel_id, kelas_id, tahun_ajaran)
  SELECT (x->>'id')::bigint, g.id, m.id, k.id, ta
  FROM jsonb_array_elements(coalesce(p->'mengajar','[]')) x
  JOIN lms.guru g ON g.erapor_id = (x->>'guru_id')::bigint
  JOIN lms.mapel m ON m.erapor_id = (x->>'mapel_id')::bigint
  JOIN lms.kelas k ON k.erapor_id = (x->>'kelas_id')::bigint
  ON CONFLICT (erapor_id) DO UPDATE SET guru_id = excluded.guru_id, mapel_id = excluded.mapel_id, kelas_id = excluded.kelas_id;
  GET DIAGNOSTICS n_p = ROW_COUNT;

  RETURN jsonb_build_object('guru', n_g, 'siswa', n_s, 'pengajaran', n_p);
END $$;
