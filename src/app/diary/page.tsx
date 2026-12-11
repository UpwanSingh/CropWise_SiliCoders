"use client";

import clsx from "clsx";
import { Plus, Trash } from "lucide-react";
import { useMemo, useState } from "react";
import { Btn, Card, Chip, Field, inputCls, Page, SectionTitle, Share } from "@/components/ui";
import { cropById } from "@/lib/crops";
import { inr, L, LANGS, useI18n } from "@/lib/i18n";
import { saveProfile, todayISO, uid, useProfile, type DiaryEntry } from "@/lib/profile";

const EXPENSE = [
  { id: "seed", icon: "🌱", label: L("Seed") },
  { id: "fertilizer", icon: "🧪", label: L("Fertilizer") },
  { id: "pesticide", icon: "🧴", label: L("Pesticides") },
  { id: "labour", icon: "🧑‍🌾", label: L("Labour") },
  { id: "diesel", icon: "⛽", label: L("Diesel / electricity") },
  { id: "machine", icon: "🚜", label: L("Tractor / machine hire") },
  { id: "rent", icon: "📜", label: L("Land rent") },
  { id: "transport", icon: "🚚", label: L("Transport to mandi") },
  { id: "other", icon: "➕", label: L("Other") },
];
const INCOME = [
  { id: "sale", icon: "💰", label: L("Crop sale") },
  { id: "byproduct", icon: "🌾", label: L("Straw / fodder sale") },
  { id: "subsidy", icon: "🏛️", label: L("Subsidy / insurance money") },
  { id: "otherin", icon: "➕", label: L("Other income") },
];

