import { useMemo, useRef, useState } from "react";
import type { Analysis, Brief, Settings } from "../types";
import { buildPrompt, parseAnalysis } from "../lib/analysis";
import { chatJson } from "../lib/openrouter";
import { copyText } from "../lib/util";
import { SAMPLE_JSON } from "../lib/sample";
import { cn } from "../utils/cn";

interface Props {
  brief: Brief;
  settings: Settings;
  onImport: (a: Analysis) => void;
  openSettings: () => void;
}

export function PromptStep({ brief, settings, onImport, openSettings }: Props) {
  const prompt = useMemo(() => buildPrompt(brief), [brief]);
  const [copied, setCopied] = useState(false);
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const configured = !!settings.apiKey && !!settings.model;

  const copy = async () => {
    const ok = await copyText(prompt);
    setCopied(ok);
    setTimeout(() => setCopied(false), 2000);
  };

  const importRaw = (text: string) => {
    try {
      const a = parseAnalysis(text);
      setError(null);
      onImport(a);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const runOpenRouter = async () => {
    if (!configured) return openSettings();
    setRunning(true);
    setError(null);
    abortRef.current = new AbortController();
    try {
      const text = await chatJson({
        apiKey: settings.apiKey,
        model: settings.model,
        messages: [
          { role: "system", content: "You are an expert literary critic. Reply with only a valid JSON object." },
          { role: "user", content: prompt },
        ],
        signal: abortRef.current.signal,
      });
      setRaw(text);
      importRaw(text);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Step A */}
      <section className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">A</span>
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">Copy the prompt</h2>
            <p className="text-sm text-stone-500">Paste it into ChatGPT, Claude, Gemini… any AI.</p>
          </div>
        </div>
        <textarea
          readOnly
          value={prompt}
          onFocus={(e) => e.currentTarget.select()}
          className="scroll-thin min-h-[380px] w-full flex-1 resize-y rounded-xl border border-stone-200 bg-stone-50 p-3.5 font-mono text-xs leading-relaxed text-stone-700 focus:outline-none"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            onClick={copy}
            className={cn(
              "rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition",
              copied ? "bg-emerald-600 text-white" : "bg-stone-900 text-white hover:bg-stone-700",
            )}
          >
            {copied ? "✓ Copied!" : "Copy prompt"}
          </button>
          <span className="text-xs text-stone-400">{prompt.length.toLocaleString()} characters</span>
          <div className="ml-auto">
            {running ? (
              <button
                onClick={() => abortRef.current?.abort()}
                className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
            ) : (
              <button
                onClick={runOpenRouter}
                title={configured ? `Run with ${settings.model}` : "Add an OpenRouter key first"}
                className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-medium text-stone-700 transition hover:border-stone-900"
              >
                ⚡ {configured ? "Run with OpenRouter" : "Connect OpenRouter"}
              </button>
            )}
          </div>
        </div>
        {running && (
          <p className="mt-3 flex items-center gap-2 text-sm text-stone-500">
            <Spinner /> Asking {settings.model}… this can take a minute.
          </p>
        )}
      </section>

      {/* Step B */}
      <section className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">B</span>
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">Paste the JSON back</h2>
            <p className="text-sm text-stone-500">Paste the AI's full reply. Code fences are fine.</p>
          </div>
        </div>
        <textarea
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setError(null);
          }}
          placeholder={'{\n  "summary": "…",\n  "annotations": [ … ]\n}'}
          className="scroll-thin min-h-[380px] w-full flex-1 resize-y rounded-xl border border-stone-300 bg-white p-3.5 font-mono text-xs leading-relaxed text-stone-800 placeholder:text-stone-300 focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
        />
        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            disabled={!raw.trim()}
            onClick={() => importRaw(raw)}
            className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            Import &amp; annotate →
          </button>
          {brief.poem.trim() === "" ? null : (
            <button
              onClick={() => {
                setRaw(SAMPLE_JSON);
                setError(null);
              }}
              className="text-xs font-medium text-stone-500 underline-offset-2 hover:text-stone-900 hover:underline"
            >
              Paste example JSON (for the Ozymandias sample)
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("h-4 w-4 animate-spin", className)} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
