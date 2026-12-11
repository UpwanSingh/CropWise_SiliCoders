"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Text-to-speech via the phone's own voices (free, offline-capable on most Android phones). */
export function useSpeaker(lang: string) {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  const pickVoice = useCallback(() => {
    const voices = window.speechSynthesis.getVoices();
    const base = lang.split("-")[0];
    return (
      voices.find((v) => v.lang === lang) ||
      voices.find((v) => v.lang.replace("_", "-").startsWith(base + "-")) ||
      voices.find((v) => v.lang.startsWith(base)) ||
      null
    );
  }, [lang]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text: string) => {
      if (!supported || !text) return;
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*#_`>|]/g, " ").replace(/\s+/g, " ").trim();
      // chunk long text so Chrome does not cut off after ~15s
      const chunks = clean.match(/[^.!?।\n]{1,220}[.!?।]?/g) || [clean];
      const voice = pickVoice();
      chunks.forEach((c, i) => {
        const u = new SpeechSynthesisUtterance(c);
        u.lang = lang;
        if (voice) u.voice = voice;
        u.rate = 0.95;
        if (i === 0) u.onstart = () => setSpeaking(true);
        if (i === chunks.length - 1) {
          u.onend = () => setSpeaking(false);
          u.onerror = () => setSpeaking(false);
        }
        window.speechSynthesis.speak(u);
      });
    },
    [lang, supported, pickVoice],
  );

  useEffect(() => () => { if (supported) window.speechSynthesis.cancel(); }, [supported]);

  return { speak, stop, speaking, supported };
}

type SR = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

/** Speech-to-text via the browser (Chrome on Android uses Google's on-device / online recognizer). */
export function useListener(lang: string, onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [supported, setSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<SR | null>(null);
  const cb = useRef(onFinal);
  cb.current = onFinal;

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    setSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const start = useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const C = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!C) return;
    const r = new C();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    let finalText = "";
    r.onresult = (e) => {
      let txt = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else txt += res[0].transcript;
      }
      setInterim(finalText + txt);
    };
    r.onerror = (e) => {
      setError(e.error);
      setListening(false);
    };
    r.onend = () => {
      setListening(false);
      setInterim("");
      if (finalText.trim()) cb.current(finalText.trim());
    };
    rec.current = r;
    setError(null);
    setListening(true);
    r.start();
  }, [lang]);

  const stop = useCallback(() => rec.current?.stop(), []);

  return { start, stop, listening, interim, supported, error };
}
