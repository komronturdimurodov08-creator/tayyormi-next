import "server-only";

/**
 * Matn yaratish uchun yagona kirish nuqtasi.
 * ANTHROPIC_API_KEY bo'lsa — Claude, aks holda OPENAI_API_KEY bo'lsa — OpenAI.
 */
export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY);
}

export async function aiComplete(opts: { system: string; user: string; maxTokens: number; timeoutMs?: number }): Promise<string> {
  const signal = AbortSignal.timeout(opts.timeoutMs ?? 90_000);

  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (anthropicKey) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": anthropicKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "claude-sonnet-5-5",
        max_tokens: opts.maxTokens,
        system: opts.system,
        messages: [{ role: "user", content: opts.user }],
      }),
      signal,
    });
    if (!res.ok) throw new Error(`Claude javobi: ${res.status}`);
    const body = (await res.json()) as { content?: { type: string; text?: string }[] };
    return body.content?.find((c) => c.type === "text")?.text ?? "";
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o",
        max_tokens: opts.maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
      }),
      signal,
    });
    if (!res.ok) throw new Error(`OpenAI javobi: ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return body.choices?.[0]?.message?.content ?? "";
  }

  throw new Error("AI kaliti yo'q: .env ga ANTHROPIC_API_KEY yoki OPENAI_API_KEY qo'ying");
}
