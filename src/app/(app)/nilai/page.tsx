import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Empty } from "@/components/ui";
import { fmtDate } from "@/lib/util";

export const metadata = { title: "Nilai Saya" };

export default async function NilaiPage() {
  const s = await requireUser("siswa");
  const rows = await q(
    `select t.id, p.id pid, t.judul, t.nilai_maks, m.nama mapel, pk.nilai, pk.catatan, pk.submitted_at, pk.id pkid
     from lms.siswa sw join lms.pengajaran p on p.kelas_id=sw.kelas_id join lms.mapel m on m.id=p.mapel_id
     join lms.tugas t on t.pengajaran_id=p.id
     left join lms.pengumpulan pk on pk.tugas_id=t.id and pk.siswa_id=sw.id
     where sw.user_id=$1 order by m.nama, t.created_at`,
    [s.uid]
  );
  const byMapel = new Map<string, typeof rows>();
  for (const r of rows) byMapel.set(r.mapel, [...(byMapel.get(r.mapel) ?? []), r]);
  return (
    <>
      <PageHeader title="Nilai Saya" sub="Nilai tugas dari semua mata pelajaran" />
      {rows.length === 0 ? <Empty>Belum ada tugas.</Empty> : (
        <div className="space-y-6">
          {[...byMapel].map(([mapel, list]) => {
            const dinilai = list.filter((r) => r.nilai != null);
            const rata = dinilai.length ? Math.round(dinilai.reduce((a, r) => a + (Number(r.nilai) * 100) / r.nilai_maks, 0) / dinilai.length) : null;
            return (
              <section key={mapel} className="card overflow-x-auto p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold">{mapel}</h2>
                  <span className="badge text-ink">Rata-rata {rata ?? "-"}</span>
                </div>
                <table className="table">
                  <thead><tr><th>Tugas</th><th>Status</th><th className="text-right">Nilai</th></tr></thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={r.id}>
                        <td><Link className="font-semibold hover:underline" href={`/kelas/${r.pid}/tugas/${r.id}`}>{r.judul}</Link>{r.catatan && <div className="text-sm text-muted">“{r.catatan}”</div>}</td>
                        <td className="text-sm">{!r.pkid ? <span className="text-danger font-bold">Belum dikumpulkan</span> : r.nilai == null ? `Dikumpulkan ${fmtDate(r.submitted_at, false)}` : "Dinilai"}</td>
                        <td className="text-right font-extrabold">{r.nilai != null ? `${Number(r.nilai)}/${r.nilai_maks}` : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
