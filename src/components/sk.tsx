"use client";
import { useFormStatus } from "react-dom";

/** Tombol kirim bergaya Sakuga. Harus diletakkan di dalam <form>. */
export function SkSubmit({ children, word = "don", variant, block }: { children: React.ReactNode; word?: "don" | "pon" | "kachi" | "shu"; variant?: "primary" | "green" | "light"; block?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <sk-submit word={word} variant={variant} busy={pending ? "" : undefined} {...(block ? { block: "" } : {})} className={block ? "block w-full" : "inline-block"}>
      {children}
    </sk-submit>
  );
}

/** Sakelar "Tandai selesai" yang langsung mengirim form-nya. */
export function SkCheck({ checked, label }: { checked: boolean; label: string }) {
  return <sk-check name="selesai" checked={checked ? "" : undefined} label={label} />;
}

/** Tombol biasa dengan status menunggu (untuk aksi kecil). */
export function PendingButton({ children, className = "btn btn-sm", confirm }: { children: React.ReactNode; className?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      aria-busy={pending}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
    >
      {children}
    </button>
  );
}