export default function Diary() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const locale = LANGS.find((l) => l.code === lang)!.speech;
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [cat, setCat] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [qty, setQty] = useState("");
  const [fieldId, setFieldId] = useState<string | undefined>(p.crops[0]?.id);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const cats = kind === "expense" ? EXPENSE : INCOME;
  const catOf = (id: string) => [...EXPENSE, ...INCOME].find((c) => c.id === id);

  const add = () => {
    const a = Number(amount);
    if (!cat || !a) return;
    const e: DiaryEntry = { id: uid(), date, kind, category: cat, amount: a, fieldId, qty: qty ? Number(qty) : undefined, note: note || undefined };
    saveProfile((pp) => ({ diary: [e, ...pp.diary] }));
    setAmount(""); setQty(""); setNote(""); setCat(null);
  };

  const perField = useMemo(() => {
    const groups = new Map<string, { spent: number; earned: number; soldQ: number }>();
    for (const e of p.diary) {
      const k = e.fieldId ?? "farm";
      const g = groups.get(k) ?? { spent: 0, earned: 0, soldQ: 0 };
      if (e.kind === "expense") g.spent += e.amount;
      else { g.earned += e.amount; if (e.category === "sale") g.soldQ += e.qty ?? 0; }
      groups.set(k, g);
    }
    return groups;
  }, [p.diary]);

  const total = [...perField.values()].reduce((a, g) => ({ spent: a.spent + g.spent, earned: a.earned + g.earned }), { spent: 0, earned: 0 });
  const label = (k: string) => {
    if (k === "farm") return t("Whole farm");
    const f = p.crops.find((x) => x.id === k);
    const c = f && cropById(f.cropId);
    return c ? `${c.icon} ${t(c.name)}` : t("Old crop");
  };
  const report = [
    t("Farm account"),
    ...[...perField.entries()].map(([k, g]) => `${label(k)}: ${t("Spent")} ${inr(g.spent)}, ${t("Earned")} ${inr(g.earned)}, ${t("Profit")} ${inr(g.earned - g.spent)}`),
    `${t("Total profit")}: ${inr(total.earned - total.spent)}`,
  ].join("\n");

  return (
    <Page title={t("Farm diary")} sub={t("Write every rupee spent and earned — know your real profit")}>
      <Card className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-line/60 p-1">
          {(["expense", "income"] as const).map((k) => (
            <button key={k} onClick={() => { setKind(k); setCat(null); }}
              className={clsx("min-h-11 rounded-xl font-semibold", kind === k ? (k === "expense" ? "bg-card text-danger shadow-sm" : "bg-card text-leaf shadow-sm") : "text-ink-2")}>
              {k === "expense" ? `➖ ${t("Spent")}` : `➕ ${t("Earned")}`}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {cats.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)}
              className={clsx("flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl border p-1 text-center text-[13px] font-semibold leading-tight", cat === c.id ? "border-leaf bg-leaf-soft text-leaf" : "border-line bg-card")}>
              <span className="text-xl">{c.icon}</span>{t(c.label)}
            </button>
          ))}
        </div>
        {cat && (
          <div className="rise space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("Amount (₹)")}>
                <input autoFocus type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} placeholder="0" />
              </Field>
              {cat === "sale" ? (
                <Field label={t("Quantity sold (quintal)")}>
                  <input type="number" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} className={inputCls} />
                </Field>
              ) : (
                <Field label={t("Date")}>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
                </Field>
              )}
            </div>
            {p.crops.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {p.crops.map((f) => {
                  const c = cropById(f.cropId);
                  return <Chip key={f.id} active={fieldId === f.id} onClick={() => setFieldId(f.id)}>{c?.icon} {t(c?.name ?? "")}</Chip>;
                })}
                <Chip active={!fieldId} onClick={() => setFieldId(undefined)}>{t("Whole farm")}</Chip>
              </div>
            )}
            <input value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder={t("Note (optional)")} />
            <Btn onClick={add} disabled={!Number(amount)} className="w-full"><Plus size={20} /> {t("Save")}</Btn>
          </div>
        )}
      </Card>

      {p.diary.length > 0 && (
        <>
          <SectionTitle right={<Share text={report} />}>{t("Profit by crop")}</SectionTitle>
          <div className="space-y-2">
            {[...perField.entries()].map(([k, g]) => {
              const f = p.crops.find((x) => x.id === k);
              const profit = g.earned - g.spent;
              return (
                <Card key={k} className="!p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{label(k)}</span>
                    <span className={clsx("num text-xl font-extrabold", profit >= 0 ? "text-leaf" : "text-danger")}>{inr(profit)}</span>
                  </div>
                  <div className="mt-1 grid grid-cols-3 gap-2 text-sm num">
                    <span className="text-danger">− {inr(g.spent)}</span>
                    <span className="text-leaf">+ {inr(g.earned)}</span>
                    <span className="text-ink-3">{f ? `${inr(g.spent / f.acres)}/${t("acre")}` : ""}</span>
                  </div>
                  {g.soldQ > 0 && <div className="mt-1 text-sm text-ink-2 num">{t("Average sale price: {p}/q", { p: inr(g.earned / g.soldQ) })}</div>}
                </Card>
              );
            })}
          </div>

          <SectionTitle>{t("All entries")}</SectionTitle>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
            {p.diary.map((e) => {
              const c = catOf(e.category);
              return (
                <li key={e.id} className="flex items-center gap-3 p-3">
                  <span className="text-xl">{c?.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{t(c?.label ?? e.category)}{e.qty ? ` · ${e.qty} q` : ""}</div>
                    <div className="truncate text-sm text-ink-3">{new Date(e.date + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short" })} · {label(e.fieldId ?? "farm")}{e.note ? ` · ${e.note}` : ""}</div>
                  </div>
                  <span className={clsx("num font-bold", e.kind === "expense" ? "text-danger" : "text-leaf")}>{e.kind === "expense" ? "−" : "+"}{inr(e.amount)}</span>
                  <button onClick={() => saveProfile((pp) => ({ diary: pp.diary.filter((x) => x.id !== e.id) }))} className="min-h-11 min-w-11 text-ink-3" aria-label={t("Remove")}>
                    <Trash size={16} className="mx-auto" />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-ink-3">{t("Saved only on this phone. Show this to the bank when you apply for a Kisan Credit Card.")}</p>
        </>
      )}
    </Page>
  );
}
