import Link from "next/link";
import { BookOpen, ClipboardCheck, FileText, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { myCourses } from "@/lib/course";
import { PageHeader, Stat, CourseCard, Empty } from "@/components/ui";
import { fmtDate } from "@/lib/util";

export const metadata = { title: "Dasbor Guru" };

export default async function GuruHome() {
  const s = await requireUser("guru");
  const courses = await myCourses(s.uid, "guru");
  const st = (await one<Record<string, string>>(
    `select (select count(*) from lms.materi mt join lms.pengajaran p on p.id=mt.pengajaran_id join lms.guru g on g.id=p.guru_id where g.user_id=$1) materi,
            (select count(*) from lms.tugas t join lms.pengajaran p on p.id=t.pengajaran_id join lms.guru g on g.id=p.guru_id where g.user_id=$1) tugas,
            (select count(*) from lms.pengumpulan pk join lms.tugas t on t.id=pk.tugas_id join lms.pengajaran p on p.id=t.pengajaran_id join lms.guru g on g.id=p.guru_id where g.user_id=$1 and pk.nilai is null) belum,
            (select count(distinct s.id) from lms.siswa s join lms.pengajaran p on p.kelas_id=s.kelas_id join lms.guru g on g.id=p.guru_id where g.user_id=$1) siswa`,
    [s.uid]
  ))!;
  const antre = await q(
    `select pk.id, t.id tid, p.id pid, t.judul, u.nama siswa, m.nama mapel, k.nama kelas, pk.submitted_at
     from lms.pengumpulan pk join lms.tugas t on t.id=pk.tugas_id join lms.pengajaran p on p.id=t.pengajaran_id
     join lms.guru g on g.id=p.guru_id join lms.mapel m on m.id=p.mapel_id join lms.kelas k on k.id=p.kelas_id
     join lms.siswa sw on sw.id=pk.siswa_id join lms.users u on u.id=sw.user_id
     where g.user_id=$1 and pk.nilai is null order by pk.submitted_at limit 8`,
    [s.uid]
  );
  const peng = await q("select judul, isi, created_at from lms.pengumuman where target in ('semua','guru') order by created_at desc limit 3");
  return (
    <>
      <PageHeader title={`Halo, ${s.nama.split(",")[0]}`} sub="Selamat mengajar hari ini." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Kelas online" value={courses.length} icon={<BookOpen />} tone="brand" />
        <Stat label="Siswa diampu" value={st.siswa} icon={<Users />} tone="leaf" />
        <Stat label="Materi" value={st.materi} icon={<FileText />} tone="ink" />
        <Stat label="Perlu dinilai" value={st.belum} icon={<ClipboardCheck />} tone="danger" />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-3 text-lg font-extrabold">Kelas online saya</h2>
          {courses.length === 0 ? <Empty>Belum ada kelas online. Admin dapat menambahkannya.</Empty> : (
            <div className="grid gap-4 sm:grid-cols-2">
              {courses.map((r) => <CourseCard key={r.id} id={r.id} href={`/kelas/${r.id}`} mapel={r.mapel} kelas={r.kelas} sub={r.sub} />)}
            </div>
          )}
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-extrabold">Antrean penilaian</h2>
            {antre.length === 0 ? <p className="text-sm text-muted">Semua tugas sudah dinilai. 🎉</p> : (
              <ul className="space-y-3">
                {antre.map((a) => (
                  <li key={a.id}>
                    <Link href={`/kelas/${a.pid}/tugas/${a.tid}#p${a.id}`} className="block rounded-xl border-2 border-ink/10 p-3 hover:border-ink">
                      <div className="font-bold">{a.siswa}</div>
                      <div className="text-sm text-muted">{a.judul} · {a.mapel} {a.kelas}</div>
                      <div className="text-xs text-muted">{fmtDate(a.submitted_at)}</div>
                    </Link>
                  </li>
                ))}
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
