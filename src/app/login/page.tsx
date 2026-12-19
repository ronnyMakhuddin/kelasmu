import Image from "next/image";
import { redirect } from "next/navigation";
import { getSession, homeFor } from "@/lib/auth";
import { login } from "../actions/auth";
import { SkSubmit } from "@/components/sk";
import { Flash } from "@/components/ui";

export const metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const s = await getSession();
  if (s) redirect(homeFor(s.role));
  const { err } = await searchParams;
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden border-r-[2.5px] border-ink bg-brand lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute -right-24 -top-24 size-96 rounded-full border-[2.5px] border-ink bg-[#ffb04f]" aria-hidden />
        <div className="absolute -bottom-32 -left-16 size-80 rounded-full border-[2.5px] border-ink bg-leaf" aria-hidden />
        <div className="relative flex items-center gap-3">
          <Image src="/logo.png" alt="" width={56} height={56} priority />
          <div className="font-extrabold leading-tight">SMK Mamba’ul Ulum<br /><span className="text-sm font-bold">Mojokerto</span></div>
        </div>
        <div className="relative">
          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight">Belajar di mana saja,<br />tetap satu kelas.</h1>
          <p className="mt-4 max-w-md text-lg font-semibold">Materi, tugas, nilai, dan diskusi kelas dalam satu tempat untuk guru dan siswa.</p>
        </div>
        <div className="relative text-sm font-bold">© {new Date().getFullYear()} SMK Mamba’ul Ulum</div>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center">
            <Image src="/logo.png" alt="Logo SMK Mamba’ul Ulum" width={96} height={96} priority />
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight">Kelas<span className="text-brand">MU</span></h2>
            <p className="text-muted">Masuk ke LMS SMK Mamba’ul Ulum</p>
          </div>
          <Flash err={err} />
          <form action={login} className="card space-y-4 p-6">
            <div>
              <label className="label" htmlFor="username">Username / NISN</label>
              <input id="username" name="username" className="input" required autoComplete="username" autoCapitalize="none" placeholder="contoh: 0081185164" />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input id="password" name="password" type="password" className="input" required autoComplete="current-password" />
            </div>
            <SkSubmit word="don" block>Masuk</SkSubmit>
          </form>
          <p className="mt-5 text-center text-sm text-muted">
            Siswa: username NISN, password awal NIS.<br />Guru: akun sama dengan e-Rapor.
          </p>
        </div>
      </section>
    </main>
  );
}
