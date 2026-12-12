const BASE = "https://openrouter.ai/api/v1";

export interface ORModel {
  id: string;
  name: string;
  context: number;
  free: boolean;
  promptPrice: number; // USD per million tokens
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

class ORError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function fetchModels(signal?: AbortSignal): Promise<ORModel[]> {
  const res = await fetch(`${BASE}/models`, { signal });
  if (!res.ok) throw new Error(`Could not fetch models (HTTP ${res.status})`);
  const json = await res.json();
  const list: any[] = Array.isArray(json?.data) ? json.data : [];
  return list
    .map((m) => {
      const p = parseFloat(m?.pricing?.prompt ?? "0");
      const c = parseFloat(m?.pricing?.completion ?? "0");
      const outputsText =
        !m?.architecture?.output_modalities || m.architecture.output_modalities.includes("text");
      return {
        id: String(m.id),
        name: String(m.name ?? m.id),
        context: Number(m.context_length ?? 0),
        free: p === 0 && c === 0,
        promptPrice: Number.isFinite(p) ? p * 1_000_000 : 0,
        outputsText,
      };
    })
    .filter((m) => m.outputsText)
    .map(({ outputsText: _o, ...rest }) => rest)
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function post(apiKey: string, body: unknown, signal?: AbortSignal) {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": window.location.origin,
      "X-Title": "Marginalia – Poem Annotation Studio",
    },
    body: JSON.stringify(body),
    signal,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.error) {
    const msg = data?.error?.message ?? `OpenRouter request failed (HTTP ${res.status})`;
    throw new ORError(msg, res.status);
  }
  return data;
}

export async function chatJson(opts: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
}): Promise<string> {
  const base = { model: opts.model, messages: opts.messages, temperature: 0.3 };
  let data;
  try {
    data = await post(opts.apiKey, { ...base, response_format: { type: "json_object" } }, opts.signal);
  } catch (e) {
    // some models/providers reject response_format – retry without it
    if (e instanceof ORError && [400, 404, 422].includes(e.status)) {
      data = await post(opts.apiKey, base, opts.signal);
    } else {
      throw e;
    }
  }
  const content = data?.choices?.[0]?.message?.content;
  if (Array.isArray(content)) return content.map((p: any) => p?.text ?? "").join("");
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("The model returned an empty response. Try another model.");
  }
  return content;
}
