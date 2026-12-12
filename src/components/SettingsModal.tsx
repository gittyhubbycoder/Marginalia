import { useEffect, useMemo, useState } from "react";
import type { Settings } from "../types";
import { fetchModels, type ORModel } from "../lib/openrouter";
import { cn } from "../utils/cn";
import { Spinner } from "./PromptStep";

interface Props {
  settings: Settings;
  setSettings: (s: Settings) => void;
  models: ORModel[];
  setModels: (m: ORModel[]) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, setSettings, models, setModels, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setModels(await fetchModels());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!models.length) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return models.filter((m) => (!freeOnly || m.free) && (!q || m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)));
  }, [models, query, freeOnly]);

  const selected = models.find((m) => m.id === settings.model);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">OpenRouter</h2>
            <p className="text-xs text-stone-500">Powers the AI highlight tool and one-click analysis.</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-stone-500 hover:bg-stone-100" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="scroll-thin space-y-5 overflow-y-auto px-6 py-5">
          {/* Key */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-800">API key</label>
            <div className="flex gap-2">
              <input
                type={showKey ? "text" : "password"}
                value={settings.apiKey}
                onChange={(e) => setSettings({ ...settings, apiKey: e.target.value.trim() })}
                placeholder="sk-or-v1-…"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono text-sm focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
              />
              <button
                onClick={() => setShowKey(!showKey)}
                className="rounded-xl border border-stone-300 px-3 text-xs font-medium text-stone-600 hover:border-stone-900"
              >
                {showKey ? "Hide" : "Show"}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 accent-stone-900"
                  checked={settings.remember}
                  onChange={(e) => setSettings({ ...settings, remember: e.target.checked })}
                />
                Remember on this device
              </label>
              <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="text-xs font-medium text-stone-600 underline hover:text-stone-900">
                Get a key ↗
              </a>
            </div>
            <p className="mt-1.5 text-xs text-stone-400">
              Your key stays in your browser and is only sent to openrouter.ai. If “remember” is off it's forgotten when you close the tab.
            </p>
          </div>

          {/* Models */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-stone-800">
                Model <span className="font-normal text-stone-400">({models.length} available)</span>
              </label>
              <button onClick={load} disabled={loading} className="flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900">
                {loading ? <Spinner className="h-3 w-3" /> : "↻"} Refresh models
              </button>
            </div>

            {selected || settings.model ? (
              <div className="mb-2 flex items-center justify-between rounded-xl bg-stone-900 px-3.5 py-2.5 text-white">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{selected?.name ?? settings.model}</p>
                  <p className="truncate font-mono text-[11px] text-stone-300">{settings.model}</p>
                </div>
                <button onClick={() => setSettings({ ...settings, model: "" })} className="ml-3 text-xs text-stone-300 hover:text-white">
                  Clear
                </button>
              </div>
            ) : null}

            <div className="mb-2 flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search models… (e.g. claude, gpt, gemini, llama)"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
              />
              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 px-3 text-xs font-medium text-stone-600">
                <input type="checkbox" className="accent-stone-900" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} />
                Free
              </label>
            </div>

            {error && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

            <div className="scroll-thin max-h-72 overflow-y-auto rounded-xl border border-stone-200">
              {loading && !models.length ? (
                <p className="flex items-center gap-2 p-4 text-sm text-stone-500">
                  <Spinner /> Fetching models from OpenRouter…
                </p>
              ) : filtered.length === 0 ? (
                <p className="p-4 text-sm text-stone-500">No models match.</p>
              ) : (
                filtered.slice(0, 200).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSettings({ ...settings, model: m.id })}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 border-b border-stone-100 px-3.5 py-2.5 text-left last:border-0 hover:bg-stone-50",
                      m.id === settings.model && "bg-amber-50",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-stone-900">{m.name}</span>
                      <span className="block truncate font-mono text-[11px] text-stone-400">{m.id}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[11px] text-stone-500">
                      {m.context > 0 && <span>{Math.round(m.context / 1000)}k ctx</span>}
                      {m.free ? (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-700">FREE</span>
                      ) : (
                        <span>${m.promptPrice.toFixed(2)}/M</span>
                      )}
                    </span>
                  </button>
                ))
              )}
              {filtered.length > 200 && <p className="p-3 text-center text-xs text-stone-400">Showing first 200 – refine your search.</p>}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-6 py-4">
          <button
            onClick={() => setSettings({ ...settings, apiKey: "", model: "" })}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Forget key &amp; model
          </button>
          <button onClick={onClose} className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-700">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
