import "server-only";
import { notFound, redirect } from "next/navigation";
import { one, q } from "./db";
import { canAccessPengajaran, requireUser, siswaOf, type Session } from "./auth";

export type Course = { id: number; mapel: string; kode: string; kelas: string; kelas_id: number; guru: string; guru_user_id: number; tahun_ajaran: string };

export async function loadCourse(id: number): Promise<{ s: Session; c: Course; siswaId: number | null; isGuru: boolean }> {
  const s = await requireUser();
  if (!Number.isInteger(id)) notFound();
  const c = await one<Course>(
    `select p.id, m.nama mapel, m.kode, k.nama kelas, k.id kelas_id, u.nama guru, u.id guru_user_id, p.tahun_ajaran
     from lms.pengajaran p join lms.mapel m on m.id=p.mapel_id join lms.kelas k on k.id=p.kelas_id
     join lms.guru g on g.id=p.guru_id join lms.users u on u.id=g.user_id where p.id=$1`,
    [id]
  );
  if (!c) notFound();
  if (!(await canAccessPengajaran(s, id))) redirect("/kelas");
  const siswaId = s.role === "siswa" ? (await siswaOf(s.uid))?.id ?? null : null;
  return { s, c, siswaId, isGuru: s.role === "admin" || c.guru_user_id === s.uid };
}

export async function myCourses(uid: number, role: string) {
  type Row = { id: number; mapel: string; kelas: string; sub: string };
  return role === "guru"
    ? q<Row>(`select p.id, m.nama mapel, k.nama kelas, (select count(*) from lms.siswa s where s.kelas_id=k.id)||' siswa' sub
         from lms.pengajaran p join lms.mapel m on m.id=p.mapel_id join lms.kelas k on k.id=p.kelas_id join lms.guru g on g.id=p.guru_id
         where g.user_id=$1 order by k.tingkat, k.nama, m.nama`, [uid])
    : q<Row>(`select p.id, m.nama mapel, k.nama kelas, u.nama sub
         from lms.pengajaran p join lms.mapel m on m.id=p.mapel_id join lms.kelas k on k.id=p.kelas_id
         join lms.guru g on g.id=p.guru_id join lms.users u on u.id=g.user_id
         join lms.siswa s on s.kelas_id=p.kelas_id where s.user_id=$1 order by m.nama`, [uid]);
}
