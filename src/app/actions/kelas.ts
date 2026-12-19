"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, one } from "@/lib/db";
import { canAccessPengajaran, requireUser, siswaOf, type Session } from "@/lib/auth";
import { str, num, wibToIso, safeUrl } from "@/lib/util";

const enc = encodeURIComponent;
function go(path: string, msg?: string, err = false): never {
  revalidatePath(path.split("?")[0]);
  redirect(msg ? `${path}${path.includes("?") ? "&" : "?"}${err ? "err" : "msg"}=${enc(msg)}` : path);
}

/** Guru pemilik kelas online atau admin */
async function asTeacher(pid: number | null): Promise<Session> {
  const s = await requireUser("guru", "admin");
  if (!pid) redirect("/kelas");
  if (s.role === "admin") return s;
  const ok = await one("select 1 from lms.pengajaran p join lms.guru g on g.id=p.guru_id where p.id=$1 and g.user_id=$2", [pid, s.uid]);
  if (!ok) redirect("/kelas");
  return s;
}

/* ───── Materi ───── */
export async function saveMateri(fd: FormData) {
  const pid = num(fd, "pengajaran_id");
  await asTeacher(pid);
  const id = num(fd, "id"), judul = str(fd, "judul"), konten = str(fd, "konten"), link = safeUrl(str(fd, "link"));
  if (!judul) go(`/kelas/${pid}?tab=materi`, "Judul materi wajib diisi", true);
  if (str(fd, "link") && !link) go(`/kelas/${pid}?tab=materi`, "Tautan harus diawali http:// atau https://", true);
  if (id) {
    await q("update lms.materi set judul=$1, konten=$2, link=$3 where id=$4 and pengajaran_id=$5", [judul, konten, link, id, pid]);
    go(`/kelas/${pid}/materi/${id}`, "Materi disimpan");
  }
  const r = await one<{ id: number }>("insert into lms.materi (pengajaran_id,judul,konten,link) values ($1,$2,$3,$4) returning id", [pid, judul, konten, link]);
  go(`/kelas/${pid}/materi/${r!.id}`, "Materi diterbitkan");
}

export async function deleteMateri(fd: FormData) {
  const pid = num(fd, "pengajaran_id");
  await asTeacher(pid);
  await q("delete from lms.materi where id=$1 and pengajaran_id=$2", [num(fd, "id"), pid]);
  go(`/kelas/${pid}?tab=materi`, "Materi dihapus");
}

export async function toggleSelesai(fd: FormData) {
  const s = await requireUser("siswa");
  const pid = num(fd, "pengajaran_id"), mid = num(fd, "materi_id");
  if (!pid || !(await canAccessPengajaran(s, pid))) redirect("/kelas");
  const sw = await siswaOf(s.uid);
  if (!sw) redirect("/kelas");
  if (fd.get("selesai") === "on") {
    await q("insert into lms.materi_selesai (materi_id,siswa_id) select id,$2 from lms.materi where id=$1 and pengajaran_id=$3 on conflict do nothing", [mid, sw.id, pid]);
  } else {
    await q("delete from lms.materi_selesai where materi_id=$1 and siswa_id=$2", [mid, sw.id]);
  }
  revalidatePath(`/kelas/${pid}`);
  revalidatePath(`/kelas/${pid}/materi/${mid}`);
}

/* ───── Tugas ───── */
export async function saveTugas(fd: FormData) {
  const pid = num(fd, "pengajaran_id");
  await asTeacher(pid);
  const id = num(fd, "id"), judul = str(fd, "judul"), instruksi = str(fd, "instruksi");
  const deadline = wibToIso(str(fd, "deadline"));
  const maks = Math.min(1000, Math.max(1, num(fd, "nilai_maks") ?? 100));
  if (!judul) go(`/kelas/${pid}?tab=tugas`, "Judul tugas wajib diisi", true);
  if (id) {
    await q("update lms.tugas set judul=$1, instruksi=$2, deadline=$3, nilai_maks=$4 where id=$5 and pengajaran_id=$6", [judul, instruksi, deadline, maks, id, pid]);
    go(`/kelas/${pid}/tugas/${id}`, "Tugas disimpan");
  }
  const r = await one<{ id: number }>("insert into lms.tugas (pengajaran_id,judul,instruksi,deadline,nilai_maks) values ($1,$2,$3,$4,$5) returning id", [pid, judul, instruksi, deadline, maks]);
  go(`/kelas/${pid}/tugas/${r!.id}`, "Tugas diberikan ke siswa");
}

