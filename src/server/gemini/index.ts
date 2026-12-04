

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

export type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } };

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL ?? "gemini-flash-lite-latest";
}

export async function geminiGenerate(opts: {
  systemInstruction?: string;
  contents: Array<{ role: "user" | "model"; parts: GeminiPart[] }>;
  temperature?: number;
}): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const body = JSON.stringify({
    ...(opts.systemInstruction ? { systemInstruction: { parts: [{ text: opts.systemInstruction }] } } : {}),
    contents: opts.contents,
    generationConfig: { temperature: opts.temperature ?? 0.4, maxOutputTokens: 2500 },
  });

  const models = [geminiModel(), process.env.GEMINI_FALLBACK_MODEL ?? "gemini-flash-latest"];
  let lastStatus = 0;

  for (const model of models) {
    const url = `${GEMINI_BASE}/models/${model}:generateContent`;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body,
      });

      if (response.ok) {
        const data = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
        return text.trim() || null;
      }

      lastStatus = response.status;
      if ([429, 500, 502, 503, 504].includes(response.status)) {
        await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** attempt));
        continue;
      }
      break;
    }
  }

  throw new Error(`Gemini request failed: ${lastStatus}`);
}
