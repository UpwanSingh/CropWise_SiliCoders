"use client";

import clsx from "clsx";
import { Camera, Check, ExternalLink, MessageSquare, Phone, Plus, Trash } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Btn, Card, Chip, Field, inputCls, Page, SectionTitle, Share } from "@/components/ui";
import { cropById } from "@/lib/crops";
import { L, LANGS, useI18n } from "@/lib/i18n";
import { compressImage, deletePhoto, listPhotos, putPhoto, quickGPS, type Photo } from "@/lib/photos";
import { saveProfile, uid, useProfile, type Claim } from "@/lib/profile";

/**
 * PMFBY localised calamity / post-harvest loss: the farmer must intimate within 72 hours
 * (Crop Insurance app with geotagged photos, helpline 14447, bank, insurer, or agriculture officer).
 */
const CAUSES = [
  { id: "hail", icon: "🧊", label: L("Hailstorm") },
  { id: "flood", icon: "🌊", label: L("Waterlogging / flood") },
  { id: "rain", icon: "🌧️", label: L("Unseasonal heavy rain") },
  { id: "cloudburst", icon: "⛈️", label: L("Cloudburst") },
  { id: "landslide", icon: "⛰️", label: L("Landslide") },
  { id: "fire", icon: "🔥", label: L("Fire from lightning") },
  { id: "postharvest", icon: "🌾", label: L("Rain on harvested crop in field") },
  { id: "pest", icon: "🐛", label: L("Pest or disease attack") },
];

const WHEN = [
  { h: 0, label: L("Today") },
  { h: 24, label: L("Yesterday") },
  { h: 48, label: L("2 days ago") },
];

