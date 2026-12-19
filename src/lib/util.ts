export function str(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}
export function num(fd: FormData, k: string) {
  const v = str(fd, k);
  return v === "" ? null : Number(v);
}
export function fmtDate(d: string | Date | null | undefined, withTime = true) {
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(d));
}
/** Mengubah input datetime-local (dianggap WIB) menjadi ISO */
export function wibToIso(v: string) {
  if (!v) return null;
  return new Date(v + ":00+07:00").toISOString();
}
/** ISO -> nilai untuk input datetime-local dalam WIB */
export function isoToWibInput(d: string | Date | null) {
  if (!d) return "";
  const t = new Date(new Date(d).getTime() + 7 * 3600_000);
  return t.toISOString().slice(0, 16);
}
export function youtubeId(url?: string | null) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
}
export function safeUrl(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
