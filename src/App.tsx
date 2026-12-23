import { useEffect, useRef, useState } from "react";
import type { Analysis, Brief, CategoryId, Settings } from "./types";
import { Setup } from "./components/Setup";
import { PromptStep } from "./components/PromptStep";
import { Reader } from "./components/Reader";
import { SettingsModal } from "./components/SettingsModal";
import { PrintModal } from "./components/PrintModal";
import type { ORModel } from "./lib/openrouter";
import { SAMPLE_BRIEF, SAMPLE_JSON } from "./lib/sample";
import { parseAnalysis } from "./lib/analysis";
import {
  DEFAULT_BRIEF,
  hasAnalysisContent,
  readAnnotFile,
  saveAnnotToDisk,
  serializeAnnotFile,
  suggestAnnotFilename,
} from "./lib/annotFile";
import { useLocalStorage } from "./lib/util";
import { cn } from "./utils/cn";

type Tab = "setup" | "prompt" | "read";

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
  const [showPrint, setShowPrint] = useState(false);
  const [hiddenCategories, setHiddenCategories] = useState<Set<CategoryId>>(new Set());
  const [docVersion, setDocVersion] = useState(0);
  const [currentFilename, setCurrentFilename] = useState<string | null>(null);
  const [fileNotice, setFileNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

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

  useEffect(() => {
    if (fileNotice?.kind !== "ok") return;
    const id = window.setTimeout(() => setFileNotice(null), 4500);
    return () => window.clearTimeout(id);
  }, [fileNotice]);

  const configured = !!settings.apiKey && !!settings.model;
  const hasPoem = brief.poem.trim().length > 0;
  const canSave =
    hasPoem ||
    hasAnalysisContent(analysis) ||
    brief.title.trim().length > 0 ||
    brief.focus.trim().length > 0;

  const updateBrief = (next: Brief) => {
    if (!next.poem.trim() && !next.title.trim()) {
      setCurrentFilename(null);
    }
    setBrief(next);
  };

  const loadSample = () => {
    setBrief({ ...DEFAULT_BRIEF, ...SAMPLE_BRIEF } as Brief);
    setAnalysis(parseAnalysis(SAMPLE_JSON));
    setCurrentFilename(null);
    setHiddenCategories(new Set());
    setDocVersion((v) => v + 1);
    setFileNotice(null);
    setTab("read");
  };

  const openAnnotPicker = () => {
    fileInputRef.current?.click();
  };

  const openAnnotFile = async (file: File) => {
    try {
      const { brief: nextBrief, analysis: nextAnalysis, filename } = await readAnnotFile(file);
      setBrief(nextBrief);
      setAnalysis(nextAnalysis);
      setCurrentFilename(filename);
      setHiddenCategories(new Set());
      setDocVersion((v) => v + 1);
      const count = nextAnalysis.annotations.length;
      setFileNotice({
        kind: "ok",
        text: `Opened "${filename}" · ${count} annotation${count === 1 ? "" : "s"}.`,
      });
      setTab(hasAnalysisContent(nextAnalysis) ? "read" : "setup");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setFileNotice({ kind: "error", text: (err as Error).message });
    }
  };

  const saveAnnotFile = async () => {
    if (!canSave) return;
    try {
      const content = serializeAnnotFile(brief, analysis);
      const suggested = suggestAnnotFilename(brief, analysis, currentFilename);
      const res = await saveAnnotToDisk(content, suggested);
      if (res.saved) {
        setCurrentFilename(res.filename);
        setFileNotice({ kind: "ok", text: `Saved "${res.filename}".` });
      }
    } catch (err) {
      setFileNotice({ kind: "error", text: (err as Error).message || "Could not save .annot file." });
    }
  };

  const tabs: { id: Tab; n: number; label: string; disabled?: boolean }[] = [
    { id: "setup", n: 1, label: "Poem & brief" },
    { id: "prompt", n: 2, label: "Prompt & import", disabled: !hasPoem },
    { id: "read", n: 3, label: "Annotated reading", disabled: !hasPoem },
  ];

  const hasFiles = (dt: DataTransfer | null) =>
    Boolean(dt && Array.from(dt.types).includes("Files"));

  return (
    <>
      <div
        className={cn("min-h-screen", showPrint && "print:hidden")}
        onDragEnter={(e) => {
        if (!hasFiles(e.dataTransfer)) return;
        e.preventDefault();
        dragDepthRef.current += 1;
        setDraggingFile(true);
      }}
      onDragOver={(e) => {
        if (!hasFiles(e.dataTransfer)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e.dataTransfer)) return;
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setDraggingFile(false);
      }}
      onDrop={(e) => {
        if (!hasFiles(e.dataTransfer)) return;
        e.preventDefault();
        dragDepthRef.current = 0;
        setDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void openAnnotFile(file);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".annot,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void openAnnotFile(file);
        }}
      />

      <header className="border-b border-stone-200 bg-[#faf7f2]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 font-display text-xl text-amber-300">M</div>
            <div>
              <h1 className="font-display text-xl font-semibold leading-none text-stone-900">Marginalia</h1>
              <p className="mt-1 text-xs text-stone-500">Poem annotation studio</p>
            </div>
          </div>

          <nav className="order-3 flex w-full gap-1 overflow-x-auto rounded-2xl bg-stone-200/60 p-1 lg:order-none lg:w-auto lg:flex-1 lg:max-w-xl">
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

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-full border border-stone-300 bg-white p-0.5">
              <button
                onClick={openAnnotPicker}
                title="Open a saved .annot file"
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-6l-2-2H5a2 2 0 0 0-2 2Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Open .annot
              </button>
              <span className="h-4 w-px bg-stone-200" />
              <button
                onClick={saveAnnotFile}
                disabled={!canSave}
                title={canSave ? "Save poem, brief & annotations as a .annot file" : "Add a poem or annotation before saving"}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-stone-700"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Save .annot
              </button>
            </div>

            <button
              onClick={() => setShowPrint(true)}
              disabled={!hasPoem && !hasAnalysisContent(analysis)}
              title={
                hasPoem || hasAnalysisContent(analysis)
                  ? "Print or save as an A4 PDF"
                  : "Add a poem or analysis before printing"
              }
              className="flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 transition hover:border-stone-900 hover:bg-stone-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-300 disabled:hover:bg-white disabled:hover:text-stone-700"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="6" y="14" width="12" height="8" rx="1" />
              </svg>
              Print A4
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition hover:border-stone-900"
            >
              <span className={cn("h-2 w-2 rounded-full", configured ? "bg-emerald-500" : "bg-stone-300")} />
              {configured ? <span className="max-w-[140px] truncate">{settings.model}</span> : "Connect OpenRouter"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {fileNotice && (
          <div
            className={cn(
              "mb-6 flex items-start justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm",
              fileNotice.kind === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800",
            )}
          >
            <span>{fileNotice.text}</span>
            <button
              onClick={() => setFileNotice(null)}
              className="shrink-0 text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {tab === "setup" && (
          <Setup
            brief={brief}
            setBrief={updateBrief}
            onNext={() => setTab("prompt")}
            onSample={loadSample}
            onOpenAnnot={openAnnotPicker}
          />
        )}
        {tab === "prompt" && (
          <PromptStep
            brief={brief}
            settings={settings}
            openSettings={() => setShowSettings(true)}
            onImport={(a) => {
              setAnalysis(a);
              setDocVersion((v) => v + 1);
              setTab("read");
              window.scrollTo({ top: 0 });
            }}
          />
        )}
        {tab === "read" && (
          <Reader
            key={docVersion}
            brief={brief}
            analysis={analysis}
            setAnalysis={setAnalysis}
            hidden={hiddenCategories}
            setHidden={setHiddenCategories}
            settings={settings}
            openSettings={() => setShowSettings(true)}
            goTo={setTab}
            onSaveAnnot={saveAnnotFile}
            onPrint={() => setShowPrint(true)}
          />
        )}
      </main>

      {draggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-stone-900/35 p-6 backdrop-blur-[2px]">
          <div className="rounded-3xl border-2 border-dashed border-amber-300 bg-white px-8 py-6 text-center shadow-2xl">
            <p className="font-display text-xl font-semibold text-stone-900">Drop .annot file to open</p>
            <p className="mt-1 text-sm text-stone-500">Loads your saved poem, brief, annotations, and analysis.</p>
          </div>
        </div>
      )}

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

    {showPrint && (
      <PrintModal
        brief={brief}
        analysis={analysis}
        hiddenCategories={hiddenCategories}
        onClose={() => setShowPrint(false)}
      />
    )}
    </>
  );
}
