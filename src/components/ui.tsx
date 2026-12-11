"use client";

import clsx from "clsx";
import { Share2, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import type { Level } from "@/lib/advisories";
import { useI18n } from "@/lib/i18n";
import { useSpeaker } from "@/lib/speech";

export function Page({ title, sub, children, action }: {
  title: string; sub?: string; children: React.ReactNode; action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4 lg:pb-12">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold text-ink">{title}</h1>
          {sub && <p className="mt-0.5 text-ink-2">{sub}</p>}
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx("rounded-2xl border border-line bg-card p-4", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-end justify-between gap-2">
      <h2 className="text-xl font-bold text-ink">{children}</h2>
      {right}
    </div>
  );
}

export const levelStyle: Record<Level, string> = {
  danger: "bg-danger-soft border-danger/30 text-danger",
  warn: "bg-warn-soft border-warn/30 text-warn",
  good: "bg-leaf-soft border-leaf/25 text-leaf",
  info: "bg-sky-soft border-sky/25 text-sky",
};

export function Btn({ className, variant = "primary", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "soft" | "danger";
}) {
  return (
    <button
      className={clsx(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition active:scale-[.98] disabled:opacity-50",
        variant === "primary" && "bg-leaf text-white hover:bg-leaf-2",
        variant === "soft" && "bg-leaf-soft text-leaf hover:bg-[#d4e7d8]",
        variant === "ghost" && "border border-line bg-card text-ink hover:bg-paper",
        variant === "danger" && "bg-danger text-white",
        className,
      )}
      {...rest}
    />
  );
}

export function LinkBtn({ href, className, children, variant = "primary" }: {
  href: string; className?: string; children: React.ReactNode; variant?: "primary" | "soft" | "ghost";
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition active:scale-[.98]",
        variant === "primary" && "bg-leaf text-white hover:bg-leaf-2",
        variant === "soft" && "bg-leaf-soft text-leaf",
        variant === "ghost" && "border border-line bg-card text-ink",
        className,
      )}
    >
      {children}
    </Link>
  );
}

/** Reads text aloud in the selected language. Hidden if the device has no speech engine. */
export function Speak({ text, className, label }: { text: string; className?: string; label?: string }) {
  const { speechLang, t } = useI18n();
  const { speak, stop, speaking, supported } = useSpeaker(speechLang);
  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={() => (speaking ? stop() : speak(text))}
      aria-label={speaking ? t("Stop") : t("Listen")}
      className={clsx(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold",
        speaking ? "bg-danger text-white" : "bg-leaf-soft text-leaf",
        className,
      )}
    >
      {speaking ? <VolumeX size={20} /> : <Volume2 size={20} />}
      {label !== undefined ? label : speaking ? t("Stop") : t("Listen")}
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-ink-3">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full min-h-12 rounded-xl border border-line bg-card px-3 text-ink outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/20";

export function Chip({ active, onClick, children, className }: {
  active?: boolean; onClick?: () => void; children: React.ReactNode; className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-semibold transition",
        active ? "border-leaf bg-leaf text-white" : "border-line bg-card text-ink hover:border-leaf/40",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Stat({ label, value, sub, tone = "ink" }: { label: string; value: React.ReactNode; sub?: string; tone?: "ink" | "leaf" | "danger" | "sky" }) {
  return (
    <div>
      <div className="text-sm text-ink-3">{label}</div>
      <div className={clsx("num text-2xl font-bold", { "text-ink": tone === "ink", "text-leaf": tone === "leaf", "text-danger": tone === "danger", "text-sky": tone === "sky" })}>{value}</div>
      {sub && <div className="text-sm text-ink-2">{sub}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-xl bg-line/60", className)} />;
}

/** Share text via the phone's share sheet (WhatsApp etc.), falling back to a WhatsApp link. */
export function Share({ text, className, label }: { text: string; className?: string; label?: string }) {
  const { t } = useI18n();
  const go = async () => {
    const msg = `${text}\n\n— CropWise: ${typeof location !== "undefined" ? location.origin : ""}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ text: msg });
        return;
      } catch {
        /* user cancelled or not allowed: fall back */
      }
    }
    // no internet: SMS still works on every phone
    if (!navigator.onLine) location.href = `sms:?body=${encodeURIComponent(msg)}`;
    else window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };
  return (
    <button
      type="button"
      onClick={go}
      aria-label={t("Share")}
      className={clsx("inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full bg-[#e7f6ec] px-3 text-sm font-semibold text-[#128c4a]", className)}
    >
      <Share2 size={19} /> {label ?? t("Share")}
    </button>
  );
}
