import { NextResponse } from "next/server";
import { chatbotReply, type ChatbotMessage } from "@/server/chatbot";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_LENGTH = 1000;

export async function POST(request: Request) {
  let body: { message?: unknown; history?: unknown; locale?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.slice(0, MAX_MESSAGE_LENGTH) : "";
  const locale = body.locale === "en" ? "en" : "fr";

  const audioRaw = body as { audio?: { data?: unknown; mimeType?: unknown } };
  const audio =
    audioRaw.audio &&
    typeof audioRaw.audio.data === "string" &&
    typeof audioRaw.audio.mimeType === "string" &&
    audioRaw.audio.data.length > 0
      ? { data: audioRaw.audio.data, mimeType: audioRaw.audio.mimeType }
      : undefined;

  const history: ChatbotMessage[] = Array.isArray(body.history)
    ? (body.history as ChatbotMessage[])
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .slice(-10)
    : [];

  try {
    const result = await chatbotReply({ message, history, locale, audio });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { reply: locale === "en" ? "An error occurred." : "Une erreur est survenue.", offers: [] },
      { status: 200 },
    );
  }
}
