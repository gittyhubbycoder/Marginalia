import { useEffect, useState } from "react";
import type { Analysis, Brief, Settings } from "./types";
import { Setup } from "./components/Setup";
import { PromptStep } from "./components/PromptStep";
import { Reader } from "./components/Reader";
import { SettingsModal } from "./components/SettingsModal";
import type { ORModel } from "./lib/openrouter";
import { SAMPLE_BRIEF, SAMPLE_JSON } from "./lib/sample";
import { parseAnalysis } from "./lib/analysis";
import { useLocalStorage } from "./lib/util";
import { cn } from "./utils/cn";

type Tab = "setup" | "prompt" | "read";

const DEFAULT_BRIEF: Brief = {
  title: "",
  author: "",
  poem: "",
  focus: "",
  techniques: [],
  level: "A-level / AP",
  density: 15,
  extras: { summary: true, overview: true, themes: true, keyIdeas: true, quotes: true, structure: true, questions: true, glossary: true },
};

const EMPTY: Analysis = { annotations: [] };

function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem("marginalia.settings") ?? "null");
    if (raw) return { apiKey: raw.apiKey ?? "", model: raw.model ?? "", remember: raw.remember ?? true };
  } catch {
    /* ignore */
  }
  return { apiKey: "", model: "", remember: true };
}

export default function App() {
  const [tab, setTab] = useState<Tab>("setup");
  const [brief, setBrief] = useLocalStorage<Brief>("marginalia.brief", DEFAULT_BRIEF);
  const [analysis, setAnalysis] = useLocalStorage<Analysis>("marginalia.analysis", EMPTY);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [models, setModels] = useState<ORModel[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        "marginalia.settings",
        JSON.stringify({ ...settings, apiKey: settings.remember ? settings.apiKey : "" }),
      );
    } catch {
      /* ignore */
    }
  }, [settings]);

  const configured = !!settings.apiKey && !!settings.model;
  const hasPoem = brief.poem.trim().length > 0;

  const loadSample = () => {
    setBrief({ ...brief, ...SAMPLE_BRIEF } as Brief);
    setAnalysis(parseAnalysis(SAMPLE_JSON));
    setTab("read");
  };

  const tabs: { id: Tab; n: number; label: string; disabled?: boolean }[] = [
    { id: "setup", n: 1, label: "Poem & brief" },
    { id: "prompt", n: 2, label: "Prompt & import", disabled: !hasPoem },
    { id: "read", n: 3, label: "Annotated reading", disabled: !hasPoem },
  ];

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-[#faf7f2]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 font-display text-xl text-amber-300">M</div>
            <div>
              <h1 className="font-display text-xl font-semibold leading-none text-stone-900">Marginalia</h1>
              <p className="mt-1 text-xs text-stone-500">Poem annotation studio</p>
            </div>
          </div>

          <nav className="order-3 flex w-full gap-1 overflow-x-auto rounded-2xl bg-stone-200/60 p-1 sm:order-none sm:w-auto sm:flex-1 sm:max-w-xl">
            {tabs.map((t) => (
              <button
                key={t.id}
                disabled={t.disabled}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition",
                  tab === t.id ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800",
                  t.disabled && "cursor-not-allowed opacity-40 hover:text-stone-500",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold",
                    tab === t.id ? "bg-stone-900 text-white" : "bg-stone-300 text-white",
                  )}
                >
                  {t.n}
                </span>
                {t.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => setShowSettings(true)}
            className="ml-auto flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition hover:border-stone-900"
          >
            <span className={cn("h-2 w-2 rounded-full", configured ? "bg-emerald-500" : "bg-stone-300")} />
            {configured ? <span className="max-w-[140px] truncate">{settings.model}</span> : "Connect OpenRouter"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === "setup" && (
          <Setup brief={brief} setBrief={setBrief} onNext={() => setTab("prompt")} onSample={loadSample} />
        )}
        {tab === "prompt" && (
          <PromptStep
            brief={brief}
            settings={settings}
            openSettings={() => setShowSettings(true)}
            onImport={(a) => {
              setAnalysis(a);
              setTab("read");
              window.scrollTo({ top: 0 });
            }}
          />
        )}
        {tab === "read" && (
          <Reader
            brief={brief}
            analysis={analysis}
            setAnalysis={setAnalysis}
            settings={settings}
            openSettings={() => setShowSettings(true)}
            goTo={setTab}
          />
        )}
      </main>

      {showSettings && (
        <SettingsModal
          settings={settings}
          setSettings={setSettings}
          models={models}
          setModels={setModels}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
