"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type Offer = {
  title: string;
  slug: string;
  company: string;
  domain: string;
  location: string;
  sourcePlatform: string;
  applyUrl: string;
  internalUrl: string;
};

type Message = { role: "user" | "assistant"; content: string; offers?: Offer[] };

export function Chatbot() {
  const t = useTranslations("chatbot");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [chatLang, setChatLang] = useState<"fr" | "en">(locale === "en" ? "en" : "fr");
  const [query, setQuery] = useState("");

  function stripMarkdown(text: string): string {
    return text
      .replace(/\*\*|__|`|#|\[|\]/g, "")
      .replace(/\((https?:\/\/[^)]+)\)/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function speak(text: string) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(stripMarkdown(text));
    utterance.lang = chatLang === "en" ? "en-US" : "fr-FR";
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(chatLang));
    if (match) utterance.voice = match;
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const nextMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          locale: chatLang,
        }),
      });
      const data = (await response.json()) as { reply: string; offers?: Offer[] };
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply ?? "", offers: data.offers ?? [] },
      ]);
      if (autoSpeak && data.reply) speak(data.reply);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: t("error") }]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      });
    }
  }

  async function sendAudio(base64: string, mimeType: string) {
    const label = t("voiceNote");
    const nextMessages: Message[] = [...messages, { role: "user", content: label }];
    setMessages(nextMessages);
    setLoading(true);
    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "",
          locale: chatLang,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          audio: { data: base64, mimeType },
        }),
      });
      const data = (await response.json()) as { reply: string; offers?: Offer[] };
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply ?? "", offers: data.offers ?? [] },
      ]);
      if (autoSpeak && data.reply) speak(data.reply);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: t("error") }]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }));
    }
  }

  function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result ?? "");
        resolve(result.includes(",") ? result.split(",")[1] : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const mimeType = (recorder.mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(chunksRef.current, { type: mimeType });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const base64 = await blobToBase64(blob);
        await sendAudio(base64, mimeType);
      };
      recorder.start();
      setRecording(true);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: t("voiceUnavailable") }]);
      setRecording(false);
    }
  }

  return (
    <div className="fixed bottom-4 end-4 z-50">
      {open ? (
        <div className="flex h-[28rem] w-[min(92vw,22rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between bg-emerald-800 px-4 py-3 text-white">
            <span className="font-semibold">{t("title")}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setChatLang((l) => (l === "fr" ? "en" : "fr"))}
                aria-label={t("langToggle")}
                title={t("langToggle")}
                className="rounded px-2 py-0.5 text-xs font-semibold uppercase bg-white/20"
              >
                {chatLang === "fr" ? "FR" : "EN"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoSpeak((v) => !v);
                  if (autoSpeak) stopSpeaking();
                }}
                aria-pressed={autoSpeak}
                aria-label={autoSpeak ? t("autoSpeakOn") : t("autoSpeakOff")}
                title={autoSpeak ? t("autoSpeakOn") : t("autoSpeakOff")}
                className={`rounded px-2 py-0.5 text-xs ${autoSpeak ? "bg-white/20" : "text-white/60"}`}
              >
                {autoSpeak ? "🔊" : "🔇"}
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="text-white/80 hover:text-white">
                ✕
              </button>
            </div>
          </div>

          <div className="border-b border-slate-200 p-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchMessages")}
              aria-label={t("searchMessages")}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden p-3 text-sm">
            {messages.length === 0 ? (
              <p className="text-slate-500">{t("intro")}</p>
            ) : null}
            {(query.trim()
              ? messages.filter((m) => m.content.toLowerCase().includes(query.trim().toLowerCase()))
              : messages
            ).map((m, i) => (
              <div key={i} className={cn("min-w-0 space-y-2", m.role === "user" ? "text-end" : "text-start")}>
                <div
                  className={cn(
                    "inline-block max-w-[90%] min-w-0 rounded-2xl px-3 py-2",
                    "whitespace-pre-wrap break-words [overflow-wrap:anywhere]",
                    m.role === "user" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-800",
                  )}
                >
                  {m.content}
                </div>
                {m.role === "assistant" ? (
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => speak(m.content)}
                      aria-label={t("speak")}
                      title={t("speak")}
                      className="text-xs text-slate-500 hover:text-emerald-800"
                    >
                      🔊 {t("speak")}
                    </button>
                  </div>
                ) : null}
                {m.offers && m.offers.length > 0 ? (
                  <div className="space-y-2 text-start">
                    {m.offers.map((offer) => (
                      <div key={offer.slug} className="rounded-xl border border-slate-200 p-2">
                        <Link href={offer.internalUrl} className="font-medium text-emerald-800 hover:underline">
                          {offer.title}
                        </Link>
                        <p className="text-xs text-slate-500">{offer.company} · {offer.domain}</p>
                        {offer.location ? <p className="text-xs text-slate-500">{offer.location}</p> : null}
                        <div className="mt-1 flex gap-2 text-xs">
                          <Link href={offer.internalUrl} className="text-emerald-700">{t("details")}</Link>
                          {offer.applyUrl ? (
                            <a href={offer.applyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-800">
                              {t("applyDirect")} ↗
                            </a>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {loading ? <p className="text-slate-400">…</p> : null}
          </div>

          <div className="flex gap-2 border-t border-slate-200 p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
              placeholder={t("placeholder")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              aria-label={t("placeholder")}
            />
            <button
              type="button"
              onClick={toggleRecording}
              disabled={loading}
              aria-label={recording ? t("stopRecording") : t("recordVoice")}
              title={recording ? t("stopRecording") : t("recordVoice")}
              className={`rounded-lg px-3 py-2 text-sm font-medium text-white disabled:opacity-50 ${recording ? "bg-red-600 hover:bg-red-700" : "bg-slate-700 hover:bg-slate-800"}`}
            >
              {recording ? "■" : "🎤"}
            </button>
            <button
              type="button"
              onClick={send}
              disabled={loading}
              className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {t("send")}
            </button>
          </div>
          <p className="px-3 pb-2 text-[10px] text-slate-400">{t("disclaimer")}</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-emerald-800"
          aria-label={t("open")}
        >
          {t("open")}
        </button>
      )}
    </div>
  );
}
