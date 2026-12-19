import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Flash, Empty } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { addPengumuman, deletePengumuman } from "../../../actions/admin";
import { fmtDate } from "@/lib/util";

export const metadata = { title: "Pengumuman" };

export default async function PengumumanPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const rows = await q("select p.*, u.nama oleh from lms.pengumuman p left join lms.users u on u.id=p.created_by order by p.created_at desc");
  return (
    <>
      <PageHeader title="Pengumuman" sub="Tampil di dasbor guru dan/atau siswa" />
      <Flash {...sp} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="space-y-4">
          {rows.length === 0 ? <Empty>Belum ada pengumuman.</Empty> : rows.map((p) => (
            <article key={p.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold">{p.judul}</h2>
                  <div className="text-xs text-muted">{fmtDate(p.created_at)} · {p.oleh ?? "-"} · <span className="badge text-ink">{p.target}</span></div>
                </div>
                <form action={deletePengumuman}><input type="hidden" name="id" value={p.id} /><PendingButton className="btn btn-sm btn-danger" confirm="Hapus pengumuman ini?">Hapus</PendingButton></form>
              </div>
              <p className="prose-lms mt-3">{p.isi}</p>
            </article>
          ))}
        </section>
        <form action={addPengumuman} className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-extrabold">Tulis Pengumuman</h2>
          <div><label className="label" htmlFor="a-j">Judul</label><input id="a-j" name="judul" className="input" required /></div>
          <div><label className="label" htmlFor="a-i">Isi</label><textarea id="a-i" name="isi" className="input" required /></div>
          <div><label className="label" htmlFor="a-t">Untuk</label><select id="a-t" name="target" className="input"><option value="semua">Semua</option><option value="guru">Guru</option><option value="siswa">Siswa</option></select></div>
          <SkSubmit word="don" block>Terbitkan</SkSubmit>
        </form>
      </div>
    </>
  );
}
