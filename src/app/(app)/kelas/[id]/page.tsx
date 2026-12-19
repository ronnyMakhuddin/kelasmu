import Link from "next/link";
import { FileText, ClipboardList, MessageCircle, BarChart3, Users, PlayCircle, Link2, CheckCircle2 } from "lucide-react";
import { loadCourse } from "@/lib/course";
import { q } from "@/lib/db";
import { PageHeader, Flash, Empty, stripFor } from "@/components/ui";
import { SkSubmit, PendingButton } from "@/components/sk";
import { kirimDiskusi, hapusDiskusi } from "../../../actions/kelas";
import { MateriForm, TugasForm } from "@/components/forms";
import { fmtDate, youtubeId, embedFor } from "@/lib/util";

type SP = Promise<{ tab?: string; msg?: string; err?: string }>;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { c } = await loadCourse(Number((await params).id));
  return { title: `${c.mapel} · ${c.kelas}` };
}

export default async function CoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const id = Number((await params).id);
  const { s, c, siswaId, isGuru } = await loadCourse(id);
  const sp = await searchParams;
  const tabs = [
    { key: "materi", label: "Materi", icon: FileText },
    { key: "tugas", label: "Tugas", icon: ClipboardList },
    { key: "diskusi", label: "Diskusi", icon: MessageCircle },
    ...(isGuru ? [{ key: "nilai", label: "Rekap Nilai", icon: BarChart3 }] : []),
    { key: "anggota", label: "Anggota", icon: Users },
  ];
  const tab = tabs.some((t) => t.key === sp.tab) ? sp.tab! : "materi";

  return (
    <>
      <div className={`mb-6 overflow-hidden rounded-2xl border-[2.5px] border-ink ${stripFor(c.id)} shadow-[5px_6px_0_var(--color-shield)]`}>
        <div className={`px-5 py-6 md:px-7 ${stripFor(c.id) === "bg-brand" ? "" : "text-white"}`}>
          <Link href="/kelas" className="text-sm font-bold opacity-80 hover:opacity-100">← Kelas Saya</Link>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">{c.mapel}</h1>
          <div className="mt-1 font-semibold opacity-90">{c.kelas} · {c.guru} · TA {c.tahun_ajaran}</div>
        </div>
      </div>
      <Flash msg={sp.msg} err={sp.err} />
      <nav className="mb-6 flex gap-2 overflow-x-auto pb-1" aria-label="Bagian kelas">
        {tabs.map((t) => (
          <Link key={t.key} href={`/kelas/${id}?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined}
            className={`btn btn-sm shrink-0 ${tab === t.key ? "btn-brand" : "!shadow-none"}`}>
            <t.icon className="size-4" />{t.label}
          </Link>
        ))}
      </nav>
      {tab === "materi" && <MateriTab id={id} isGuru={isGuru} siswaId={siswaId} />}
      {tab === "tugas" && <TugasTab id={id} isGuru={isGuru} siswaId={siswaId} kelasId={c.kelas_id} />}
      {tab === "diskusi" && <DiskusiTab id={id} uid={s.uid} isGuru={isGuru} guruUid={c.guru_user_id} />}
      {tab === "nilai" && isGuru && <NilaiTab id={id} kelasId={c.kelas_id} />}
      {tab === "anggota" && <AnggotaTab kelasId={c.kelas_id} guru={c.guru} />}
    </>
  );
}

async function MateriTab({ id, isGuru, siswaId }: { id: number; isGuru: boolean; siswaId: number | null }) {
  const rows = await q(
    `select mt.id, mt.judul, mt.link, mt.created_at, left(mt.konten, 160) cuplikan,
       exists(select 1 from lms.materi_selesai ms where ms.materi_id=mt.id and ms.siswa_id=$2) selesai,
       (select count(*) from lms.materi_selesai ms where ms.materi_id=mt.id) n_selesai
     from lms.materi mt where mt.pengajaran_id=$1 order by mt.created_at`,
    [id, siswaId ?? 0]
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section className="space-y-3">
        {rows.length === 0 ? <Empty>Belum ada materi.</Empty> : rows.map((m, i) => (
          <Link key={m.id} href={`/kelas/${id}/materi/${m.id}`} className="card card-hover flex items-start gap-4 p-4">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl border-[2.5px] border-ink bg-paper font-extrabold">{i + 1}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold">{m.judul}</span>
                {youtubeId(m.link) ? <PlayCircle className="size-4 text-danger" aria-label="Video" /> : embedFor(m.link) ? <FileText className="size-4 text-leaf" aria-label="Dokumen" /> : m.link ? <Link2 className="size-4 text-muted" aria-label="Tautan" /> : null}
                {m.selesai && <span className="badge text-[#00753a]"><CheckCircle2 className="size-3" />Selesai</span>}
              </div>
              {m.cuplikan && <p className="mt-1 line-clamp-2 text-sm text-muted">{m.cuplikan}</p>}
              <div className="mt-1 text-xs text-muted">{fmtDate(m.created_at, false)}{isGuru && ` · ${m.n_selesai} siswa selesai`}</div>
            </div>
          </Link>
        ))}
      </section>
      {isGuru && <MateriForm pid={id} />}
    </div>
  );
}

async function TugasTab({ id, isGuru, siswaId, kelasId }: { id: number; isGuru: boolean; siswaId: number | null; kelasId: number }) {
  const rows = await q(
    `select t.id, t.judul, t.deadline, t.nilai_maks,
       (select count(*) from lms.pengumpulan pk where pk.tugas_id=t.id) n_kumpul,
       (select count(*) from lms.pengumpulan pk where pk.tugas_id=t.id and pk.nilai is null) n_belum,
       (select row_to_json(x) from (select pk.nilai, pk.submitted_at from lms.pengumpulan pk where pk.tugas_id=t.id and pk.siswa_id=$2) x) saya
     from lms.tugas t where t.pengajaran_id=$1 order by t.created_at desc`,
    [id, siswaId ?? 0]
  );
  const [{ n }] = await q<{ n: string }>("select count(*) n from lms.siswa where kelas_id=$1", [kelasId]);
  const now = Date.now();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section className="space-y-3">
        {rows.length === 0 ? <Empty>Belum ada tugas.</Empty> : rows.map((t) => {
          const lewat = t.deadline && new Date(t.deadline).getTime() < now;
          return (
            <Link key={t.id} href={`/kelas/${id}/tugas/${t.id}`} className="card card-hover block p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="font-extrabold">{t.judul}</div>
                {isGuru ? (
                  <span className="badge text-ink">{t.n_kumpul}/{n} terkumpul{Number(t.n_belum) > 0 && ` · ${t.n_belum} belum dinilai`}</span>
                ) : t.saya ? (
                  t.saya.nilai != null ? <span className="badge text-[#00753a]">Nilai {Number(t.saya.nilai)}/{t.nilai_maks}</span> : <span className="badge text-[#00753a]">Terkumpul</span>
                ) : <span className={`badge ${lewat ? "text-danger" : "text-brand"}`}>{lewat ? "Terlambat" : "Belum dikerjakan"}</span>}
              </div>
              <div className={`mt-1 text-sm ${lewat ? "text-danger" : "text-muted"}`}>{t.deadline ? `Batas: ${fmtDate(t.deadline)}` : "Tanpa batas waktu"} · Nilai maks {t.nilai_maks}</div>
            </Link>
          );
        })}
      </section>
      {isGuru && <TugasForm pid={id} />}
    </div>
  );
}

async function DiskusiTab({ id, uid, isGuru, guruUid }: { id: number; uid: number; isGuru: boolean; guruUid: number }) {
  const rows = await q(
    `select d.id, d.isi, d.created_at, d.user_id, u.nama, u.role from lms.diskusi d join lms.users u on u.id=d.user_id
     where d.pengajaran_id=$1 order by d.created_at desc limit 100`,
    [id]
  );
  return (
    <div className="mx-auto max-w-3xl">
      <form action={kirimDiskusi} className="card mb-6 space-y-3 p-4">
        <input type="hidden" name="pengajaran_id" value={id} />
        <label className="label" htmlFor="ds-isi">Tulis pertanyaan atau tanggapan</label>
        <textarea id="ds-isi" name="isi" className="input !min-h-20" required maxLength={4000} />
        <div className="flex justify-end"><SkSubmit word="shu">Kirim</SkSubmit></div>
      </form>
      {rows.length === 0 ? <Empty>Belum ada diskusi. Mulai bertanya!</Empty> : (
        <ul className="space-y-3">
          {rows.map((d) => (
            <li key={d.id} className={`card p-4 ${d.user_id === guruUid ? "!border-brand" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-extrabold">{d.nama}</span>
                  {d.user_id === guruUid && <span className="badge ml-2 text-brand">Guru</span>}
                  <div className="text-xs text-muted">{fmtDate(d.created_at)}</div>
                </div>
                {(isGuru || d.user_id === uid) && (
                  <form action={hapusDiskusi}><input type="hidden" name="pengajaran_id" value={id} /><input type="hidden" name="id" value={d.id} /><PendingButton className="btn btn-sm btn-danger" confirm="Hapus pesan ini?">Hapus</PendingButton></form>
                )}
              </div>
              <p className="prose-lms mt-2">{d.isi}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

async function NilaiTab({ id, kelasId }: { id: number; kelasId: number }) {
  const tugas = await q<{ id: number; judul: string; nilai_maks: number }>("select id, judul, nilai_maks from lms.tugas where pengajaran_id=$1 order by created_at", [id]);
  const siswa = await q<{ id: number; nama: string }>("select s.id, u.nama from lms.siswa s join lms.users u on u.id=s.user_id where s.kelas_id=$1 order by u.nama", [kelasId]);
  const nilai = await q<{ tugas_id: number; siswa_id: number; nilai: string | null }>(
    "select pk.tugas_id, pk.siswa_id, pk.nilai from lms.pengumpulan pk join lms.tugas t on t.id=pk.tugas_id where t.pengajaran_id=$1", [id]
  );
  const map = new Map(nilai.map((n) => [`${n.tugas_id}:${n.siswa_id}`, n.nilai]));
  if (tugas.length === 0) return <Empty>Belum ada tugas untuk direkap.</Empty>;
  return (
    <section className="card overflow-x-auto p-4">
      <table className="table">
        <thead>
          <tr><th>Siswa</th>{tugas.map((t, i) => <th key={t.id} title={t.judul} className="text-center"><Link href={`/kelas/${id}/tugas/${t.id}`}>T{i + 1}</Link></th>)}<th className="text-right">Rata²</th></tr>
        </thead>
        <tbody>
          {siswa.map((s) => {
            const vals = tugas.map((t) => {
              const k = `${t.id}:${s.id}`;
              return { has: map.has(k), v: map.get(k), max: t.nilai_maks };
            });
            const dinilai = vals.filter((v) => v.v != null);
            const rata = dinilai.length ? Math.round(dinilai.reduce((a, v) => a + (Number(v.v) * 100) / v.max, 0) / dinilai.length) : null;
            return (
              <tr key={s.id}>
                <td className="whitespace-nowrap font-semibold">{s.nama}</td>
                {vals.map((v, i) => <td key={i} className="text-center">{v.v != null ? Number(v.v) : v.has ? <span className="text-brand" title="Terkumpul, belum dinilai">●</span> : <span className="text-shield">–</span>}</td>)}
                <td className="text-right font-extrabold">{rata ?? "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted">Rata-rata dihitung dalam skala 100. <span className="text-brand">●</span> = terkumpul, belum dinilai.</p>
    </section>
  );
}

async function AnggotaTab({ kelasId, guru }: { kelasId: number; guru: string }) {
  const siswa = await q("select u.nama, s.nisn, s.jk from lms.siswa s join lms.users u on u.id=s.user_id where s.kelas_id=$1 and u.aktif order by u.nama", [kelasId]);
  return (
    <section className="card p-5">
      <div className="mb-4 rounded-xl border-2 border-brand bg-brand/10 p-3"><span className="label !mb-0">Guru pengampu</span><div className="font-extrabold">{guru}</div></div>
      <div className="label">{siswa.length} siswa</div>
      <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {siswa.map((s, i) => <li key={i} className="flex items-center gap-2"><span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink text-xs font-extrabold ${s.jk === "P" ? "bg-brand" : "bg-leaf text-white"}`}>{s.nama[0]}</span><span className="truncate">{s.nama}</span></li>)}
      </ul>
    </section>
  );
}
