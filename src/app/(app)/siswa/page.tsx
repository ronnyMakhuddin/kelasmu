import Link from "next/link";
import { BookOpen, Clock, CheckCircle2, Star } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { myCourses } from "@/lib/course";
import { PageHeader, Stat, CourseCard, Empty } from "@/components/ui";
import { fmtDate } from "@/lib/util";

export const metadata = { title: "Dasbor Siswa" };

export default async function SiswaHome() {
  const s = await requireUser("siswa");
  const me = await one<{ id: number; kelas: string | null }>("select s.id, k.nama kelas from lms.siswa s left join lms.kelas k on k.id=s.kelas_id where s.user_id=$1", [s.uid]);
  const courses = await myCourses(s.uid, "siswa");
  const sid = me?.id ?? 0;
  const tugas = await q(
    `select t.id, p.id pid, t.judul, t.deadline, m.nama mapel
     from lms.tugas t join lms.pengajaran p on p.id=t.pengajaran_id join lms.mapel m on m.id=p.mapel_id
     join lms.siswa s on s.kelas_id=p.kelas_id
     where s.id=$1 and not exists (select 1 from lms.pengumpulan pk where pk.tugas_id=t.id and pk.siswa_id=$1)
     order by t.deadline nulls last, t.created_at limit 8`,
    [sid]
  );
  const st = (await one<Record<string, string | null>>(
    `select (select count(*) from lms.pengumpulan where siswa_id=$1) kumpul,
            (select round(avg(pk.nilai*100.0/t.nilai_maks)) from lms.pengumpulan pk join lms.tugas t on t.id=pk.tugas_id where pk.siswa_id=$1 and pk.nilai is not null) rata`,
    [sid]
  ))!;
  const peng = await q("select judul, isi, created_at from lms.pengumuman where target in ('semua','siswa') order by created_at desc limit 3");
  const now = Date.now();
  return (
    <>
      <PageHeader title={`Halo, ${s.nama.split(" ")[0]}!`} sub={me?.kelas ? `Kelas ${me.kelas}` : "Belum terdaftar di kelas"} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Mapel" value={courses.length} icon={<BookOpen />} tone="brand" />
        <Stat label="Tugas belum" value={tugas.length} icon={<Clock />} tone="danger" />
        <Stat label="Terkumpul" value={st.kumpul ?? 0} icon={<CheckCircle2 />} tone="leaf" />
        <Stat label="Rata-rata nilai" value={st.rata ?? "-"} icon={<Star />} tone="ink" />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-3 text-lg font-extrabold">Mata pelajaran</h2>
          {courses.length === 0 ? <Empty>Belum ada kelas online untuk kelasmu.</Empty> : (
            <div className="grid gap-4 sm:grid-cols-2">
              {courses.map((r) => <CourseCard key={r.id} id={r.id} href={`/kelas/${r.id}`} mapel={r.mapel} kelas={r.kelas} sub={r.sub} />)}
            </div>
          )}
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-extrabold">Tugas yang harus dikerjakan</h2>
            {tugas.length === 0 ? <p className="text-sm text-muted">Tidak ada tugas tertunda. Mantap!</p> : (
              <ul className="space-y-3">
                {tugas.map((t) => {
                  const lewat = t.deadline && new Date(t.deadline).getTime() < now;
                  return (
                    <li key={t.id}>
                      <Link href={`/kelas/${t.pid}/tugas/${t.id}`} className="block rounded-xl border-2 border-ink/10 p-3 hover:border-ink">
                        <div className="font-bold">{t.judul}</div>
                        <div className="text-sm text-muted">{t.mapel}</div>
                        <div className={`text-xs font-bold ${lewat ? "text-danger" : "text-muted"}`}>{t.deadline ? `${lewat ? "Lewat batas" : "Batas"}: ${fmtDate(t.deadline)}` : "Tanpa batas waktu"}</div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {peng.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 text-lg font-extrabold">Pengumuman</h2>
              <ul className="space-y-3">{peng.map((p, i) => <li key={i}><div className="font-bold">{p.judul}</div><p className="prose-lms text-sm">{p.isi}</p><div className="text-xs text-muted">{fmtDate(p.created_at)}</div></li>)}</ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
