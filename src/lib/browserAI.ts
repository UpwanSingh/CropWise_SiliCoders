"use client";

import { useCallback, useRef, useState } from "react";
import { farmerInstructions } from "./prompt";

/**
 * Tiny streaming chat client (no AI SDK on the phone: saves ~500 KB of JavaScript for cheap phones).
 *  - "server": our /api/chat (Gemini or Vercel AI Gateway), AI SDK UI-message stream (SSE).
 *  - "free":   Pollinations called directly from the phone, so every farmer has their own free quota.
 */
let mode: Promise<"server" | "free"> | null = null;
export function aiMode() {
  mode ??= fetch("/api/ai-status")
    .then((r) => r.json())
    .then((j) => (j.provider === "free" ? "free" : "server") as "server" | "free")
    .catch(() => "free" as const);
  return mode;
}

export type ChatMsg = { id: string; role: "user" | "assistant"; text: string };
export type ChatStatus = "ready" | "submitted" | "streaming" | "error";

async function* sseLines(res: Response) {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
}

const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function useFarmChat(getBody: () => { lang: string; context: string }) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const latest = useRef<ChatMsg[]>([]);
  latest.current = messages;

  const send = useCallback(
    async (text: string) => {
      const user: ChatMsg = { id: rid(), role: "user", text };
      const bot: ChatMsg = { id: rid(), role: "assistant", text: "" };
      const history = [...latest.current, user];
      setMessages([...history, bot]);
      setStatus("submitted");
      setError(null);
      const ac = new AbortController();
      abort.current = ac;
      const { lang, context } = getBody();
      const append = (d: string) =>
        setMessages((m) => m.map((x) => (x.id === bot.id ? { ...x, text: x.text + d } : x)));
      try {
        const recent = history.slice(-12);
        const m = await aiMode();
        const res =
          m === "server"
            ? await fetch("/api/chat", {
                method: "POST",
                headers: { "content-type": "application/json" },
                signal: ac.signal,
                body: JSON.stringify({
                  lang, context,
                  messages: recent.map((x) => ({ id: x.id, role: x.role, parts: [{ type: "text", text: x.text }] })),
                }),
              })
            : await fetch("https://text.pollinations.ai/openai", {
                method: "POST",
                headers: { "content-type": "application/json" },
                signal: ac.signal,
                body: JSON.stringify({
                  model: "openai", stream: true, max_tokens: 900,
                  messages: [
                    { role: "system", content: farmerInstructions(lang, context) },
                    ...recent.map((x) => ({ role: x.role, content: x.text })),
                  ],
                }),
              });
        if (!res.ok || !res.body) throw new Error(`${res.status} ${await res.text().catch(() => "")}`);
        setStatus("streaming");
        for await (const data of sseLines(res)) {
          if (data === "[DONE]") break;
          let j: { type?: string; delta?: string; errorText?: string; choices?: { delta?: { content?: string } }[] };
          try {
            j = JSON.parse(data);
          } catch {
            continue;
          }
          if (m === "server") {
            if (j.type === "text-delta" && j.delta) append(j.delta);
            if (j.type === "error") throw new Error(j.errorText || "error");
          } else {
            const d = j.choices?.[0]?.delta?.content;
            if (d) append(d);
          }
        }
        setStatus("ready");
      } catch (e) {
        if (ac.signal.aborted) return setStatus("ready");
        setError(String(e instanceof Error ? e.message : e));
        setStatus("error");
        setMessages((cur) => cur.filter((x) => !(x.id === bot.id && !x.text)));
      }
    },
    [getBody],
  );

  const stop = useCallback(() => abort.current?.abort(), []);
  return { messages, setMessages, status, error, send, stop };
}
