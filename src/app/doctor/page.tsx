"use client";

import clsx from "clsx";
import { Camera, ImagePlus, Phone, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProblemDetail } from "@/components/ProblemDetail";
import { Btn, Card, Chip, Page, SectionTitle, Speak } from "@/components/ui";
import { CROPS, cropById } from "@/lib/crops";
import { PROBLEMS, problemsFor, rankBySymptoms, SYMPTOMS, type Symptom } from "@/lib/diseases";
import { useI18n } from "@/lib/i18n";
import { listPhotos, putPhoto, deletePhoto, type Photo } from "@/lib/photos";
import { uid, useProfile } from "@/lib/profile";

type Dx = {
  isPlant: boolean; photoProblem: string | null; cropSeen: string; healthy: boolean;
  diagnoses: { name: string; kbId: string | null; kind: string; confidence: number; evidence: string }[];
  severity: "none" | "low" | "medium" | "high";
  doNow: string[]; chemical: { product: string; dose: string }[]; prevent: string[]; seeExpert: boolean;
};

/** resize to ≤1024px JPEG (~150–300 KB) so it uploads on 2G/3G and fits serverless limits */
async function compress(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

export default function Doctor() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const [cropId, setCropId] = useState<string>("");
  const [mode, setMode] = useState<"photo" | "symptoms">("photo");
  const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dx, setDx] = useState<Dx | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [picked, setPicked] = useState<Symptom[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("problem");
    if (q && PROBLEMS.some((x) => x.id === q)) {
      const pr = PROBLEMS.find((x) => x.id === q)!;
      setCropId(pr.crops.find((c) => p.crops.some((f) => f.cropId === c)) ?? pr.crops[0]);
      setMode("symptoms");
      setOpen(q);
    } else if (!cropId && p.crops[0]) setCropId(p.crops[0].cropId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.crops.length]);

  // photos taken without network wait here and are checked when the phone is back online
  const [queue, setQueue] = useState<Photo[]>([]);
  const loadQueue = useCallback(() => listPhotos("dx").then(setQueue), []);
  const runQueue = useCallback(async () => {
    const pending = (await listPhotos("dx")).filter((x) => !x.result);
    for (const ph of pending) {
      if (!navigator.onLine) break;
      try {
        const r = await fetch("/api/diagnose", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ image: ph.data, cropId: ph.ref, lang }),
        });
        if (r.status === 503) break; // photo AI not available: keep waiting
        if (r.ok) await putPhoto({ ...ph, result: await r.json() });
      } catch {
        break;
      }
    }
    loadQueue();
  }, [lang, loadQueue]);
  useEffect(() => {
    runQueue();
    window.addEventListener("online", runQueue);
    return () => window.removeEventListener("online", runQueue);
  }, [runQueue]);

  const onFile = async (f?: File) => {
    if (!f) return;
    setErr(null);
    setDx(null);
    const data = await compress(f);
    setImg(data);
    if (!navigator.onLine) {
      await putPhoto({ id: uid(), kind: "dx", data, at: Date.now(), ref: cropId });
      loadQueue();
      setErr(t("No network. Photo saved — it will be checked automatically when you are online. Meanwhile tap the symptoms you see."));
      setMode("symptoms");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: data, cropId, lang }),
      });
      if (r.status === 503) {
        setErr(t("Photo diagnosis is not switched on yet. Tap the symptoms you see instead — it works offline."));
        setMode("symptoms");
      } else if (r.status === 429) {
        setErr(t("The free AI is busy. Please wait 45 seconds and ask again."));
      } else if (!r.ok) {
        setErr(t("Could not check the photo. Check your internet and try again, or use symptoms."));
      } else setDx(await r.json());
    } catch {
      setErr(t("You are offline. Use the symptom checker below — it works without internet."));
      setMode("symptoms");
    }
    setBusy(false);
  };

  const ranked = cropId ? rankBySymptoms(cropId, picked) : [];
  const crop = cropById(cropId);
  const myCrops = p.crops.map((f) => f.cropId);
  const cropOptions = [...CROPS].sort((a, b) => Number(myCrops.includes(b.id)) - Number(myCrops.includes(a.id)));

  return (
    <Page title={t("Crop doctor")} sub={t("Find what is wrong and how to treat it safely")}>
      <div className="mb-2 font-semibold">{t("Which crop is sick?")}</div>
      <div className="scroll-x -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {cropOptions.map((c) => (
          <Chip key={c.id} active={cropId === c.id} onClick={() => { setCropId(c.id); setPicked([]); setOpen(null); }}>
            <span>{c.icon}</span> {t(c.name)}
          </Chip>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-line/60 p-1" role="tablist">
        {(["photo", "symptoms"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={clsx("min-h-11 rounded-xl font-semibold", mode === m ? "bg-card text-leaf shadow-sm" : "text-ink-2")}
          >
            {m === "photo" ? `📷 ${t("Photo")}` : `👆 ${t("Symptoms")}`}
          </button>
        ))}
      </div>

      {mode === "photo" && (
        <>
          <Card className="space-y-3">
            <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            <input ref={gal} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt={t("Your photo")} className="max-h-80 w-full rounded-xl object-contain bg-paper" />
            ) : (
              <div className="rounded-xl border-2 border-dashed border-line p-5 text-center text-ink-2">
                <div className="text-5xl">🍃</div>
                <ul className="mt-2 space-y-1 text-left text-[15px]">
                  <li>✓ {t("Hold the phone 20–30 cm from one sick leaf")}</li>
                  <li>✓ {t("Daylight, no shadow, leaf in focus")}</li>
                  <li>✓ {t("Also photograph the underside if you see insects")}</li>
                </ul>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Btn onClick={() => cam.current?.click()} disabled={busy}><Camera size={20} /> {t("Take photo")}</Btn>
              <Btn variant="ghost" onClick={() => gal.current?.click()} disabled={busy}><ImagePlus size={20} /> {t("From gallery")}</Btn>
            </div>
            {busy && <p className="flex items-center gap-2 font-semibold text-leaf"><RefreshCw className="animate-spin" size={18} /> {t("Checking your plant…")}</p>}
            {err && <p className="rounded-xl bg-warn-soft p-3 text-warn">{err}</p>}
          </Card>

          {dx && <Diagnosis dx={dx} onOpen={(id) => { setOpen(id); setMode("symptoms"); }} />}

          {queue.length > 0 && (
            <>
              <SectionTitle>{t("Saved photos")}</SectionTitle>
              <ul className="space-y-2">
                {queue.map((ph) => (
                  <li key={ph.id} className="flex items-center gap-3 rounded-xl border border-line bg-card p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ph.data} alt="" className="h-14 w-14 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1 text-[15px]">
                      {ph.result ? (
                        <button className="text-left font-semibold text-leaf underline" onClick={() => { setImg(ph.data); setDx(ph.result as Dx); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                          {(ph.result as Dx).healthy ? t("Looks healthy") : (ph.result as Dx).diagnoses[0]?.name} — {t("see result")}
                        </button>
                      ) : (
                        <span className="text-ink-2">⏳ {t("Waiting for network to check")}</span>
                      )}
                      <div className="text-xs text-ink-3">{new Date(ph.at).toLocaleString()}</div>
                    </div>
                    <button onClick={() => deletePhoto(ph.id).then(loadQueue)} className="min-h-11 min-w-11 text-ink-3" aria-label={t("Remove")}>✕</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {mode === "symptoms" && crop && (
        <>
          {err && <p className="mb-3 rounded-xl bg-warn-soft p-3 text-warn">{err}</p>}
          <div className="mb-2 font-semibold">{t("What do you see? Tap all that match.")}</div>
          <div className="grid grid-cols-2 gap-2">
            {SYMPTOMS.filter((s) => problemsFor(cropId).some((pr) => pr.symptoms.includes(s.id))).map((s) => {
              const on = picked.includes(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => setPicked(on ? picked.filter((x) => x !== s.id) : [...picked, s.id])}
                  aria-pressed={on}
                  className={clsx("flex min-h-14 items-center gap-2 rounded-xl border px-3 text-left font-semibold leading-tight", on ? "border-leaf bg-leaf-soft text-leaf" : "border-line bg-card")}
                >
                  <span className="text-xl">{s.icon}</span> {t(s.label)}
                </button>
              );
            })}
          </div>

          <SectionTitle>{picked.length ? t("Most likely") : t("Common problems in {crop}", { crop: t(crop.name) })}</SectionTitle>
          <ul className="space-y-2">
            {(picked.length ? ranked.map((r) => r.p) : problemsFor(cropId)).slice(0, 8).map((pr, i) => (
              <li key={pr.id}>
                <button
                  onClick={() => setOpen(open === pr.id ? null : pr.id)}
                  className={clsx("flex w-full items-center gap-3 rounded-xl border p-3 text-left", open === pr.id ? "border-leaf bg-leaf-soft" : "border-line bg-card")}
                >
                  {picked.length > 0 && i === 0 && <span className="rounded-full bg-mustard px-2 text-xs font-bold">{t("Best match")}</span>}
                  <span className="flex-1 font-semibold">{t(pr.name)}</span>
                  <span className="text-ink-3">{open === pr.id ? "−" : "+"}</span>
                </button>
                {open === pr.id && <div className="mt-2"><ProblemDetail p={pr} /></div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}

function Diagnosis({ dx, onOpen }: { dx: Dx; onOpen: (id: string) => void }) {
  const { t } = useI18n();
  if (!dx.isPlant) return <Card className="mt-4">{t("This does not look like a crop photo. Please photograph a leaf, stem or fruit.")}</Card>;
  const sev = { none: "bg-leaf-soft text-leaf", low: "bg-leaf-soft text-leaf", medium: "bg-warn-soft text-warn", high: "bg-danger-soft text-danger" }[dx.severity];
  const speech = [
    dx.healthy ? t("Your plant looks healthy.") : dx.diagnoses.map((d) => `${d.name}. ${d.evidence}`).join(". "),
    ...dx.doNow, ...dx.chemical.map((c) => `${c.product}, ${c.dose}`),
  ].join(". ");
  return (
    <Card className="rise mt-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm text-ink-3">{dx.cropSeen}</div>
          <h3 className="text-2xl font-bold">{dx.healthy ? t("Looks healthy") : dx.diagnoses[0]?.name}</h3>
          <span className={clsx("mt-1 inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold", sev)}>
            {t("Severity")}: {t({ none: "None", low: "Low", medium: "Medium", high: "High" }[dx.severity])}
          </span>
        </div>
        <Speak text={speech} />
      </div>
      {dx.photoProblem && <p className="rounded-xl bg-warn-soft p-3 text-warn">📷 {dx.photoProblem}</p>}
      {!dx.healthy && (
        <ul className="space-y-2">
          {dx.diagnoses.map((d) => (
            <li key={d.name} className="rounded-xl bg-paper p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{d.name}</span>
                <span className="num text-sm font-bold text-ink-2">{Math.round(d.confidence * 100)}%</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-leaf" style={{ width: `${d.confidence * 100}%` }} /></div>
              <p className="mt-1 text-sm text-ink-2">{d.evidence}</p>
              {d.kbId && PROBLEMS.some((x) => x.id === d.kbId) && (
                <button onClick={() => onOpen(d.kbId!)} className="mt-1 text-sm font-semibold text-leaf underline">{t("Full treatment guide")}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {dx.doNow.length > 0 && (
        <div><div className="mb-1 font-bold">✅ {t("Do now")}</div><ul className="list-disc space-y-1 pl-6">{dx.doNow.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      {dx.chemical.length > 0 && (
        <div>
          <div className="mb-1 font-bold">🧴 {t("If it spreads")}</div>
          {dx.chemical.map((c) => <div key={c.product} className="rounded-xl bg-paper p-3"><b>{c.product}</b> — {c.dose}</div>)}
        </div>
      )}
      {dx.prevent.length > 0 && (
        <div><div className="mb-1 font-bold">🛡️ {t("Prevent next time")}</div><ul className="list-disc space-y-1 pl-6 text-ink-2">{dx.prevent.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      {(dx.seeExpert || (dx.diagnoses[0]?.confidence ?? 1) < 0.6) && (
        <a href="tel:18001801551" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-leaf font-semibold text-white">
          <Phone size={20} /> {t("Confirm with an expert: 1800-180-1551")}
        </a>
      )}
      <p className="text-xs text-ink-3">{t("AI can be wrong. Check with your KVK before spending on chemicals.")}</p>
    </Card>
  );
}
