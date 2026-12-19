import { notFound } from "next/navigation";
import { ExternalLink, CheckCircle2 } from "lucide-react";
import { loadCourse } from "@/lib/course";
import { one, q } from "@/lib/db";
import { PageHeader, Flash } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { TugasForm } from "@/components/forms";
import { deleteTugas, kumpulkanTugas, nilaiTugas } from "@/app/actions/kelas";
import { fmtDate, isoToWibInput, safeUrl } from "@/lib/util";

type Kumpul = { id: number; jawaban: string; link: string | null; submitted_at: string; nilai: string | null; catatan: string | null };

export default async function TugasPage({ params, searchParams }: { params: Promise<{ id: string; tid: string }>; searchParams: Promise<{ msg?: string; err?: string; edit?: string }> }) {
  const p = await params;
  const id = Number(p.id), tid = Number(p.tid);
  const { c, siswaId, isGuru } = await loadCourse(id);
  const sp = await searchParams;
  const t = await one<{ id: number; judul: string; instruksi: string; deadline: string | null; nilai_maks: number; created_at: string }>(
    "select id, judul, instruksi, deadline, nilai_maks, created_at from lms.tugas where id=$1 and pengajaran_id=$2", [tid, id]
  );
  if (!t) notFound();
  const lewat = !!t.deadline && new Date(t.deadline).getTime() < Date.now();
  const saya = siswaId ? await one<Kumpul>("select id, jawaban, link, submitted_at, nilai, catatan from lms.pengumpulan where tugas_id=$1 and siswa_id=$2", [tid, siswaId]) : null;
  const semua = isGuru
    ? await q<Kumpul & { siswa_id: number; nama: string; pid: number | null }>(
        `select s.id siswa_id, u.nama, pk.id, pk.id pid, pk.jawaban, pk.link, pk.submitted_at, pk.nilai, pk.catatan
         from lms.siswa s join lms.users u on u.id=s.user_id
         left join lms.pengumpulan pk on pk.siswa_id=s.id and pk.tugas_id=$1
         where s.kelas_id=$2 order by (pk.id is null), (pk.nilai is not null), u.nama`,
        [tid, c.kelas_id]
      )
    : [];
  const terkumpul = semua.filter((r) => r.pid);

  return (
    <>
      <PageHeader title={t.judul} sub={<>{c.mapel} · {c.kelas} · <span className={lewat ? "font-bold text-danger" : ""}>{t.deadline ? `Batas ${fmtDate(t.deadline)} WIB` : "Tanpa batas waktu"}</span> · Nilai maks {t.nilai_maks}</>} back={{ href: `/kelas/${id}?tab=tugas`, label: c.mapel }}>
        {isGuru && !sp.edit && <a href="?edit=1" className="btn btn-sm">Ubah</a>}
      </PageHeader>
      <Flash msg={sp.msg} err={sp.err} />

      {isGuru && sp.edit ? (
        <div className="max-w-2xl"><TugasForm pid={id} t={{ ...t, deadlineInput: isoToWibInput(t.deadline) }} /></div>
      ) : (
        <>
          <article className="card mb-6 p-5 md:p-7">
            <h2 className="label">Instruksi</h2>
            {t.instruksi ? <div className="prose-lms">{t.instruksi}</div> : <p className="text-muted">Tidak ada instruksi tambahan.</p>}
          </article>

          {siswaId && (
            <section className="max-w-2xl">
              {saya?.nilai != null ? (
                <div className="card p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-16 place-items-center rounded-2xl border-[2.5px] border-ink bg-leaf text-2xl font-extrabold text-white">{Number(saya.nilai)}</div>
                    <div><div className="font-extrabold">Sudah dinilai</div><div className="text-sm text-muted">dari {t.nilai_maks} · dikumpulkan {fmtDate(saya.submitted_at)}</div></div>
                  </div>
                  {saya.catatan && <p className="mt-4 rounded-xl bg-paper p-3"><b>Catatan guru:</b> {saya.catatan}</p>}
                  <Jawaban k={saya} />
                </div>
              ) : (
                <form action={kumpulkanTugas} className="card space-y-3 p-5">
                  <input type="hidden" name="pengajaran_id" value={id} /><input type="hidden" name="tugas_id" value={tid} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold">{saya ? "Perbarui jawaban" : "Kumpulkan tugas"}</h2>
                    {saya && <span className="badge text-[#00753a]"><CheckCircle2 className="size-3" />Terkumpul {fmtDate(saya.submitted_at)}</span>}
                  </div>
                  {lewat && !saya && <p className="rounded-xl bg-danger/10 p-3 text-sm font-semibold text-danger">Batas waktu sudah lewat, pengumpulan akan tercatat terlambat.</p>}
                  <div><label className="label" htmlFor="jw">Jawaban</label><textarea id="jw" name="jawaban" defaultValue={saya?.jawaban} className="input min-h-36" /></div>
                  <div><label className="label" htmlFor="jl">Tautan hasil kerja (Google Drive, Canva, dll.)</label><input id="jl" name="link" type="url" defaultValue={saya?.link ?? ""} className="input" placeholder="https://" /></div>
                  <SkSubmit word="don" variant="green">{saya ? "Kirim Ulang" : "Kumpulkan"}</SkSubmit>
                </form>
              )}
            </section>
          )}

          {isGuru && (
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold">Pengumpulan · {terkumpul.length}/{semua.length}</h2>
                <form action={deleteTugas}><input type="hidden" name="pengajaran_id" value={id} /><input type="hidden" name="id" value={tid} /><PendingButton className="btn btn-sm btn-danger" confirm="Hapus tugas ini beserta semua pengumpulannya?">Hapus tugas</PendingButton></form>
              </div>
              <div className="space-y-3">
                {semua.map((r) => (
                  <div key={r.siswa_id} id={r.pid ? `p${r.pid}` : undefined} className={`card scroll-mt-24 p-4 ${r.pid ? "" : "opacity-60"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold">{r.nama}</div>
                        <div className="text-xs text-muted">{r.pid ? `Dikumpulkan ${fmtDate(r.submitted_at)}${t.deadline && new Date(r.submitted_at) > new Date(t.deadline) ? " · terlambat" : ""}` : "Belum mengumpulkan"}</div>
                      </div>
                      {r.nilai != null && <span className="badge text-[#00753a]">Nilai {Number(r.nilai)}</span>}
                    </div>
                    {r.pid && (
                      <>
                        <Jawaban k={r} />
                        <form action={nilaiTugas} className="mt-3 flex flex-wrap items-end gap-2 border-t-2 border-dashed border-ink/10 pt-3">
                          <input type="hidden" name="pengajaran_id" value={id} /><input type="hidden" name="tugas_id" value={tid} /><input type="hidden" name="pengumpulan_id" value={r.pid} />
                          <div className="w-24"><label className="label" htmlFor={`n${r.pid}`}>Nilai</label><input id={`n${r.pid}`} name="nilai" type="number" step="0.5" min={0} max={t.nilai_maks} defaultValue={r.nilai != null ? Number(r.nilai) : ""} className="input" required /></div>
                          <div className="min-w-[180px] flex-1"><label className="label" htmlFor={`c${r.pid}`}>Catatan</label><input id={`c${r.pid}`} name="catatan" defaultValue={r.catatan ?? ""} className="input" /></div>
                          <SkSubmit word="kachi" variant="green">{r.nilai != null ? "Ubah" : "Nilai"}</SkSubmit>
                        </form>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

function Jawaban({ k }: { k: Kumpul }) {
  const link = safeUrl(k.link);
  return (
    <div className="mt-3 space-y-2">
      {k.jawaban && <div className="prose-lms rounded-xl bg-paper p-3 text-[14px]">{k.jawaban}</div>}
      {link && <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-sm font-bold underline"><ExternalLink className="size-4 shrink-0" />{link}</a>}
    </div>
  );
}
