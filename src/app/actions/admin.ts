"use server";
import bcrypt from "bcryptjs";
import pg from "pg";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { pool, q, one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { str, num } from "@/lib/util";

const enc = encodeURIComponent;
function back(path: string, msg: string, err = false): never {
  revalidatePath(path);
  redirect(`${path}?${err ? "err" : "msg"}=${enc(msg)}`);
}
function pgErr(e: unknown) {
  const code = (e as { code?: string })?.code;
  if (code === "23505") return "Data sudah ada (username/kode/kombinasi ganda)";
  if (code === "23503") return "Data masih dipakai oleh data lain";
  return "Terjadi kesalahan saat menyimpan";
}

/* ───── Guru ───── */
export async function addGuru(fd: FormData) {
  await requireUser("admin");
  const nama = str(fd, "nama"), username = str(fd, "username").toLowerCase(), password = str(fd, "password");
  if (!nama || !username || password.length < 6) back("/admin/guru", "Nama, username, dan password (min. 6) wajib diisi", true);
  const c = await pool.connect();
  try {
    await c.query("begin");
    const u = await c.query("insert into lms.users (username,password_hash,nama,role) values ($1,$2,$3,'guru') returning id", [username, await bcrypt.hash(password, 10), nama]);
    await c.query("insert into lms.guru (user_id,nip,jk,no_hp) values ($1,$2,$3,$4)", [u.rows[0].id, str(fd, "nip") || null, str(fd, "jk") || null, str(fd, "no_hp") || null]);
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    c.release();
    back("/admin/guru", pgErr(e), true);
  }
  c.release();
  back("/admin/guru", `Guru ${nama} ditambahkan`);
}

export async function updateGuru(fd: FormData) {
  await requireUser("admin");
  const id = num(fd, "id");
  const g = await one<{ user_id: number }>("select user_id from lms.guru where id=$1", [id]);
  if (!g) back("/admin/guru", "Guru tidak ditemukan", true);
  await q("update lms.users set nama=$1, aktif=$2 where id=$3", [str(fd, "nama"), fd.get("aktif") === "on", g.user_id]);
  await q("update lms.guru set nip=$1, jk=$2, no_hp=$3 where id=$4", [str(fd, "nip") || null, str(fd, "jk") || null, str(fd, "no_hp") || null, id]);
  back("/admin/guru", "Data guru disimpan");
}

/* ───── Siswa ───── */
export async function addSiswa(fd: FormData) {
  await requireUser("admin");
  const nama = str(fd, "nama"), nisn = str(fd, "nisn"), nis = str(fd, "nis");
  if (!nama || !nisn) back("/admin/siswa", "Nama dan NISN wajib diisi", true);
  const c = await pool.connect();
  try {
    await c.query("begin");
    const u = await c.query("insert into lms.users (username,password_hash,nama,role) values ($1,$2,$3,'siswa') returning id", [nisn, await bcrypt.hash(nis || nisn, 10), nama]);
    await c.query("insert into lms.siswa (user_id,nis,nisn,jk,kelas_id) values ($1,$2,$3,$4,$5)", [u.rows[0].id, nis || null, nisn, str(fd, "jk") || null, num(fd, "kelas_id")]);
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    c.release();
    back("/admin/siswa", pgErr(e), true);
  }
  c.release();
  back("/admin/siswa", `Siswa ${nama} ditambahkan (password awal = NIS)`);
}

export async function updateSiswa(fd: FormData) {
  await requireUser("admin");
  const id = num(fd, "id");
  const s = await one<{ user_id: number }>("select user_id from lms.siswa where id=$1", [id]);
  if (!s) back("/admin/siswa", "Siswa tidak ditemukan", true);
  await q("update lms.users set nama=$1, aktif=$2 where id=$3", [str(fd, "nama"), fd.get("aktif") === "on", s.user_id]);
  await q("update lms.siswa set nis=$1, jk=$2, kelas_id=$3 where id=$4", [str(fd, "nis") || null, str(fd, "jk") || null, num(fd, "kelas_id"), id]);
  back("/admin/siswa", "Data siswa disimpan");
}

/* ───── Akun (reset password, hapus) ───── */
export async function resetPassword(fd: FormData) {
  await requireUser("admin");
  const uid = num(fd, "user_id"), path = str(fd, "path") || "/admin";
  const u = await one<{ role: string; username: string; nis: string | null }>(
    "select u.role, u.username, s.nis from lms.users u left join lms.siswa s on s.user_id=u.id where u.id=$1",
    [uid]
  );
  if (!u) back(path, "Akun tidak ditemukan", true);
  const pw = u.role === "siswa" ? u.nis || u.username : str(fd, "password");
  if (!pw || pw.length < 6) back(path, "Password baru minimal 6 karakter", true);
  await q("update lms.users set password_hash=$1 where id=$2", [await bcrypt.hash(pw, 10), uid]);
  back(path, u.role === "siswa" ? `Password ${u.username} dikembalikan ke NIS` : `Password ${u.username} direset`);
}

export async function deleteUser(fd: FormData) {
  const me = await requireUser("admin");
  const uid = num(fd, "user_id"), path = str(fd, "path") || "/admin";
  if (uid === me.uid) back(path, "Tidak bisa menghapus akun sendiri", true);
  try {
    await q("delete from lms.users where id=$1 and role<>'admin'", [uid]);
  } catch (e) {
    back(path, pgErr(e), true);
  }
  back(path, "Akun dihapus");
}

/* ───── Jurusan & Kelas ───── */
export async function addJurusan(fd: FormData) {
  await requireUser("admin");
  const kode = str(fd, "kode").toUpperCase(), nama = str(fd, "nama");
  if (!kode || !nama) back("/admin/kelas", "Kode dan nama jurusan wajib diisi", true);
  await q("insert into lms.jurusan (kode,nama) values ($1,$2)", [kode, nama]);
  back("/admin/kelas", `Jurusan ${kode} ditambahkan`);
}

export async function addKelas(fd: FormData) {
  await requireUser("admin");
  const nama = str(fd, "nama"), tingkat = num(fd, "tingkat");
  if (!nama || ![10, 11, 12].includes(tingkat ?? 0)) back("/admin/kelas", "Nama dan tingkat kelas wajib diisi", true);
  await q("insert into lms.kelas (nama,tingkat,jurusan_id,wali_guru_id) values ($1,$2,$3,$4)", [nama, tingkat, num(fd, "jurusan_id"), num(fd, "wali_guru_id")]);
  back("/admin/kelas", `Kelas ${nama} ditambahkan`);
}

export async function updateKelas(fd: FormData) {
  await requireUser("admin");
  await q("update lms.kelas set nama=$1, tingkat=$2, jurusan_id=$3, wali_guru_id=$4 where id=$5", [str(fd, "nama"), num(fd, "tingkat"), num(fd, "jurusan_id"), num(fd, "wali_guru_id"), num(fd, "id")]);
  back("/admin/kelas", "Kelas disimpan");
}

export async function deleteKelas(fd: FormData) {
  await requireUser("admin");
  try {
    await q("delete from lms.kelas where id=$1", [num(fd, "id")]);
  } catch (e) {
    back("/admin/kelas", pgErr(e), true);
  }
  back("/admin/kelas", "Kelas dihapus");
}

/* ───── Mapel ───── */
export async function addMapel(fd: FormData) {
  await requireUser("admin");
  const kode = str(fd, "kode").toUpperCase(), nama = str(fd, "nama");
  if (!kode || !nama) back("/admin/mapel", "Kode dan nama mapel wajib diisi", true);
  await q("insert into lms.mapel (kode,nama,kelompok) values ($1,$2,$3)", [kode, nama, str(fd, "kelompok") || "Umum"]);
  back("/admin/mapel", `Mapel ${nama} ditambahkan`);
}

export async function updateMapel(fd: FormData) {
  await requireUser("admin");
  await q("update lms.mapel set kode=$1, nama=$2, kelompok=$3 where id=$4", [str(fd, "kode").toUpperCase(), str(fd, "nama"), str(fd, "kelompok") || "Umum", num(fd, "id")]);
  back("/admin/mapel", "Mapel disimpan");
}

export async function deleteMapel(fd: FormData) {
  await requireUser("admin");
  try {
    await q("delete from lms.mapel where id=$1", [num(fd, "id")]);
  } catch (e) {
    back("/admin/mapel", pgErr(e), true);
  }
  back("/admin/mapel", "Mapel dihapus");
}

/* ───── Kelas online (pengajaran) ───── */
export async function addPengajaran(fd: FormData) {
  await requireUser("admin");
  const g = num(fd, "guru_id"), m = num(fd, "mapel_id"), k = num(fd, "kelas_id");
  if (!g || !m || !k) back("/admin/pengajaran", "Pilih guru, mapel, dan kelas", true);
  try {
    await q("insert into lms.pengajaran (guru_id,mapel_id,kelas_id,tahun_ajaran) values ($1,$2,$3,$4)", [g, m, k, str(fd, "tahun_ajaran") || "2026/2027"]);
  } catch (e) {
    back("/admin/pengajaran", pgErr(e), true);
  }
  back("/admin/pengajaran", "Kelas online dibuat");
}

export async function deletePengajaran(fd: FormData) {
  await requireUser("admin");
  await q("delete from lms.pengajaran where id=$1", [num(fd, "id")]);
  back("/admin/pengajaran", "Kelas online dihapus beserta materi & tugasnya");
}

/* ───── Pengumuman ───── */
export async function addPengumuman(fd: FormData) {
  const s = await requireUser("admin");
  const judul = str(fd, "judul"), isi = str(fd, "isi");
  if (!judul || !isi) back("/admin/pengumuman", "Judul dan isi wajib diisi", true);
  await q("insert into lms.pengumuman (judul,isi,target,created_by) values ($1,$2,$3,$4)", [judul, isi, str(fd, "target") || "semua", s.uid]);
  back("/admin/pengumuman", "Pengumuman diterbitkan");
}

export async function deletePengumuman(fd: FormData) {
  await requireUser("admin");
  await q("delete from lms.pengumuman where id=$1", [num(fd, "id")]);
  back("/admin/pengumuman", "Pengumuman dihapus");
}

/* ───── Sinkronisasi e-Rapor (Supabase) ───── */
export async function syncErapor() {
  await requireUser("admin");
  const url = process.env.ERAPOR_DATABASE_URL || process.env.ERAPOR_POSTGRES_URL;
  if (!url) back("/admin", "ERAPOR_DATABASE_URL belum diatur di Vercel", true);
  const c = new pg.Client({ connectionString: url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, ""), ssl: { rejectUnauthorized: false } });
  let hasil: { guru: number; siswa: number; pengajaran: number };
  try {
    await c.connect();
    const { rows } = await c.query(`select json_build_object(
      'tahun_ajaran', (select nama from tahun_ajaran where aktif order by id desc limit 1),
      'jurusan', coalesce((select json_agg(json_build_object('id',id,'kode',kode,'nama',nama)) from jurusan), '[]'),
      'guru', coalesce((select json_agg(json_build_object('id',id,'nip',nip,'nama',nama,'jk',jk,'telepon',telepon,'username',username,'password_hash',password_hash,'aktif',aktif)) from guru), '[]'),
      'kelas', coalesce((select json_agg(json_build_object('id',id,'nama',nama,'tingkat',tingkat,'jurusan_id',jurusan_id,'wali_guru_id',wali_guru_id)) from kelas), '[]'),
      'mapel', coalesce((select json_agg(json_build_object('id',id,'kode',kode,'nama',nama,'kelompok',kelompok)) from mapel), '[]'),
      'mengajar', coalesce((select json_agg(json_build_object('id',id,'guru_id',guru_id,'kelas_id',kelas_id,'mapel_id',mapel_id)) from mengajar), '[]'),
      'siswa', coalesce((select json_agg(json_build_object('id',id,'nis',nis,'nisn',nisn,'nama',nama,'jk',jk,'kelas_id',kelas_id,'aktif',aktif)) from siswa), '[]')
    ) as p`);
    const r = await one<{ h: typeof hasil }>("select lms.sync_erapor($1::jsonb) as h", [JSON.stringify(rows[0].p)]);
    hasil = r!.h;
  } catch (e) {
    console.error("sync e-rapor", e);
    await c.end().catch(() => {});
    back("/admin", "Gagal sinkron dari e-Rapor: periksa ERAPOR_DATABASE_URL", true);
  }
  await c.end().catch(() => {});
  back("/admin", `Sinkron selesai: ${hasil.guru} guru, ${hasil.siswa} siswa, ${hasil.pengajaran} kelas online`);
}
