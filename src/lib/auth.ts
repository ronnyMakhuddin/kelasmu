import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one } from "./db";

export type Role = "admin" | "guru" | "siswa";
export type Session = { uid: number; role: Role; nama: string; username: string };

const COOKIE = "lms_session";

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET belum diatur di environment");
    return new TextEncoder().encode("dev-only-secret-ganti-di-production");
  }
  return new TextEncoder().encode(s);
}

export async function createSession(s: Session) {
  const token = await new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return { uid: Number(payload.uid), role: payload.role as Role, nama: String(payload.nama), username: String(payload.username) };
  } catch {
    return null;
  }
}

export async function requireUser(...roles: Role[]): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (roles.length && !roles.includes(s.role)) redirect("/");
  return s;
}

export async function guruId(uid: number) {
  return (await one<{ id: number }>("select id from lms.guru where user_id=$1", [uid]))?.id ?? null;
}

export async function siswaOf(uid: number) {
  return one<{ id: number; kelas_id: number | null }>("select id, kelas_id from lms.siswa where user_id=$1", [uid]);
}

/** Memastikan user boleh membuka satu kelas online (pengajaran). */
export async function canAccessPengajaran(s: Session, pid: number) {
  if (s.role === "admin") return true;
  if (s.role === "guru") {
    return !!(await one("select 1 from lms.pengajaran p join lms.guru g on g.id=p.guru_id where p.id=$1 and g.user_id=$2", [pid, s.uid]));
  }
  return !!(await one("select 1 from lms.pengajaran p join lms.siswa s on s.kelas_id=p.kelas_id where p.id=$1 and s.user_id=$2", [pid, s.uid]));
}

export function homeFor(role: Role) {
  return role === "admin" ? "/admin" : role === "guru" ? "/guru" : "/siswa";
}
