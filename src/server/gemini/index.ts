import "server-only";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

export type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } };

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL ?? "gemini-1.5-flash";
}

export async function geminiGenerate(opts: {
  systemInstruction?: string;
  contents: Array<{ role: "user" | "model"; parts: GeminiPart[] }>;
  temperature?: number;
}): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const url = `${GEMINI_BASE}/models/${geminiModel()}:generateContent`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      ...(opts.systemInstruction
        ? { systemInstruction: { parts: [{ text: opts.systemInstruction }] } }
        : {}),
      contents: opts.contents,
      generationConfig: { temperature: opts.temperature ?? 0.4, maxOutputTokens: 1024 },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini request failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  return text.trim() || null;
}
