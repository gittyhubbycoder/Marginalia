import { useMemo, useRef, useState } from "react";
import type { Analysis, Brief, CategoryId, ResolvedAnnotation, Settings } from "../types";
import { buildSelectionMessages, findQuote, parseSelectionResponse, resolveAnnotations } from "../lib/analysis";
import { chatJson } from "../lib/openrouter";
import { PoemView } from "./PoemView";
import { AnnotationList } from "./AnnotationList";
import { Insights } from "./Insights";
import { cn } from "../utils/cn";

interface Props {
  brief: Brief;
  analysis: Analysis;
  setAnalysis: (a: Analysis) => void;
  hidden: Set<CategoryId>;
  setHidden: (next: Set<CategoryId>) => void;
  settings: Settings;
  openSettings: () => void;
  goTo: (tab: "setup" | "prompt") => void;
  onSaveAnnot: () => void;
  onPrint: () => void;
}

export function Reader({
  brief,
  analysis,
  setAnalysis,
  hidden,
  setHidden,
  settings,
  openSettings,
  goTo,
  onSaveAnnot,
  onPrint,
}: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [toolOn, setToolOn] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const analysisRef = useRef(analysis);
  analysisRef.current = analysis;

  const configured = !!settings.apiKey && !!settings.model;
  const poem = brief.poem.replace(/\r\n/g, "\n");

  const resolved = useMemo(() => resolveAnnotations(poem, analysis.annotations), [poem, analysis.annotations]);
  const visibleItems = useMemo(
    () => resolved.filter((a): a is ResolvedAnnotation & { range: [number, number] } => !!a.range && !hidden.has(a.category)),
    [resolved, hidden],
  );
  const unresolved = resolved.filter((a) => !a.range);

  const toggleTool = () => {
    if (!toolOn && !configured) {
      openSettings();
      return;
    }
    setToolOn(!toolOn);
    setToast(null);
  };

  const annotateSelection = async (start: number, end: number, text: string) => {
    setBusy(true);
    setToast(null);
    try {
      const raw = await chatJson({
        apiKey: settings.apiKey,
        model: settings.model,
        messages: buildSelectionMessages({
          poem,
          title: brief.title || analysis.title,
          author: brief.author || analysis.author,
          selection: text,
          instruction: instruction || brief.focus,
          level: brief.level,
        }),
      });
      const anns = parseSelectionResponse(raw);
      if (!anns.length) throw new Error("The AI didn't return any annotations. Try again or pick another model.");
      const created = anns.map((a) => {
        const sub = findQuote(text, a.quote, a.occurrence ?? 1);
        const s = sub ? start + sub[0] : start;
        const e = sub ? start + sub[1] : end;
        return { ...a, start: s, end: e, quote: poem.slice(s, e) };
      });
      const cur = analysisRef.current;
      setAnalysis({ ...cur, annotations: [...cur.annotations, ...created] });
      setActiveId(created[0].id);
      setToast({ kind: "ok", text: `Added ${created.length} annotation${created.length > 1 ? "s" : ""}.` });
    } catch (e) {
      setToast({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const toggleCategory = (c: CategoryId) => {
    const next = new Set(hidden);
    if (next.has(c)) next.delete(c);
    else next.add(c);
    setHidden(next);
  };

  if (!poem.trim()) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-10 text-center">
        <p className="text-stone-600">There's no poem yet.</p>
        <button onClick={() => goTo("setup")} className="mt-3 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white">
          Add a poem
        </button>
      </div>
    );
  }

  const title = brief.title || analysis.title;
  const author = brief.author || analysis.author;

  return (
    <div className="space-y-8">
      {/* AI tool bar */}
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-2xl border p-3 sm:p-4",
          toolOn ? "border-amber-300 bg-amber-50" : "border-stone-200 bg-white",
        )}
      >
        <button
          role="switch"
          aria-checked={toolOn}
          onClick={toggleTool}
          className="flex items-center gap-3 text-left"
        >
          <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", toolOn ? "bg-amber-500" : "bg-stone-300")}>
            <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", toolOn ? "left-[22px]" : "left-0.5")} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-stone-900">✦ AI highlight annotation</span>
            <span className="block text-xs text-stone-500">
              {toolOn
                ? "Select any words in the poem, then press the button that appears."
                : configured
                  ? `Ready · ${settings.model}`
                  : "Connect OpenRouter to highlight text and let AI annotate it."}
            </span>
          </span>
        </button>
        {toolOn && (
          <input
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Optional: what should the AI look for? e.g. sound devices"
            className="min-w-[220px] flex-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-300/50"
          />
        )}
        <button
          onClick={openSettings}
          className="ml-auto rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:border-stone-900"
        >
          {configured ? "OpenRouter settings" : "Connect OpenRouter"}
        </button>
      </div>

      {toast && (
        <div
          className={cn(
            "flex items-start justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm",
            toast.kind === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-800",
          )}
        >
          <span>{toast.text}</span>
          <button onClick={() => setToast(null)} className="text-xs font-semibold opacity-70 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {unresolved.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          {unresolved.length} annotation{unresolved.length > 1 ? "s" : ""} couldn't be matched to the poem text (the AI may have
          paraphrased). They're still listed on the right marked “not found”.
        </div>
      )}

      {/* Poem + annotations */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <article className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
          {(title || author) && (
            <header className="mb-8 border-b border-stone-100 pb-6">
              {title && <h2 className="font-display text-3xl font-semibold text-stone-900">{title}</h2>}
              {author && <p className="mt-1 font-serif text-lg italic text-stone-500">{author}</p>}
            </header>
          )}
          <PoemView
            poem={poem}
            items={visibleItems}
            activeId={activeId}
            onSelect={setActiveId}
            toolEnabled={toolOn}
            busy={busy}
            onAnnotateSelection={annotateSelection}
          />
          {analysis.annotations.length === 0 && (
            <div className="mt-8 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">
              No annotations yet.{" "}
              <button onClick={() => goTo("prompt")} className="font-semibold text-stone-900 underline">
                Generate a prompt &amp; import AI JSON
              </button>
              , or switch on the AI highlight tool above and select some text.
            </div>
          )}
        </article>

        <aside className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]">
          <div className="flex max-h-[70vh] flex-col lg:max-h-[calc(100vh-2rem)]">
            <AnnotationList
              annotations={resolved}
              activeId={activeId}
              onSelect={setActiveId}
              onDelete={(id) => {
                setAnalysis({ ...analysis, annotations: analysis.annotations.filter((a) => a.id !== id) });
                setActiveId(null);
              }}
              hidden={hidden}
              toggleCategory={toggleCategory}
            />
          </div>
        </aside>
      </div>

      <Insights
        analysis={analysis}
        annotations={resolved}
        onSaveAnnot={onSaveAnnot}
        onPrint={onPrint}
        onReset={() => {
          if (confirm("Clear the whole analysis (annotations, summary, themes…)?")) {
            setAnalysis({ annotations: [] });
            setActiveId(null);
          }
        }}
      />
    </div>
  );
}
