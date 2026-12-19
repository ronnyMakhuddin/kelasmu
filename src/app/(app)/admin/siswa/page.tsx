import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Flash, Empty } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { addSiswa, updateSiswa, resetPassword, deleteUser } from "../../../actions/admin";

export const metadata = { title: "Data Siswa" };

export default async function SiswaPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string; cari?: string; kelas?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const cari = (sp.cari || "").trim();
  const kelasF = Number(sp.kelas) || 0;
  const kelas = await q<{ id: number; nama: string }>("select id, nama from lms.kelas order by tingkat, nama");
  const rows = await q(
    `select s.id, s.nis, s.nisn, s.jk, s.kelas_id, k.nama kelas, u.id uid, u.nama, u.aktif
     from lms.siswa s join lms.users u on u.id=s.user_id left join lms.kelas k on k.id=s.kelas_id
     where ($1='' or u.nama ilike '%'||$1||'%' or s.nisn like $1||'%' or s.nis like $1||'%') and ($2=0 or s.kelas_id=$2)
     order by k.tingkat nulls last, k.nama, u.nama`,
    [cari, kelasF]
  );
  const opts = kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>);
  return (
    <>
      <PageHeader title="Data Siswa" sub={`${rows.length} siswa ditampilkan`} />
      <Flash msg={sp.msg} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="card min-w-0 p-4">
          <form className="mb-4 flex flex-wrap gap-2">
            <input name="cari" defaultValue={cari} className="input min-w-[180px] flex-1" placeholder="Cari nama / NIS / NISN…" aria-label="Cari siswa" />
            <select name="kelas" defaultValue={kelasF || ""} className="input w-auto" aria-label="Filter kelas"><option value="">Semua kelas</option>{opts}</select>
            <button className="btn">Tampilkan</button>
          </form>
          {rows.length === 0 ? <Empty>Tidak ada siswa.</Empty> : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Nama</th><th>NISN (username)</th><th>NIS</th><th>Kelas</th><th></th></tr></thead>
                <tbody>
                  {rows.map((s) => (
                    <tr key={s.id}>
                      <td className="font-semibold">{s.nama}{!s.aktif && <span className="badge ml-2 text-danger">Nonaktif</span>}</td>
                      <td className="font-mono text-[13px]">{s.nisn}</td>
                      <td className="font-mono text-[13px]">{s.nis}</td>
                      <td>{s.kelas ?? "-"}</td>
                      <td>
                        <details className="relative">
                          <summary className="btn btn-sm list-none">Kelola</summary>
                          <div className="card absolute right-0 z-20 mt-2 w-[300px] space-y-3 p-4">
                            <form action={updateSiswa} className="space-y-2">
                              <input type="hidden" name="id" value={s.id} />
                              <div><label className="label">Nama</label><input name="nama" defaultValue={s.nama} className="input" required /></div>
                              <div className="grid grid-cols-2 gap-2">
                                <div><label className="label">NIS</label><input name="nis" defaultValue={s.nis ?? ""} className="input" /></div>
                                <div><label className="label">L/P</label><select name="jk" defaultValue={s.jk ?? ""} className="input"><option value="">-</option><option value="L">L</option><option value="P">P</option></select></div>
                              </div>
                              <div><label className="label">Kelas</label><select name="kelas_id" defaultValue={s.kelas_id ?? ""} className="input"><option value="">-</option>{opts}</select></div>
                              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="aktif" defaultChecked={s.aktif} className="size-4 accent-[#00a651]" />Akun aktif</label>
                              <PendingButton className="btn btn-brand btn-sm">Simpan</PendingButton>
                            </form>
                            <div className="flex gap-2 border-t-2 border-dashed border-ink/10 pt-3">
                              <form action={resetPassword}><input type="hidden" name="user_id" value={s.uid} /><input type="hidden" name="path" value="/admin/siswa" /><PendingButton>Reset ke NIS</PendingButton></form>
                              <form action={deleteUser} className="ml-auto"><input type="hidden" name="user_id" value={s.uid} /><input type="hidden" name="path" value="/admin/siswa" /><PendingButton className="btn btn-sm btn-danger" confirm={`Hapus siswa ${s.nama}?`}>Hapus</PendingButton></form>
                            </div>
                          </div>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <form action={addSiswa} className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-extrabold">Tambah Siswa</h2>
          <div><label className="label" htmlFor="s-nama">Nama lengkap</label><input id="s-nama" name="nama" className="input" required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="s-nisn">NISN</label><input id="s-nisn" name="nisn" className="input" required inputMode="numeric" /></div>
            <div><label className="label" htmlFor="s-nis">NIS</label><input id="s-nis" name="nis" className="input" inputMode="numeric" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="s-kelas">Kelas</label><select id="s-kelas" name="kelas_id" className="input"><option value="">-</option>{opts}</select></div>
            <div><label className="label" htmlFor="s-jk">L/P</label><select id="s-jk" name="jk" className="input"><option value="">-</option><option value="L">L</option><option value="P">P</option></select></div>
          </div>
          <p className="text-xs text-muted">Username = NISN, password awal = NIS.</p>
          <SkSubmit word="pon" block>Tambah Siswa</SkSubmit>
        </form>
      </div>
    </>
  );
}
