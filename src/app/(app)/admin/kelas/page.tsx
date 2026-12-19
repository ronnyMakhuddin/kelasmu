import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Flash } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { addKelas, updateKelas, deleteKelas, addJurusan } from "../../../actions/admin";

export const metadata = { title: "Kelas & Jurusan" };

export default async function KelasPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const kelas = await q(`select k.*, j.kode jurusan, (select count(*) from lms.siswa s where s.kelas_id=k.id) n from lms.kelas k left join lms.jurusan j on j.id=k.jurusan_id order by k.tingkat, k.nama`);
  const jurusan = await q("select * from lms.jurusan order by kode");
  const guru = await q("select g.id, u.nama from lms.guru g join lms.users u on u.id=g.user_id order by u.nama");
  const jOpts = jurusan.map((j) => <option key={j.id} value={j.id}>{j.kode}</option>);
  const gOpts = guru.map((g) => <option key={g.id} value={g.id}>{g.nama}</option>);
  const tOpts = [10, 11, 12].map((t) => <option key={t} value={t}>{t === 10 ? "X" : t === 11 ? "XI" : "XII"}</option>);
  return (
    <>
      <PageHeader title="Kelas & Jurusan" sub={`${kelas.length} kelas · ${jurusan.length} jurusan`} />
      <Flash {...sp} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="space-y-3">
          {kelas.map((k) => (
            <form key={k.id} action={updateKelas} className="card grid items-end gap-3 p-4 sm:grid-cols-[1.2fr_.6fr_.7fr_1.5fr_auto]">
              <input type="hidden" name="id" value={k.id} />
              <div><label className="label">Nama kelas</label><input name="nama" defaultValue={k.nama} className="input font-bold" required /></div>
              <div><label className="label">Tingkat</label><select name="tingkat" defaultValue={k.tingkat} className="input">{tOpts}</select></div>
              <div><label className="label">Jurusan</label><select name="jurusan_id" defaultValue={k.jurusan_id ?? ""} className="input"><option value="">-</option>{jOpts}</select></div>
              <div><label className="label">Wali kelas · {k.n} siswa</label><select name="wali_guru_id" defaultValue={k.wali_guru_id ?? ""} className="input"><option value="">-</option>{gOpts}</select></div>
              <div className="flex gap-2"><PendingButton className="btn btn-brand btn-sm">Simpan</PendingButton></div>
            </form>
          ))}
          {kelas.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-bold text-muted">Hapus kelas…</summary>
              <div className="mt-2 flex flex-wrap gap-2">
                {kelas.map((k) => (
                  <form key={k.id} action={deleteKelas}><input type="hidden" name="id" value={k.id} /><PendingButton className="btn btn-sm btn-danger" confirm={`Hapus kelas ${k.nama}? Kelas online di kelas ini ikut terhapus.`}>{k.nama}</PendingButton></form>
                ))}
              </div>
            </details>
          )}
        </section>
        <div className="space-y-6">
          <form action={addKelas} className="card space-y-3 p-5">
            <h2 className="text-lg font-extrabold">Tambah Kelas</h2>
            <div><label className="label" htmlFor="k-nama">Nama</label><input id="k-nama" name="nama" className="input" placeholder="X DKV 2" required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="k-t">Tingkat</label><select id="k-t" name="tingkat" className="input">{tOpts}</select></div>
              <div><label className="label" htmlFor="k-j">Jurusan</label><select id="k-j" name="jurusan_id" className="input"><option value="">-</option>{jOpts}</select></div>
            </div>
            <div><label className="label" htmlFor="k-w">Wali kelas</label><select id="k-w" name="wali_guru_id" className="input"><option value="">-</option>{gOpts}</select></div>
            <SkSubmit word="pon" block>Tambah Kelas</SkSubmit>
          </form>
          <form action={addJurusan} className="card space-y-3 p-5">
            <h2 className="text-lg font-extrabold">Jurusan</h2>
            <ul className="space-y-1 text-sm">{jurusan.map((j) => <li key={j.id}><b>{j.kode}</b> — {j.nama}</li>)}</ul>
            <div className="grid grid-cols-[90px_1fr] gap-2">
              <input name="kode" className="input" placeholder="Kode" aria-label="Kode jurusan" required />
              <input name="nama" className="input" placeholder="Nama jurusan" aria-label="Nama jurusan" required />
            </div>
            <PendingButton className="btn btn-sm">Tambah Jurusan</PendingButton>
          </form>
        </div>
      </div>
    </>
  );
}
