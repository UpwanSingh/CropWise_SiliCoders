"use client";

import { useChat } from "@ai-sdk/react";
import clsx from "clsx";
import { DefaultChatTransport } from "ai";
import { Mic, Send, Square, Trash } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWeather } from "@/components/Providers";
import { Speak } from "@/components/ui";
import { chatFetch } from "@/lib/browserAI";
import { farmContext } from "@/lib/context";
import { cropById } from "@/lib/crops";
import { L, useI18n } from "@/lib/i18n";
import { useProfile } from "@/lib/profile";
import { useListener, useSpeaker } from "@/lib/speech";

const SUGGEST = [
  L("When should I irrigate my crop next?"),
  L("Leaves are turning yellow. What should I do?"),
  L("Which fertilizer should I give now, and how much?"),
  L("Is it a good day to spray?"),
  L("How do I get crop insurance?"),
  L("Which crop will give more profit next season?"),
];

/** minimal, safe markdown: **bold**, bullet and numbered lists */
function Rich({ text }: { text: string }) {
  const lines = text.split("\n");
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={out.length} className="my-1 list-disc space-y-0.5 pl-5">{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>);
    list = [];
  };
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((x, i) => (x.startsWith("**") ? <b key={i}>{x.slice(2, -2)}</b> : x));
  for (const raw of lines) {
    const l = raw.trim();
    const m = l.match(/^([-*•]|\d+[.)])\s+(.*)/);
    if (m) list.push(m[2]);
    else {
      flush();
      if (l) out.push(<p key={out.length} className="my-1">{inline(l.replace(/^#+\s*/, ""))}</p>);
    }
  }
  flush();
  return <>{out}</>;
}

export default function Ask() {
  const { t, lang, speechLang } = useI18n();
  const p = useProfile();
  const { w } = useWeather();
  const [input, setInput] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(false);
  const ctxRef = useRef({ lang, context: "" });
  ctxRef.current = { lang, context: farmContext(p, w) };
  const bottom = useRef<HTMLDivElement>(null);
  const speaker = useSpeaker(speechLang);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", body: () => ctxRef.current, fetch: chatFetch }),
    [],
  );
  const { messages, sendMessage, status, stop, error, setMessages } = useChat({ transport });

  useEffect(() => {
    const saved = sessionStorage.getItem("cw.chat");
    if (saved) setMessages(JSON.parse(saved));
    setAutoSpeak(localStorage.getItem("cw.autospeak") === "1");
  }, [setMessages]);

  useEffect(() => {
    if (status === "ready") sessionStorage.setItem("cw.chat", JSON.stringify(messages.slice(-20)));
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  const lastSpoken = useRef<string>("");
  useEffect(() => {
    if (status !== "ready" || !autoSpeak) return;
    const last = messages[messages.length - 1];
    if (last?.role === "assistant" && last.id !== lastSpoken.current) {
      lastSpoken.current = last.id;
      speaker.speak(last.parts.map((x) => (x.type === "text" ? x.text : "")).join(" "));
    }
  }, [status, messages, autoSpeak, speaker]);

  const send = (text: string) => {
    const s = text.trim();
    if (!s || status === "streaming" || status === "submitted") return;
    speaker.stop();
    sendMessage({ text: s });
    setInput("");
  };

  const mic = useListener(speechLang, (txt) => send(txt));
  const busy = status === "streaming" || status === "submitted";
  const cropNames = p.crops.map((c) => t(cropById(c.cropId)?.name ?? "")).filter(Boolean).join(", ");

  return (
    <div className="mx-auto flex h-[calc(100dvh-3.5rem)] w-full max-w-3xl flex-col px-4 pt-4 lg:h-[calc(100dvh-3.5rem)]">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h1 className="text-[1.75rem] font-bold">{t("Ask CropWise")}</h1>
          <p className="text-ink-2">{t("Speak or type in your language. Knows your farm, crops and weather.")}</p>
        </div>
        {messages.length > 0 && (
          <button onClick={() => { setMessages([]); sessionStorage.removeItem("cw.chat"); }} className="min-h-11 min-w-11 rounded-full text-ink-3 hover:bg-card" aria-label={t("Clear chat")}>
            <Trash size={20} className="mx-auto" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pb-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="rise space-y-3 pt-2">
            {cropNames && <p className="rounded-xl bg-leaf-soft px-3 py-2 text-[15px] text-leaf">{t("Answers use your farm details: {crops}", { crops: cropNames })}</p>}
            <div className="text-sm font-semibold text-ink-3">{t("Try asking")}</div>
            <div className="flex flex-col gap-2">
              {SUGGEST.map((s) => (
                <button key={s} onClick={() => send(t(s))} className="rounded-2xl border border-line bg-card px-4 py-3 text-left font-semibold hover:border-leaf/40">
                  {t(s)}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => {
          const text = m.parts.map((x) => (x.type === "text" ? x.text : "")).join("");
          return (
            <div key={m.id} className={clsx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={clsx("max-w-[88%] rounded-2xl px-4 py-2.5 leading-relaxed", m.role === "user" ? "bg-leaf text-white" : "border border-line bg-card")}>
                {m.role === "assistant" ? <Rich text={text} /> : text}
                {m.role === "assistant" && text && status !== "streaming" && <div className="mt-1"><Speak text={text} className="!min-h-9 !px-2.5" /></div>}
              </div>
            </div>
          );
        })}
        {status === "submitted" && <div className="w-24 animate-pulse rounded-2xl bg-card px-4 py-3 text-ink-3">• • •</div>}
        {error && (
          <div className="rounded-xl bg-warn-soft p-3 text-warn">
            {/FREE_LIMIT|402|429|rate/i.test(String(error.message))
              ? t("The free AI is busy. Please wait 45 seconds and ask again.")
              : t("Could not get an answer. Check your internet and try again, or call 1800-180-1551.")}
          </div>
        )}
        <div ref={bottom} />
      </div>

      <div className="sticky bottom-16 border-t border-line bg-paper pb-3 pt-2 lg:bottom-0">
        {mic.listening && <div className="mb-2 rounded-xl bg-danger-soft px-3 py-2 text-danger">🎙️ {mic.interim || t("Listening… speak now")}</div>}
        {mic.error && !mic.listening && <div className="mb-2 text-sm text-warn">{mic.error === "not-allowed" ? t("Microphone permission denied.") : t("Could not hear. Try again or type.")}</div>}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2">
          {mic.supported && (
            <button
              type="button"
              onClick={() => (mic.listening ? mic.stop() : mic.start())}
              className={clsx("flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white", mic.listening ? "listening bg-danger" : "bg-leaf")}
              aria-label={mic.listening ? t("Stop listening") : t("Speak your question")}
            >
              <Mic size={26} />
            </button>
          )}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            rows={1}
            placeholder={t("Type your question…")}
            className="max-h-32 min-h-14 flex-1 resize-none rounded-2xl border border-line bg-card px-4 py-3.5 outline-none focus:border-leaf"
            aria-label={t("Type your question…")}
          />
          {busy ? (
            <button type="button" onClick={stop} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-white" aria-label={t("Stop")}>
              <Square size={20} />
            </button>
          ) : (
            <button type="submit" disabled={!input.trim()} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-mustard text-ink disabled:opacity-40" aria-label={t("Send")}>
              <Send size={22} />
            </button>
          )}
        </form>
        <label className="mt-2 flex items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={autoSpeak} onChange={(e) => { setAutoSpeak(e.target.checked); localStorage.setItem("cw.autospeak", e.target.checked ? "1" : "0"); }} className="h-5 w-5 accent-[var(--leaf)]" />
          {t("Read answers aloud automatically")}
        </label>
      </div>
    </div>
  );
}
