"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { one, q } from "@/lib/db";
import { createSession, destroySession, homeFor, requireUser, type Role } from "@/lib/auth";
import { str } from "@/lib/util";

export async function login(fd: FormData) {
  const username = str(fd, "username").toLowerCase();
  const password = str(fd, "password");
  if (!username || !password) redirect("/login?err=Isi+username+dan+password");
  const u = await one<{ id: number; password_hash: string; nama: string; role: Role; aktif: boolean }>(
    "select id, password_hash, nama, role, aktif from lms.users where lower(username)=$1",
    [username]
  );
  if (!u || !u.aktif || !(await bcrypt.compare(password, u.password_hash))) {
    redirect("/login?err=Username+atau+password+salah");
  }
  await createSession({ uid: u.id, role: u.role, nama: u.nama, username });
  redirect(homeFor(u.role));
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function changePassword(fd: FormData) {
  const s = await requireUser();
  const lama = str(fd, "lama"), baru = str(fd, "baru"), ulang = str(fd, "ulang");
  if (baru.length < 6) redirect("/akun?err=Password+baru+minimal+6+karakter");
  if (baru !== ulang) redirect("/akun?err=Konfirmasi+password+tidak+sama");
  const u = await one<{ password_hash: string }>("select password_hash from lms.users where id=$1", [s.uid]);
  if (!u || !(await bcrypt.compare(lama, u.password_hash))) redirect("/akun?err=Password+lama+salah");
  await q("update lms.users set password_hash=$1 where id=$2", [await bcrypt.hash(baru, 10), s.uid]);
  redirect("/akun?msg=Password+berhasil+diganti");
}
