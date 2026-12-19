import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { myCourses } from "@/lib/course";
import { PageHeader, Empty, CourseCard } from "@/components/ui";

export const metadata = { title: "Kelas Saya" };

export default async function KelasSaya() {
  const s = await requireUser();
  if (s.role === "admin") redirect("/admin/pengajaran");
  const rows = await myCourses(s.uid, s.role);
  return (
    <>
      <PageHeader title="Kelas Saya" sub={`${rows.length} kelas online`} />
      {rows.length === 0 ? <Empty>Belum ada kelas online. Hubungi admin sekolah.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => <CourseCard key={r.id} id={r.id} href={`/kelas/${r.id}`} mapel={r.mapel} kelas={r.kelas} sub={r.sub} />)}
        </div>
      )}
    </>
  );
}