export async function deleteTugas(fd: FormData) {
  const pid = num(fd, "pengajaran_id");
  await asTeacher(pid);
  await q("delete from lms.tugas where id=$1 and pengajaran_id=$2", [num(fd, "id"), pid]);
  go(`/kelas/${pid}?tab=tugas`, "Tugas dihapus");
}

export async function kumpulkanTugas(fd: FormData) {
  const s = await requireUser("siswa");
  const pid = num(fd, "pengajaran_id"), tid = num(fd, "tugas_id");
  if (!pid || !(await canAccessPengajaran(s, pid))) redirect("/kelas");
  const sw = await siswaOf(s.uid);
  const t = await one<{ id: number }>("select id from lms.tugas where id=$1 and pengajaran_id=$2", [tid, pid]);
  if (!sw || !t) redirect(`/kelas/${pid}?tab=tugas`);
  const path = `/kelas/${pid}/tugas/${tid}`;
  const jawaban = str(fd, "jawaban"), linkRaw = str(fd, "link"), link = safeUrl(linkRaw);
  if (!jawaban && !link) go(path, "Isi jawaban atau tautan hasil kerja", true);
  if (linkRaw && !link) go(path, "Tautan harus diawali http:// atau https://", true);
  const done = await one<{ nilai: string | null }>("select nilai from lms.pengumpulan where tugas_id=$1 and siswa_id=$2", [tid, sw.id]);
  if (done?.nilai != null) go(path, "Tugas sudah dinilai, tidak bisa diubah", true);
  await q(
    `insert into lms.pengumpulan (tugas_id,siswa_id,jawaban,link) values ($1,$2,$3,$4)
     on conflict (tugas_id,siswa_id) do update set jawaban=excluded.jawaban, link=excluded.link, submitted_at=now()`,
    [tid, sw.id, jawaban, link]
  );
  go(path, done ? "Jawaban diperbarui" : "Tugas terkumpul!");
}

export async function nilaiTugas(fd: FormData) {
  const pid = num(fd, "pengajaran_id");
  await asTeacher(pid);
  const id = num(fd, "pengumpulan_id"), tid = num(fd, "tugas_id");
  const t = await one<{ nilai_maks: number }>("select nilai_maks from lms.tugas where id=$1 and pengajaran_id=$2", [tid, pid]);
  if (!t) redirect(`/kelas/${pid}?tab=tugas`);
  const nilai = num(fd, "nilai");
  if (nilai == null || Number.isNaN(nilai) || nilai < 0 || nilai > t.nilai_maks) go(`/kelas/${pid}/tugas/${tid}`, `Nilai harus 0–${t.nilai_maks}`, true);
  await q("update lms.pengumpulan set nilai=$1, catatan=$2, dinilai_at=now() where id=$3 and tugas_id=$4", [nilai, str(fd, "catatan") || null, id, tid]);
  go(`/kelas/${pid}/tugas/${tid}#p${id}`);
}

/* ───── Diskusi ───── */
export async function kirimDiskusi(fd: FormData) {
  const s = await requireUser();
  const pid = num(fd, "pengajaran_id"), isi = str(fd, "isi");
  if (!pid || !(await canAccessPengajaran(s, pid))) redirect("/kelas");
  if (!isi) go(`/kelas/${pid}?tab=diskusi`, "Pesan kosong", true);
  await q("insert into lms.diskusi (pengajaran_id,user_id,isi) values ($1,$2,$3)", [pid, s.uid, isi.slice(0, 4000)]);
  go(`/kelas/${pid}?tab=diskusi`);
}

export async function hapusDiskusi(fd: FormData) {
  const s = await requireUser();
  const pid = num(fd, "pengajaran_id"), id = num(fd, "id");
  if (!pid || !(await canAccessPengajaran(s, pid))) redirect("/kelas");
  const teacher = s.role === "admin" || !!(await one("select 1 from lms.pengajaran p join lms.guru g on g.id=p.guru_id where p.id=$1 and g.user_id=$2", [pid, s.uid]));
  await q("delete from lms.diskusi where id=$1 and pengajaran_id=$2 and ($3 or user_id=$4)", [id, pid, teacher, s.uid]);
  go(`/kelas/${pid}?tab=diskusi`);
}
