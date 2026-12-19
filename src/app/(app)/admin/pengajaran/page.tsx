import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Flash, Empty } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { addPengajaran, deletePengajaran } from "../../../actions/admin";

export const metadata = { title: "Kelas Online" };

export default async function PengajaranPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string; kelas?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const kelasF = Number(sp.kelas) || 0;
  const kelas = await q("select id, nama from lms.kelas order by tingkat, nama");
  const guru = await q("select g.id, u.nama from lms.guru g join lms.users u on u.id=g.user_id where u.aktif order by u.nama");
  const mapel = await q("select id, nama from lms.mapel order by nama");
  const rows = await q(
    `select p.id, p.tahun_ajaran, m.nama mapel, k.nama kelas, u.nama guru,
       (select count(*) from lms.materi where pengajaran_id=p.id) materi, (select count(*) from lms.tugas where pengajaran_id=p.id) tugas
     from lms.pengajaran p join lms.mapel m on m.id=p.mapel_id join lms.kelas k on k.id=p.kelas_id
     join lms.guru g on g.id=p.guru_id join lms.users u on u.id=g.user_id
     where ($1=0 or p.kelas_id=$1) order by k.tingkat, k.nama, m.nama`,
    [kelasF]
  );
  return (
    <>
      <PageHeader title="Kelas Online" sub="Pembagian guru mengajar: satu mapel di satu kelas = satu kelas online" />
      <Flash msg={sp.msg} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="card min-w-0 p-4">
          <form className="mb-4 flex gap-2">
            <select name="kelas" defaultValue={kelasF || ""} className="input w-auto" aria-label="Filter kelas"><option value="">Semua kelas</option>{kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</select>
            <button className="btn">Tampilkan</button>
          </form>
          {rows.length === 0 ? <Empty>Belum ada kelas online.</Empty> : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Kelas</th><th>Mapel</th><th>Guru</th><th>Isi</th><th></th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap font-bold">{r.kelas}</td>
                      <td><Link href={`/kelas/${r.id}`} className="font-semibold hover:underline">{r.mapel}</Link></td>
                      <td>{r.guru}</td>
                      <td className="whitespace-nowrap text-sm text-muted">{r.materi} materi · {r.tugas} tugas</td>
                      <td><form action={deletePengajaran}><input type="hidden" name="id" value={r.id} /><PendingButton className="btn btn-sm btn-danger" confirm={`Hapus kelas online ${r.mapel} ${r.kelas}? Semua materi dan tugasnya ikut terhapus.`}>Hapus</PendingButton></form></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <form action={addPengajaran} className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-extrabold">Buat Kelas Online</h2>
          <div><label className="label" htmlFor="p-g">Guru</label><select id="p-g" name="guru_id" className="input" required><option value="">Pilih guru</option>{guru.map((g) => <option key={g.id} value={g.id}>{g.nama}</option>)}</select></div>
          <div><label className="label" htmlFor="p-m">Mapel</label><select id="p-m" name="mapel_id" className="input" required><option value="">Pilih mapel</option>{mapel.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select></div>
          <div><label className="label" htmlFor="p-k">Kelas</label><select id="p-k" name="kelas_id" className="input" required><option value="">Pilih kelas</option>{kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</select></div>
          <div><label className="label" htmlFor="p-ta">Tahun ajaran</label><input id="p-ta" name="tahun_ajaran" defaultValue="2026/2027" className="input" /></div>
          <SkSubmit word="pon" block>Buat</SkSubmit>
        </form>
      </div>
    </>
  );
}
