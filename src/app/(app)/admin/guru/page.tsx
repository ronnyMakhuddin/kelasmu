import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Flash, Empty } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { addGuru, updateGuru, resetPassword, deleteUser } from "../../../actions/admin";

export const metadata = { title: "Data Guru" };

export default async function GuruPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string; cari?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const cari = (sp.cari || "").trim();
  const rows = await q(
    `select g.id, g.nip, g.jk, g.no_hp, g.erapor_id, u.id uid, u.username, u.nama, u.aktif,
       (select count(*) from lms.pengajaran p where p.guru_id=g.id) n
     from lms.guru g join lms.users u on u.id=g.user_id
     where ($1='' or u.nama ilike '%'||$1||'%' or u.username ilike '%'||$1||'%')
     order by u.nama`,
    [cari]
  );
  return (
    <>
      <PageHeader title="Data Guru" sub={`${rows.length} guru`} />
      <Flash msg={sp.msg} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="card p-4">
          <form className="mb-4 flex gap-2">
            <input name="cari" defaultValue={cari} className="input" placeholder="Cari nama atau username…" aria-label="Cari guru" />
            <button className="btn">Cari</button>
          </form>
          {rows.length === 0 ? <Empty>Tidak ada guru.</Empty> : (
            <div className="space-y-3">
              {rows.map((g) => (
                <details key={g.id} className="rounded-xl border-2 border-ink/15 bg-white open:border-ink">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 p-3">
                    <div>
                      <div className="font-extrabold">{g.nama}</div>
                      <div className="text-sm text-muted">@{g.username} · {g.n} kelas online {g.erapor_id ? "· e-Rapor" : ""}</div>
                    </div>
                    {!g.aktif && <span className="badge text-danger">Nonaktif</span>}
                  </summary>
                  <div className="border-t-2 border-ink/10 p-3">
                    <form action={updateGuru} className="grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={g.id} />
                      <div className="sm:col-span-2"><label className="label">Nama</label><input name="nama" defaultValue={g.nama} className="input" required /></div>
                      <div><label className="label">NIP</label><input name="nip" defaultValue={g.nip ?? ""} className="input" /></div>
                      <div><label className="label">No. HP</label><input name="no_hp" defaultValue={g.no_hp ?? ""} className="input" /></div>
                      <div><label className="label">L/P</label><select name="jk" defaultValue={g.jk ?? ""} className="input"><option value="">-</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></div>
                      <label className="flex items-center gap-2 self-end pb-2 font-semibold"><input type="checkbox" name="aktif" defaultChecked={g.aktif} className="size-4 accent-[#00a651]" />Akun aktif</label>
                      <div className="sm:col-span-2"><PendingButton className="btn btn-brand btn-sm">Simpan</PendingButton></div>
                    </form>
                    <div className="mt-3 flex flex-wrap items-end gap-2 border-t-2 border-dashed border-ink/10 pt-3">
                      <form action={resetPassword} className="flex items-end gap-2">
                        <input type="hidden" name="user_id" value={g.uid} /><input type="hidden" name="path" value="/admin/guru" />
                        <div><label className="label">Password baru</label><input name="password" className="input" minLength={6} required placeholder="min. 6 karakter" /></div>
                        <PendingButton>Reset</PendingButton>
                      </form>
                      <form action={deleteUser} className="ml-auto">
                        <input type="hidden" name="user_id" value={g.uid} /><input type="hidden" name="path" value="/admin/guru" />
                        <PendingButton className="btn btn-sm btn-danger" confirm={`Hapus guru ${g.nama}? Kelas online miliknya ikut terhapus.`}>Hapus</PendingButton>
                      </form>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          )}
        </section>
        <form action={addGuru} className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-extrabold">Tambah Guru</h2>
          <div><label className="label" htmlFor="g-nama">Nama lengkap</label><input id="g-nama" name="nama" className="input" required /></div>
          <div><label className="label" htmlFor="g-user">Username</label><input id="g-user" name="username" className="input" required autoCapitalize="none" /></div>
          <div><label className="label" htmlFor="g-pw">Password awal</label><input id="g-pw" name="password" className="input" required minLength={6} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="g-nip">NIP</label><input id="g-nip" name="nip" className="input" /></div>
            <div><label className="label" htmlFor="g-jk">L/P</label><select id="g-jk" name="jk" className="input"><option value="">-</option><option value="L">L</option><option value="P">P</option></select></div>
          </div>
          <div><label className="label" htmlFor="g-hp">No. HP</label><input id="g-hp" name="no_hp" className="input" /></div>
          <SkSubmit word="pon" block>Tambah Guru</SkSubmit>
        </form>
      </div>
    </>
  );
}
