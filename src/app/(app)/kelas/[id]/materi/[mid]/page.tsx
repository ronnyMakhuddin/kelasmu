import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { loadCourse } from "@/lib/course";
import { one, q } from "@/lib/db";
import { PageHeader, Flash } from "@/components/ui";
import { SkCheck, PendingButton } from "@/components/sk";
import { MateriForm } from "@/components/forms";
import { deleteMateri, toggleSelesai } from "@/app/actions/kelas";
import { fmtDate, embedFor, safeUrl } from "@/lib/util";

export default async function MateriPage({ params, searchParams }: { params: Promise<{ id: string; mid: string }>; searchParams: Promise<{ msg?: string; err?: string; edit?: string }> }) {
  const p = await params;
  const id = Number(p.id), mid = Number(p.mid);
  const { c, siswaId, isGuru } = await loadCourse(id);
  const sp = await searchParams;
  const m = await one<{ id: number; judul: string; konten: string; link: string | null; created_at: string }>(
    "select id, judul, konten, link, created_at from lms.materi where id=$1 and pengajaran_id=$2", [mid, id]
  );
  if (!m) notFound();
  const selesai = siswaId ? !!(await one("select 1 from lms.materi_selesai where materi_id=$1 and siswa_id=$2", [mid, siswaId])) : false;
  const em = embedFor(m.link);
  const link = safeUrl(m.link);
  const pembaca = isGuru ? await q("select u.nama, ms.at from lms.materi_selesai ms join lms.siswa s on s.id=ms.siswa_id join lms.users u on u.id=s.user_id where ms.materi_id=$1 order by ms.at", [mid]) : [];

  return (
    <>
      <PageHeader title={m.judul} sub={`${c.mapel} · ${c.kelas} · ${fmtDate(m.created_at, false)}`} back={{ href: `/kelas/${id}?tab=materi`, label: c.mapel }}>
        {isGuru && !sp.edit && <a href="?edit=1" className="btn btn-sm">Ubah</a>}
      </PageHeader>
      <Flash msg={sp.msg} err={sp.err} />
      {isGuru && sp.edit ? (
        <div className="max-w-2xl"><MateriForm pid={id} m={m} /></div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <article className="card min-w-0 p-5 md:p-7">
            {em && (
              <div className={`mb-5 overflow-hidden rounded-xl border-[2.5px] border-ink bg-paper ${em.ratio === "video" ? "aspect-video" : em.ratio === "slide" ? "aspect-[16/10]" : "h-[75vh] min-h-[420px]"}`}>
                {em.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={em.src} alt={m.judul} className="size-full object-contain" />
                ) : (
                  <iframe className="size-full" src={em.src} title={m.judul} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
                )}
              </div>
            )}
            {m.konten ? <div className="prose-lms">{m.konten}</div> : !em && <p className="text-muted">Materi ini berupa tautan.</p>}
            {link && em?.kind !== "video" && (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a href={link} target="_blank" rel="noopener noreferrer" className="btn"><ExternalLink className="size-4" />{em ? "Buka di tab baru" : "Buka tautan materi"}</a>
                {em && <span className="text-xs text-muted">Jika pratinjau kosong, pastikan file dibagikan “Siapa saja yang memiliki link”.</span>}
              </div>
            )}
          </article>
          <aside className="space-y-4">
            {siswaId && (
              <form action={toggleSelesai} className="card p-5">
                <input type="hidden" name="pengajaran_id" value={id} />
                <input type="hidden" name="materi_id" value={mid} />
                <p className="mb-3 text-sm text-muted">Sudah membaca/menonton materi ini?</p>
                <SkCheck checked={selesai} label="Sudah selesai" />
              </form>
            )}
            {isGuru && (
              <>
                <section className="card p-5">
                  <h2 className="font-extrabold">{pembaca.length} siswa selesai</h2>
                  <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto text-sm">{pembaca.map((r, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate">{r.nama}</span><span className="shrink-0 text-muted">{fmtDate(r.at, false)}</span></li>)}</ul>
                </section>
                <form action={deleteMateri}>
                  <input type="hidden" name="pengajaran_id" value={id} /><input type="hidden" name="id" value={mid} />
                  <PendingButton className="btn btn-sm btn-danger" confirm="Hapus materi ini?">Hapus materi</PendingButton>
                </form>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
