"use client";

import clsx from "clsx";
import { ExternalLink, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { Card, Chip, Field, inputCls, Page, SectionTitle, Speak } from "@/components/ui";
import { inr, LANGS, useI18n } from "@/lib/i18n";
import { useProfile } from "@/lib/profile";
import { nextDeadline, SCHEMES, type Answers } from "@/lib/schemes";

export default function Schemes() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const locale = LANGS.find((l) => l.code === lang)!.speech;
  const [a, setA] = useState<Answers>({ ownsLand: true, acres: p.landAcres, age: 35, taxPayer: false, govtJob: false });
  const [open, setOpen] = useState<string | null>(null);
  const [loan, setLoan] = useState(100000);
  const [months, setMonths] = useState(12);

  useEffect(() => {
    if (window.location.hash) setOpen(window.location.hash.slice(1));
  }, []);

  const list = SCHEMES.map((s) => ({ s, ok: s.eligible({ ...a, acres: a.acres }) })).sort(
    (x, y) => Number(y.ok === true) - Number(x.ok === true),
  );

  return (
    <Page title={t("Schemes for me")} sub={t("Check what you can get in 30 seconds")}>
      <Card className="space-y-4">
        <div>
          <div className="mb-1 font-semibold">{t("Is the land in your name?")}</div>
          <div className="flex gap-2">
            <Chip active={a.ownsLand} onClick={() => setA({ ...a, ownsLand: true })}>{t("Yes")}</Chip>
            <Chip active={!a.ownsLand} onClick={() => setA({ ...a, ownsLand: false })}>{t("No, I lease / share-crop")}</Chip>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("Land (acres)")}><input type="number" inputMode="decimal" value={a.acres} onChange={(e) => setA({ ...a, acres: Number(e.target.value) })} className={inputCls} /></Field>
          <Field label={t("Your age")}><input type="number" inputMode="numeric" value={a.age} onChange={(e) => setA({ ...a, age: Number(e.target.value) })} className={inputCls} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={a.taxPayer} onClick={() => setA({ ...a, taxPayer: !a.taxPayer })}>{t("I pay income tax")}</Chip>
          <Chip active={a.govtJob} onClick={() => setA({ ...a, govtJob: !a.govtJob })}>{t("Government job / pension in family")}</Chip>
        </div>
      </Card>

      <SectionTitle>{t("{n} schemes you can apply for", { n: list.filter((x) => x.ok === true).length })}</SectionTitle>
      <ul className="space-y-2">
        {list.map(({ s, ok }) => {
          const dl = s.deadline?.map((d) => ({ ...d, ...nextDeadline(d.md) })).sort((x, y) => x.days - y.days)[0];
          const isOpen = open === s.id;
          return (
            <li key={s.id} id={s.id} className="scroll-mt-20">
              <button
                onClick={() => setOpen(isOpen ? null : s.id)}
                className={clsx("flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left", isOpen ? "border-leaf bg-leaf-soft" : "border-line bg-card", ok === false && "opacity-60")}
                aria-expanded={isOpen}
              >
                <span className="text-3xl">{s.icon}</span>
                <span className="flex-1">
                  <span className="block font-bold">{t(s.name)}</span>
                  <span className="block text-[15px] text-ink-2">{t(s.short)}</span>
                  {dl && dl.days <= 60 && <span className="mt-1 inline-block rounded-full bg-mustard px-2 text-xs font-bold num">{t(dl.label)}: {t("{n} days left", { n: dl.days })}</span>}
                </span>
                <span className={clsx("rounded-full px-2 py-0.5 text-xs font-bold", ok === true ? "bg-leaf text-white" : ok === "maybe" ? "bg-mustard-soft text-warn" : "bg-line text-ink-3")}>
                  {ok === true ? t("Eligible") : ok === "maybe" ? t("Maybe") : t("Not eligible")}
                </span>
              </button>
              {isOpen && (
                <Card className="rise mt-2 space-y-3">
                  <div className="flex justify-end"><Speak text={`${t(s.name)}. ${t(s.benefit)} ${t(s.who)} ${t(s.how)}`} /></div>
                  <Row label={t("What you get")}>{t(s.benefit)}</Row>
                  <Row label={t("Who can apply")}>{t(s.who)}</Row>
                  <Row label={t("Documents")}><ul className="list-disc pl-5">{s.docs.map((d) => <li key={d}>{t(d)}</li>)}</ul></Row>
                  <Row label={t("How to apply")}>{t(s.how)}</Row>
                  {dl && <Row label={t("Deadline")}><span className="num">{t(dl.label)}: {dl.date.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}</span> <span className="text-ink-3">({t("dates can differ by state")})</span></Row>}
                  <div className="flex flex-wrap gap-2">
                    <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-leaf px-4 font-semibold text-white">
                      <ExternalLink size={18} /> {t("Official website")}
                    </a>
                    {s.helpline && (
                      <a href={`tel:${s.helpline}`} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-card px-4 font-semibold">
                        <Phone size={18} /> {s.helpline}
                      </a>
                    )}
                  </div>
                  {s.id === "kcc" && (
                    <div className="rounded-xl bg-paper p-3">
                      <div className="mb-2 font-bold">{t("KCC interest calculator")}</div>
                      <div className="grid grid-cols-2 gap-2">
                        <Field label={t("Loan (₹)")}><input type="number" inputMode="numeric" value={loan} onChange={(e) => setLoan(Number(e.target.value))} className={inputCls} /></Field>
                        <Field label={t("Months")}><input type="number" inputMode="numeric" value={months} onChange={(e) => setMonths(Number(e.target.value))} className={inputCls} /></Field>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 num">
                        <div><div className="text-xs text-ink-3">{t("Interest at 7%")}</div><b>{inr(loan * 0.07 * months / 12)}</b></div>
                        <div><div className="text-xs text-ink-3">{t("If repaid on time (4%)")}</div><b className="text-leaf">{inr(loan * 0.04 * months / 12)}</b></div>
                      </div>
                      <p className="mt-1 text-xs text-ink-3">{t("4% applies up to ₹3 lakh when you repay on time. A moneylender at 2% a month would charge {x}.", { x: inr(loan * 0.24 * months / 12) })}</p>
                    </div>
                  )}
                </Card>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-ink-3">{t("Scheme rules change. Always confirm on the official website or at your CSC / agriculture office. Never pay an agent to apply.")}</p>
    </Page>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-sm font-semibold text-ink-3">{label}</div>
      <div className="leading-snug">{children}</div>
    </div>
  );
}
