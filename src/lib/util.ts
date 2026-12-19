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

export type Embed = { kind: "video" | "frame" | "image"; src: string; ratio: "video" | "doc" | "slide" };

/** Ubah tautan materi menjadi sesuatu yang bisa ditampilkan langsung di halaman. */
export function embedFor(url?: string | null): Embed | null {
  const safe = safeUrl(url);
  if (!safe) return null;
  const yt = youtubeId(safe);
  if (yt) return { kind: "video", src: `https://www.youtube-nocookie.com/embed/${yt}`, ratio: "video" };
  const u = new URL(safe);
  const host = u.hostname.replace(/^www\./, "");
  const path = u.pathname;
  if (host === "drive.google.com") {
    const file = path.match(/\/file\/d\/([\w-]+)/)?.[1] || (/^\/(open|uc)$/.test(path) ? u.searchParams.get("id") : null);
    if (file) return { kind: "frame", src: `https://drive.google.com/file/d/${file}/preview`, ratio: "doc" };
    const folder = path.match(/\/folders\/([\w-]+)/)?.[1];
    if (folder) return { kind: "frame", src: `https://drive.google.com/embeddedfolderview?id=${folder}#list`, ratio: "doc" };
  }
  if (host === "docs.google.com") {
    const m = path.match(/^\/(document|presentation|spreadsheets|forms)\/d\/(e\/)?([\w-]+)/);
    if (m) {
      const [, type, e, id] = m;
      // File Office (pptx/docx/xlsx) yang hanya "dibuka dengan" Google Slides/Docs (rtpof=true) tidak bisa
      // memakai /embed atau /preview milik Docs; pratinjau Drive bisa menampilkannya langsung.
      if (!e && type !== "forms" && u.searchParams.get("rtpof") === "true") {
        return { kind: "frame", src: `https://drive.google.com/file/d/${id}/preview`, ratio: type === "presentation" ? "slide" : "doc" };
      }
      if (type === "presentation") return { kind: "frame", src: `https://docs.google.com/presentation/d/${e ?? ""}${id}/embed`, ratio: "slide" };
      if (type === "forms") return { kind: "frame", src: `https://docs.google.com/forms/d/${e ?? ""}${id}/viewform?embedded=true`, ratio: "doc" };
      return { kind: "frame", src: `https://docs.google.com/${type}/d/${e ?? ""}${id}/preview`, ratio: "doc" };
    }
  }
  if (host === "canva.com" && /^\/design\/[\w-]+/.test(path)) {
    const base = path.replace(/\/(edit|view|watch)?\/?$/, "");
    return { kind: "frame", src: `https://www.canva.com${base}/view?embed`, ratio: "slide" };
  }
  if (/\.pdf$/i.test(path)) return { kind: "frame", src: safe, ratio: "doc" };
  if (/\.(png|jpe?g|gif|webp|svg)$/i.test(path)) return { kind: "image", src: safe, ratio: "doc" };
  return null;
}
