import { requireUser } from "@/lib/auth";
import { changePassword } from "../../actions/auth";
import { PageHeader, Flash } from "@/components/ui";
import { SkSubmit } from "@/components/sk";

export const metadata = { title: "Akun" };

export default async function AkunPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  const s = await requireUser();
  const sp = await searchParams;
  return (
    <>
      <PageHeader title="Akun Saya" sub={`${s.nama} · ${s.username}`} />
      <Flash {...sp} />
      <form action={changePassword} className="card max-w-md space-y-4 p-6">
        <h2 className="text-lg font-extrabold">Ganti Password</h2>
        <div><label className="label" htmlFor="lama">Password lama</label><input id="lama" name="lama" type="password" className="input" required autoComplete="current-password" /></div>
        <div><label className="label" htmlFor="baru">Password baru</label><input id="baru" name="baru" type="password" className="input" required minLength={6} autoComplete="new-password" /></div>
        <div><label className="label" htmlFor="ulang">Ulangi password baru</label><input id="ulang" name="ulang" type="password" className="input" required minLength={6} autoComplete="new-password" /></div>
        <SkSubmit word="kachi">Simpan Password</SkSubmit>
      </form>
    </>
  );
}
