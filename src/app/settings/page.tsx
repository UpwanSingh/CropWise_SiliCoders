"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CropAdder, CropList, LandForm, PlacePicker } from "@/components/FarmForms";
import { Btn, Card, Page, SectionTitle } from "@/components/ui";
import { LANGS, useI18n } from "@/lib/i18n";
import { emptyProfile, saveProfile, useProfile } from "@/lib/profile";

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const p = useProfile();
  const router = useRouter();
  const [ai, setAi] = useState<{ vision: boolean; provider: string } | null>(null);

  useEffect(() => {
    fetch("/api/ai-status").then((r) => r.json()).then(setAi).catch(() => {});
  }, []);

  return (
    <Page title={t("My farm")} sub={t("Saved only on this phone. No account needed.")}>
      <SectionTitle>{t("Language")}</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {LANGS.map((l) => (
          <button key={l.code} lang={l.code} onClick={() => setLang(l.code)} className={`min-h-12 rounded-xl border font-semibold ${lang === l.code ? "border-leaf bg-leaf text-white" : "border-line bg-card"}`}>
            {l.label}
          </button>
        ))}
      </div>

      <SectionTitle>{t("Farm location")}</SectionTitle>
      <Card><PlacePicker /></Card>

      <SectionTitle>{t("Land & soil")}</SectionTitle>
      <Card><LandForm /></Card>

      <SectionTitle>{t("Crops")}</SectionTitle>
      <CropList />
      <Card className="mt-3"><CropAdder /></Card>

      {!p.onboarded && p.place && (
        <Btn className="mt-6 w-full" onClick={() => { saveProfile({ onboarded: true }); router.push("/"); }}>{t("Done")}</Btn>
      )}

      <SectionTitle>{t("About this app")}</SectionTitle>
      <Card className="space-y-2 text-[15px] text-ink-2">
        <p>{t("Photo diagnosis")}: <b className={ai?.vision ? "text-leaf" : "text-warn"}>{ai ? (ai.vision ? t("On") : t("Off — use symptom checker")) : "…"}</b></p>
        <p>{t("Voice & chat assistant")}: <b className="text-leaf">{t("On")}</b></p>
        <p>{t("Your data stays on this phone. Questions you ask are sent to an AI service to get an answer; do not type Aadhaar or bank numbers.")}</p>
      </Card>

      <Btn
        variant="ghost"
        className="mt-6 w-full !text-danger"
        onClick={() => {
          if (confirm(t("Delete all farm data from this phone?"))) {
            saveProfile(emptyProfile);
            localStorage.removeItem("cw.weather.v1");
            router.replace("/welcome");
          }
        }}
      >
        {t("Delete my data")}
      </Btn>
    </Page>
  );
}
