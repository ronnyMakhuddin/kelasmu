import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Flash } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { addMapel, updateMapel, deleteMapel } from "../../../actions/admin";

export const metadata = { title: "Mata Pelajaran" };
const KELOMPOK = ["Umum", "Kejuruan", "Muatan Lokal", "Pilihan"];

export default async function MapelPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const rows = await q(`select m.*, (select count(*) from lms.pengajaran p where p.mapel_id=m.id) n from lms.mapel m order by array_position(array['Umum','Kejuruan','Muatan Lokal','Pilihan'], m.kelompok), m.nama`);
  const kOpts = KELOMPOK.map((k) => <option key={k}>{k}</option>);
  return (
    <>
      <PageHeader title="Mata Pelajaran" sub={`${rows.length} mapel`} />
      <Flash {...sp} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="card min-w-0 p-4">
          <div className="divide-y-2 divide-ink/10">
              {rows.map((m) => (
                <div key={m.id}>
<div className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <form action={updateMapel} className="flex flex-1 flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={m.id} />
                        <input name="kode" defaultValue={m.kode} className="input !min-h-9 w-24 font-mono text-sm" aria-label="Kode" required />
                        <input name="nama" defaultValue={m.nama} className="input !min-h-9 min-w-[160px] flex-1 basis-48 text-sm" aria-label="Nama" required />
                        <select name="kelompok" defaultValue={m.kelompok} className="input !min-h-9 w-36 text-sm" aria-label="Kelompok">{kOpts}</select>
                        <span className="whitespace-nowrap text-sm text-muted">{m.n} kelas</span>
                        <PendingButton>Simpan</PendingButton>
                      </form>
                      <form action={deleteMapel}><input type="hidden" name="id" value={m.id} /><PendingButton className="btn btn-sm btn-danger" confirm={`Hapus mapel ${m.nama}? Kelas online mapel ini ikut terhapus.`}>Hapus</PendingButton></form>
                    </div>
                </div>
              ))}
            </div>
        </section>
        <form action={addMapel} className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-extrabold">Tambah Mapel</h2>
          <div><label className="label" htmlFor="m-kode">Kode</label><input id="m-kode" name="kode" className="input" required /></div>
          <div><label className="label" htmlFor="m-nama">Nama</label><input id="m-nama" name="nama" className="input" required /></div>
          <div><label className="label" htmlFor="m-k">Kelompok</label><select id="m-k" name="kelompok" className="input">{kOpts}</select></div>
          <SkSubmit word="pon" block>Tambah Mapel</SkSubmit>
        </form>
      </div>
    </>
  );
}