export default function ClaimPage() {
  const { t, lang } = useI18n();
  const p = useProfile();
  const locale = LANGS.find((l) => l.code === lang)!.speech;
  const [active, setActive] = useState<string | null>(null);
  const claim = active === "__new" ? undefined : p.claims.find((c) => c.id === active) ?? p.claims[0];

  const start = (cause: string, hoursAgo: number) => {
    const c: Claim = {
      id: uid(), cause, createdAt: Date.now(), lossAt: Date.now() - hoursAgo * 3600 * 1000,
      fieldId: p.crops[0]?.id,
    };
    saveProfile((pp) => ({ claims: [c, ...pp.claims] }));
    setActive(c.id);
  };

  return (
    <Page title={t("Crop damaged? Claim insurance")} sub={t("Report within 72 hours to get your crop insurance (PMFBY)")}>
      {!claim ? (
        <NewClaim onStart={start} />
      ) : (
        <>
          <ClaimView c={claim} locale={locale} />
          <Btn variant="ghost" className="mt-6" onClick={() => setActive("__new")}>
            <Plus size={18} /> {t("Report another loss")}
          </Btn>
        </>
      )}
      {p.claims.length > (claim ? 1 : 0) && (
        <>
          <SectionTitle>{t("Earlier reports")}</SectionTitle>
          <ul className="space-y-2">
            {p.claims.filter((c) => c.id !== claim?.id).map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <button onClick={() => setActive(c.id)} className="flex flex-1 items-center justify-between rounded-xl border border-line bg-card p-3 text-left">
                  <span>{CAUSES.find((x) => x.id === c.cause)?.icon} {t(CAUSES.find((x) => x.id === c.cause)?.label ?? c.cause)}</span>
                  <span className="text-sm text-ink-3">{new Date(c.lossAt).toLocaleDateString(locale)}{c.reported ? " ✓" : ""}</span>
                </button>
                <button
                  onClick={() => confirm(t("Delete this report and its photos?")) && (listPhotos("claim", c.id).then((ph) => Promise.all(ph.map((x) => deletePhoto(x.id)))), saveProfile((pp) => ({ claims: pp.claims.filter((x) => x.id !== c.id) })))}
                  className="min-h-11 min-w-11 rounded-full text-ink-3 hover:bg-danger-soft hover:text-danger" aria-label={t("Remove")}
                >
                  <Trash size={18} className="mx-auto" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}

function NewClaim({ onStart }: { onStart: (cause: string, hoursAgo: number) => void }) {
  const { t } = useI18n();
  const [cause, setCause] = useState<string | null>(null);
  return (
    <Card className="space-y-4">
      <div>
        <div className="mb-2 font-semibold">{t("What damaged your crop?")}</div>
        <div className="grid grid-cols-2 gap-2">
          {CAUSES.map((c) => (
            <button key={c.id} onClick={() => setCause(c.id)}
              className={clsx("flex min-h-14 items-center gap-2 rounded-xl border px-3 text-left font-semibold leading-tight", cause === c.id ? "border-leaf bg-leaf-soft text-leaf" : "border-line bg-card")}>
              <span className="text-2xl">{c.icon}</span> {t(c.label)}
            </button>
          ))}
        </div>
      </div>
      {cause && (
        <div className="rise">
          <div className="mb-2 font-semibold">{t("When did it happen?")}</div>
          <div className="flex flex-wrap gap-2">
            {WHEN.map((w) => <Chip key={w.h} onClick={() => onStart(cause, w.h)}>{t(w.label)}</Chip>)}
          </div>
        </div>
      )}
      {cause === "pest" && (
        <p className="rounded-xl bg-warn-soft p-3 text-[15px] text-warn">{t("Pest damage is usually paid through the area-wide crop cutting survey, not an individual report. Still record photos and tell your agriculture officer.")}</p>
      )}
    </Card>
  );
}

function ClaimView({ c, locale }: { c: Claim; locale: string }) {
  const { t } = useI18n();
  const p = useProfile();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);
  const cam = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(() => listPhotos("claim", c.id).then(setPhotos), [c.id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(i); }, []);

  const deadline = c.lossAt + 72 * 3600 * 1000;
  const hoursLeft = Math.floor((deadline - now) / 3600000);
  const fc = p.crops.find((f) => f.id === c.fieldId);
  const crop = fc ? cropById(fc.cropId) : null;
  const cause = CAUSES.find((x) => x.id === c.cause);
  const update = (u: Partial<Claim>) => saveProfile((pp) => ({ claims: pp.claims.map((x) => (x.id === c.id ? { ...x, ...u } : x)) }));

  const add = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    const [data, gps] = await Promise.all([compressImage(f, 1280, 0.78), quickGPS()]);
    await putPhoto({ id: uid(), kind: "claim", ref: c.id, data, at: Date.now(), lat: gps?.lat, lon: gps?.lon });
    await load();
    setBusy(false);
  };

  const summary = [
    t("Crop loss report (PMFBY)"),
    `${t("Cause")}: ${t(cause?.label ?? c.cause)}`,
    `${t("Date of loss")}: ${new Date(c.lossAt).toLocaleString(locale)}`,
    crop ? `${t("Crop")}: ${t(crop.name)} · ${fc!.acres} ${t("acres")}` : "",
    p.place ? `${t("Village")}: ${[p.place.label, p.place.district, p.place.state].filter(Boolean).join(", ")}` : "",
    photos[0]?.lat ? `GPS: ${photos[0].lat!.toFixed(5)}, ${photos[0].lon!.toFixed(5)}` : "",
    `${t("Photos taken")}: ${photos.length}`,
    c.docket ? `${t("Complaint number")}: ${c.docket}` : "",
  ].filter(Boolean).join("\n");

  return (
    <div className="space-y-4">
      <Card className={clsx("rise", hoursLeft > 24 ? "border-mustard bg-mustard-soft" : "border-danger/40 bg-danger-soft")}>
        <div className="flex items-center gap-3">
          <span className="text-4xl">{cause?.icon}</span>
          <div className="flex-1">
            <div className="font-bold">{t(cause?.label ?? c.cause)}</div>
            <div className="text-sm text-ink-2">{new Date(c.lossAt).toLocaleString(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</div>
          </div>
          <div className="text-right">
            <div className={clsx("num text-3xl font-extrabold", hoursLeft > 24 ? "text-warn" : "text-danger")}>{Math.max(0, hoursLeft)}h</div>
            <div className="text-xs font-semibold">{hoursLeft > 0 ? t("left to report") : t("72 hours passed")}</div>
          </div>
        </div>
        {hoursLeft <= 0 && !c.reported && <p className="mt-2 text-[15px]">{t("The 72-hour window has passed. Still report it today and ask the agriculture officer to note the delay reason.")}</p>}
      </Card>

      <Step n={1} done={!!fc} title={t("Which field?")}>
        <div className="flex flex-wrap gap-2">
          {p.crops.map((f) => {
            const cr = cropById(f.cropId);
            return <Chip key={f.id} active={c.fieldId === f.id} onClick={() => update({ fieldId: f.id })}>{cr?.icon} {t(cr?.name ?? "")} · {f.acres} {t("acres")}</Chip>;
          })}
          {p.crops.length === 0 && <span className="text-ink-3">{t("Add your crop in My crops first.")}</span>}
        </div>
      </Step>

      <Step n={2} done={photos.length >= 3} title={t("Take 3–5 photos of the damage")}>
        <p className="mb-2 text-[15px] text-ink-2">{t("Stand in the damaged field. Take one wide photo of the whole field and close photos of damaged plants. Time and GPS location are saved with each photo — works without internet.")}</p>
        <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} />
        <Btn onClick={() => cam.current?.click()} disabled={busy} className="w-full"><Camera size={20} /> {busy ? t("Saving…") : t("Take photo")}</Btn>
        {photos.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {photos.map((ph) => (
              <figure key={ph.id} className="relative overflow-hidden rounded-xl border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ph.data} alt="" className="aspect-square w-full object-cover" />
                <figcaption className="bg-ink/70 px-1.5 py-0.5 text-[10px] leading-tight text-white num">
                  {new Date(ph.at).toLocaleString(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  <br />{ph.lat ? `📍 ${ph.lat.toFixed(4)}, ${ph.lon!.toFixed(4)}` : t("no GPS")}
                </figcaption>
                <button onClick={() => deletePhoto(ph.id).then(load)} className="absolute right-1 top-1 rounded-full bg-card/90 p-1.5" aria-label={t("Remove")}>
                  <Trash size={14} />
                </button>
              </figure>
            ))}
          </div>
        )}
      </Step>

      <Step n={3} done={!!c.reported} title={t("Report the loss")}>
        <ul className="mb-3 space-y-1.5 text-[15px]">
          <li>📞 {t("Call the crop insurance helpline 14447 (free) and say: crop, village, date and cause of loss. Write down the complaint number.")}</li>
          <li>📱 {t("Or report in the Crop Insurance app with these photos.")}</li>
          <li>🏦 {t("Or tell your bank branch / agriculture officer in writing.")}</li>
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <a href="tel:14447" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-leaf font-semibold text-white"><Phone size={18} /> 14447</a>
          <a href="https://play.google.com/store/apps/details?id=in.farmguide.farmerapp.central" target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-card font-semibold">
            <ExternalLink size={18} /> {t("Crop Insurance app")}
          </a>
        </div>
        <Field label={t("Complaint / docket number")}>
          <input value={c.docket ?? ""} onChange={(e) => update({ docket: e.target.value })} className={clsx(inputCls, "mt-2")} placeholder="e.g. 1234567" />
        </Field>
        <Btn variant={c.reported ? "soft" : "primary"} className="mt-3 w-full" onClick={() => update({ reported: c.reported ? undefined : Date.now() })}>
          <Check size={18} /> {c.reported ? t("Reported ✓") : t("I have reported it")}
        </Btn>
      </Step>

      <Step n={4} done={false} title={t("Send the report")}>
        <pre className="whitespace-pre-wrap rounded-xl bg-paper p-3 font-sans text-[15px]">{summary}</pre>
        <div className="mt-2 flex flex-wrap gap-2">
          <Share text={summary} />
          <a href={`sms:?body=${encodeURIComponent(summary)}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-sky-soft px-3 text-sm font-semibold text-sky">
            <MessageSquare size={18} /> {t("SMS (no internet needed)")}
          </a>
        </div>
        <p className="mt-2 text-sm text-ink-3">{t("Keep the photos on this phone until the surveyor visits. The insurance company should send a surveyor within 48 hours of your report.")}</p>
      </Step>
    </div>
  );
}

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: React.ReactNode }) {
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <span className={clsx("flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold", done ? "bg-leaf text-white" : "bg-line text-ink")}>{done ? "✓" : n}</span>
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
      {children}
    </Card>
  );
}
