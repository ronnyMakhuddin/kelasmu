import Link from "next/link";
import { Users, GraduationCap, BookOpen, Link2, RefreshCw, FileText, ClipboardList } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { PageHeader, Flash, Stat } from "@/components/ui";
import { SkSubmit } from "@/components/sk";
import { syncErapor } from "../../actions/admin";
import { fmtDate } from "@/lib/util";

export const metadata = { title: "Dasbor Admin" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const st = (await one<Record<string, string>>(`select
    (select count(*) from lms.guru) guru, (select count(*) from lms.siswa) siswa,
    (select count(*) from lms.mapel) mapel, (select count(*) from lms.pengajaran) pengajaran,
    (select count(*) from lms.materi) materi, (select count(*) from lms.tugas) tugas,
    (select count(*) from lms.pengumpulan) pengumpulan`))!;
  const aktif = await q(`select p.id, m.nama mapel, k.nama kelas, u.nama guru,
      (select count(*) from lms.materi where pengajaran_id=p.id) + (select count(*) from lms.tugas where pengajaran_id=p.id) n
    from lms.pengajaran p join lms.mapel m on m.id=p.mapel_id join lms.kelas k on k.id=p.kelas_id
    join lms.guru g on g.id=p.guru_id join lms.users u on u.id=g.user_id
    order by n desc, k.nama, m.nama limit 8`);
  const peng = await q("select judul, created_at from lms.pengumuman order by created_at desc limit 4");
  const erapor = !!(process.env.ERAPOR_DATABASE_URL || process.env.ERAPOR_POSTGRES_URL);

  return (
    <>
      <PageHeader title="Dasbor Admin" sub="Ringkasan LMS SMK Mamba’ul Ulum" />
      <Flash {...sp} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Guru" value={st.guru} icon={<Users />} tone="brand" />
        <Stat label="Siswa" value={st.siswa} icon={<GraduationCap />} tone="leaf" />
        <Stat label="Mata pelajaran" value={st.mapel} icon={<BookOpen />} tone="ink" />
        <Stat label="Kelas online" value={st.pengajaran} icon={<Link2 />} tone="danger" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Kelas online paling aktif</h2>
            <Link href="/admin/pengajaran" className="text-sm font-bold text-muted hover:text-ink">Semua →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Mapel</th><th>Kelas</th><th>Guru</th><th className="text-right">Konten</th></tr></thead>
              <tbody>
                {aktif.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold"><Link className="hover:underline" href={`/kelas/${r.id}`}>{r.mapel}</Link></td>
                    <td>{r.kelas}</td><td>{r.guru}</td><td className="text-right">{r.n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-bold text-muted">
            <span className="inline-flex items-center gap-1"><FileText className="size-4" />{st.materi} materi</span>
            <span className="inline-flex items-center gap-1"><ClipboardList className="size-4" />{st.tugas} tugas · {st.pengumpulan} pengumpulan</span>
          </div>
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-lg font-extrabold">Sinkron dari e-Rapor</h2>
            <p className="mt-1 text-sm text-muted">
              Ambil data guru, siswa, kelas, mapel, dan pembagian mengajar terbaru dari e-Rapor. Password yang sudah diganti di KelasMU tidak ditimpa.
            </p>
            {erapor ? (
              <form action={syncErapor} className="mt-4">
                <SkSubmit word="shu" variant="green"><RefreshCw className="size-4" />Sinkronkan sekarang</SkSubmit>
              </form>
            ) : (
              <p className="mt-3 rounded-xl bg-brand/15 p-3 text-sm font-semibold">Atur <code>ERAPOR_DATABASE_URL</code> di Vercel untuk mengaktifkan tombol ini.</p>
            )}
          </section>
          <section className="card p-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Pengumuman</h2>
              <Link href="/admin/pengumuman" className="text-sm font-bold text-muted hover:text-ink">Kelola →</Link>
            </div>
            {peng.length ? (
              <ul className="space-y-2">{peng.map((p, i) => <li key={i}><div className="font-semibold">{p.judul}</div><div className="text-xs text-muted">{fmtDate(p.created_at)}</div></li>)}</ul>
            ) : <p className="text-sm text-muted">Belum ada pengumuman.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
