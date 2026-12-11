"use client";

import clsx from "clsx";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/AppShell";
import { CropAdder, CropList, LandForm, PlacePicker } from "@/components/FarmForms";
import { Btn } from "@/components/ui";
import { LANGS, useI18n } from "@/lib/i18n";
import { saveProfile, useProfile } from "@/lib/profile";

const STEPS = ["lang", "place", "land", "crops"] as const;

export default function Welcome() {
  const { t, lang, setLang } = useI18n();
  const p = useProfile();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const s = STEPS[step];

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else {
      saveProfile({ onboarded: true });
      router.replace("/");
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-16 pt-6">
      <div className="mb-6 flex items-center gap-3">
        <Logo size={44} />
        <div>
          <h1 className="text-2xl font-extrabold text-leaf">CropWise</h1>
          <p className="text-ink-2">{t("Your farm advisor — free, in your language")}</p>
        </div>
      </div>

      <ol className="mb-6 flex gap-1.5" aria-label={t("Steps")}>
        {STEPS.map((x, i) => (
          <li key={x} className={clsx("h-1.5 flex-1 rounded-full", i <= step ? "bg-leaf" : "bg-line")} />
        ))}
      </ol>

      <div key={s} className="rise">
        {s === "lang" && (
          <>
            <h2 className="mb-3 text-2xl font-bold">भाषा चुनें · Choose language</h2>
            <div className="grid grid-cols-2 gap-2">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  lang={l.code}
                  onClick={() => setLang(l.code)}
                  className={clsx(
                    "min-h-16 rounded-2xl border text-xl font-semibold",
                    lang === l.code ? "border-leaf bg-leaf text-white" : "border-line bg-card",
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </>
        )}

        {s === "place" && (
          <>
            <h2 className="mb-1 text-2xl font-bold">{t("Where is your farm?")}</h2>
            <p className="mb-4 text-ink-2">{t("Used only for your local weather and nearest mandis. It stays on your phone.")}</p>
            <PlacePicker />
          </>
        )}

        {s === "land" && (
          <>
            <h2 className="mb-4 text-2xl font-bold">{t("About your land")}</h2>
            <LandForm />
          </>
        )}

        {s === "crops" && (
          <>
            <h2 className="mb-1 text-2xl font-bold">{t("What are you growing?")}</h2>
            <p className="mb-4 text-ink-2">{t("Add each crop with its sowing date. You get a day-by-day plan and alerts for it.")}</p>
            <CropList />
            <div className="mt-4">
              <CropAdder />
            </div>
          </>
        )}
      </div>

      <div className="sticky bottom-0 mt-8 flex gap-2 bg-paper/90 py-3 backdrop-blur">
        {step > 0 && (
          <Btn variant="ghost" onClick={() => setStep(step - 1)}>{t("Back")}</Btn>
        )}
        <Btn
          className="flex-1"
          onClick={next}
          disabled={s === "place" && !p.place}
        >
          {step === STEPS.length - 1 ? (p.crops.length ? t("Start") : t("Skip for now")) : t("Next")} <ChevronRight size={20} />
        </Btn>
      </div>
    </div>
  );
}
