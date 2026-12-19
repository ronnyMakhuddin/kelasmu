import { Plus } from "lucide-react";
import { SkSubmit } from "./sk";
import { saveMateri, saveTugas } from "@/app/actions/kelas";

export function MateriForm({ pid, m }: { pid: number; m?: { id: number; judul: string; konten: string; link: string | null } }) {
  return (
    <form action={saveMateri} className="card h-fit space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-lg font-extrabold">{m ? "Ubah Materi" : <><Plus className="size-5" />Materi Baru</>}</h2>
      <input type="hidden" name="pengajaran_id" value={pid} />
      {m && <input type="hidden" name="id" value={m.id} />}
      <div><label className="label" htmlFor="mt-judul">Judul</label><input id="mt-judul" name="judul" defaultValue={m?.judul} className="input" required /></div>
      <div><label className="label" htmlFor="mt-konten">Isi materi</label><textarea id="mt-konten" name="konten" defaultValue={m?.konten} className="input min-h-40" placeholder="Ringkasan, langkah, atau penjelasan…" /></div>
      <div><label className="label" htmlFor="mt-link">Tautan (YouTube, Google Drive/Docs/Slides, Canva, PDF)</label><input id="mt-link" name="link" type="url" defaultValue={m?.link ?? ""} className="input" placeholder="https://" /><p className="mt-1 text-xs text-muted">Akan tampil langsung di halaman materi. File Drive harus dibagikan “Siapa saja yang memiliki link”.</p></div>
      <SkSubmit word="pon" block>{m ? "Simpan" : "Terbitkan Materi"}</SkSubmit>
    </form>
  );
}

export function TugasForm({ pid, t }: { pid: number; t?: { id: number; judul: string; instruksi: string; deadlineInput: string; nilai_maks: number } }) {
  return (
    <form action={saveTugas} className="card h-fit space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-lg font-extrabold">{t ? "Ubah Tugas" : <><Plus className="size-5" />Tugas Baru</>}</h2>
      <input type="hidden" name="pengajaran_id" value={pid} />
      {t && <input type="hidden" name="id" value={t.id} />}
      <div><label className="label" htmlFor="tg-judul">Judul</label><input id="tg-judul" name="judul" defaultValue={t?.judul} className="input" required /></div>
      <div><label className="label" htmlFor="tg-ins">Instruksi</label><textarea id="tg-ins" name="instruksi" defaultValue={t?.instruksi} className="input min-h-32" /></div>
      <div className="grid grid-cols-[minmax(0,1fr)_104px] gap-3">
        <div><label className="label" htmlFor="tg-dl">Batas (WIB)</label><input id="tg-dl" name="deadline" type="datetime-local" defaultValue={t?.deadlineInput} className="input" /></div>
        <div><label className="label" htmlFor="tg-max">Nilai maks</label><input id="tg-max" name="nilai_maks" type="number" min={1} max={1000} defaultValue={t?.nilai_maks ?? 100} className="input" /></div>
      </div>
      <SkSubmit word="don" block>{t ? "Simpan" : "Beri Tugas"}</SkSubmit>
    </form>
  );
}

