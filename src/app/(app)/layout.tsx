import { requireUser } from "@/lib/auth";
import { Nav, type NavItem } from "@/components/nav";
import { logout } from "../actions/auth";

const MENU: Record<string, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Dasbor", icon: "LayoutDashboard" },
    { href: "/admin/guru", label: "Guru", icon: "Users" },
    { href: "/admin/siswa", label: "Siswa", icon: "GraduationCap" },
    { href: "/admin/kelas", label: "Kelas & Jurusan", icon: "School" },
    { href: "/admin/mapel", label: "Mata Pelajaran", icon: "BookOpen" },
    { href: "/admin/pengajaran", label: "Kelas Online", icon: "Link2" },
    { href: "/admin/pengumuman", label: "Pengumuman", icon: "Megaphone" },
  ],
  guru: [
    { href: "/guru", label: "Dasbor", icon: "LayoutDashboard" },
    { href: "/kelas", label: "Kelas Saya", icon: "BookOpen" },
  ],
  siswa: [
    { href: "/siswa", label: "Dasbor", icon: "LayoutDashboard" },
    { href: "/kelas", label: "Kelas Saya", icon: "BookOpen" },
    { href: "/nilai", label: "Nilai Saya", icon: "ClipboardList" },
  ],
};
const ROLE = { admin: "Administrator", guru: "Guru", siswa: "Siswa" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requireUser();
  return (
    <div className="min-h-screen">
      <Nav items={MENU[s.role]} nama={s.nama} role={ROLE[s.role]} logout={logout} />
      <main className="px-4 py-6 md:px-8 md:py-8 lg:ml-[264px]">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
