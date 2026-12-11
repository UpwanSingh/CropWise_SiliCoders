"use client";

import clsx from "clsx";
import {
  Calculator, CloudSun, NotebookPen, PawPrint, ShieldCheck, House, IndianRupee, Landmark, LayoutGrid, MapPin, Mic, Phone, Sprout, Stethoscope,
  WifiOff, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { L, LANGS, useI18n } from "@/lib/i18n";
import { useHydrated, useProfile } from "@/lib/profile";
import { useWeather } from "./Providers";

const NAV = [
  { href: "/", label: L("Today"), Icon: House },
  { href: "/doctor", label: L("Crop doctor"), Icon: Stethoscope },
  { href: "/mandi", label: L("Mandi"), Icon: IndianRupee },
  { href: "/ask", label: L("Ask"), Icon: Mic },
  { href: "/more", label: L("More"), Icon: LayoutGrid },
];

const SIDE_EXTRA = [
  { href: "/crops", label: L("My crops"), Icon: Sprout },
  { href: "/weather", label: L("Weather"), Icon: CloudSun },
  { href: "/tools", label: L("Calculators"), Icon: Calculator },
  { href: "/diary", label: L("Farm diary"), Icon: NotebookPen },
  { href: "/animals", label: L("My animals"), Icon: PawPrint },
  { href: "/claim", label: L("Crop damaged?"), Icon: ShieldCheck },
  { href: "/schemes", label: L("Schemes"), Icon: Landmark },
  { href: "/help", label: L("Helplines"), Icon: Phone },
];

const OPEN = ["/welcome", "/settings", "/~offline", "/about"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t, lang } = useI18n();
  const p = useProfile();
  const hydrated = useHydrated();
  const path = usePathname();
  const router = useRouter();
  const { online } = useWeather();
  const [langOpen, setLangOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !p.onboarded && !OPEN.some((o) => path.startsWith(o))) router.replace("/welcome");
  }, [hydrated, p.onboarded, path, router]);

  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const bare = path.startsWith("/welcome");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
          <Link href="/" className="flex items-center gap-2" aria-label="CropWise home">
            <Logo />
            <span className="font-display text-xl font-extrabold tracking-tight text-leaf">CropWise</span>
          </Link>
          <div className="flex-1" />
          {!online && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-sm font-semibold text-warn">
              <WifiOff size={16} /> {t("Offline")}
            </span>
          )}
          {p.place && !bare && (
            <Link href="/settings" className="hidden max-w-40 items-center gap-1 truncate rounded-full px-2 py-1 text-sm text-ink-2 hover:bg-card sm:inline-flex">
              <MapPin size={16} className="shrink-0" /> <span className="truncate">{p.place.label}</span>
            </Link>
          )}
          <button
            onClick={() => setLangOpen(true)}
            className="inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-card px-3 font-semibold text-ink"
            aria-label={t("Change language")}
          >
            <span aria-hidden className="text-lg leading-none">अ</span>
            <span className="text-sm">{LANGS.find((l) => l.code === lang)?.label}</span>
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1">
        {!bare && (
          <nav className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line px-3 py-4 lg:flex" aria-label="Main">
            {[...NAV.slice(0, 4), ...SIDE_EXTRA].map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold",
                  active(href) ? "bg-leaf text-white" : "text-ink-2 hover:bg-card hover:text-ink",
                )}
              >
                <Icon size={22} /> {t(label)}
              </Link>
            ))}
            <div className="mt-auto rounded-xl bg-leaf-soft p-3 text-sm text-leaf">
              <div className="font-bold">{t("Kisan Call Centre")}</div>
              <a href="tel:18001801551" className="num text-lg font-bold underline">1800-180-1551</a>
              <div className="text-ink-2">{t("Free · 6 am–10 pm")}</div>
            </div>
          </nav>
        )}
        <main className="min-w-0 flex-1">
          {hydrated ? children : (
            <div className="mx-auto max-w-3xl space-y-3 p-4" aria-busy="true">
              <div className="h-44 animate-pulse rounded-3xl bg-leaf/80" />
              <div className="h-16 animate-pulse rounded-2xl bg-line/60" />
              <div className="h-16 animate-pulse rounded-2xl bg-line/60" />
            </div>
          )}
        </main>
      </div>

      {!bare && (
        <nav
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
          aria-label="Main"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {NAV.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "flex min-h-16 flex-col items-center justify-center gap-0.5 text-[12.5px] font-semibold leading-tight",
                  active(href) ? "text-leaf" : "text-ink-3",
                )}
              >
                <span className={clsx("rounded-full px-4 py-1", active(href) && "bg-leaf-soft")}>
                  <Icon size={24} strokeWidth={active(href) ? 2.4 : 2} />
                </span>
                <span className="max-w-full truncate px-1">{t(label)}</span>
              </Link>
            ))}
          </div>
        </nav>
      )}

      {langOpen && <LangSheet onClose={() => setLangOpen(false)} />}
    </div>
  );
}

export function LangSheet({ onClose }: { onClose: () => void }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("Choose language")}
        className="rise w-full max-w-md rounded-t-3xl bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">{t("Choose language")}</h2>
          <button onClick={onClose} className="min-h-11 min-w-11 rounded-full hover:bg-paper" aria-label={t("Close")}>
            <X className="mx-auto" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => {
                setLang(l.code);
                onClose();
              }}
              lang={l.code}
              className={clsx(
                "min-h-14 rounded-xl border text-lg font-semibold",
                l.code === lang ? "border-leaf bg-leaf text-white" : "border-line bg-paper text-ink hover:border-leaf/40",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#1c5a39" />
      <path d="M16 25V13" stroke="#f2b705" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M16 17c-4.5 0-7-2.6-7-7 4.5 0 7 2.6 7 7Z" fill="#9fd3a9" />
      <path d="M16 14c4.5 0 7-2.6 7-7-4.5 0-7 2.6-7 7Z" fill="#f2b705" />
      <path d="M8 25h16" stroke="#9fd3a9" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
