"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Menu, X, LayoutDashboard, Users, GraduationCap, BookOpen, School, Megaphone, Link2, ClipboardList, UserCog, LogOut } from "lucide-react";

const ICONS = { LayoutDashboard, Users, GraduationCap, BookOpen, School, Megaphone, Link2, ClipboardList, UserCog };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

export function Nav({ items, nama, role, logout }: { items: NavItem[]; nama: string; role: string; logout: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  const isActive = (href: string) => (href === "/admin" || href === "/guru" || href === "/siswa" ? path === href : path.startsWith(href));

  const body = (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-3 px-5 py-5">
        <Image src="/logo.png" alt="Logo SMK Mamba’ul Ulum" width={44} height={44} priority />
        <div className="leading-tight">
          <div className="text-lg font-extrabold tracking-tight">Kelas<span className="text-brand">MU</span></div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted">SMK Mamba’ul Ulum</div>
        </div>
      </Link>
      <nav className="flex-1 space-y-1 px-3" aria-label="Menu utama">
        {items.map((it) => {
          const Icon = ICONS[it.icon];
          const active = isActive(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 font-bold transition-colors ${active ? "border-ink bg-brand shadow-[3px_3px_0_var(--color-ink)]" : "border-transparent text-ink/80 hover:bg-white"}`}
            >
              <Icon className="size-5" />
              {it.label}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-xl border-2 border-ink bg-white p-3">
        <div className="truncate text-sm font-extrabold">{nama}</div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted">{role}</div>
        <div className="mt-3 flex gap-2">
          <Link href="/akun" className="btn btn-sm flex-1"><UserCog className="size-4" />Akun</Link>
          <form action={logout} className="flex-1">
            <button className="btn btn-sm w-full" type="submit"><LogOut className="size-4" />Keluar</button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-[264px] border-r-[2.5px] border-ink bg-paper lg:block">{body}</aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b-[2.5px] border-ink bg-paper/95 px-4 py-2 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="" width={34} height={34} />
          <span className="font-extrabold">Kelas<span className="text-brand">MU</span></span>
        </Link>
        <button className="btn btn-sm" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
          <Menu className="size-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-ink/40" aria-label="Tutup menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r-[2.5px] border-ink bg-paper">
            <button className="btn btn-sm absolute right-3 top-5" onClick={() => setOpen(false)} aria-label="Tutup menu"><X className="size-4" /></button>
            {body}
          </div>
        </div>
      )}
    </>
  );
}
