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
  const scrollRef = useRef<HTMLDivElement>(null);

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
          locale,
          history: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = (await response.json()) as { reply: string; offers?: Offer[] };
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply ?? "", offers: data.offers ?? [] },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: t("error") }]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      });
    }
  }

  return (
    <div className="fixed bottom-4 end-4 z-50">
      {open ? (
        <div className="flex h-[28rem] w-[min(92vw,22rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between bg-emerald-800 px-4 py-3 text-white">
            <span className="font-semibold">{t("title")}</span>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="text-white/80 hover:text-white">
              ✕
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
            {messages.length === 0 ? (
              <p className="text-slate-500">{t("intro")}</p>
            ) : null}
            {messages.map((m, i) => (
              <div key={i} className={cn("space-y-2", m.role === "user" ? "text-end" : "text-start")}>
                <div
                  className={cn(
                    "inline-block max-w-[90%] rounded-2xl px-3 py-2",
                    m.role === "user" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-800",
                  )}
                >
                  {m.content}
                </div>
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
