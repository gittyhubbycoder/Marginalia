import { useMemo, useState } from "react";
import type { Analysis, ResolvedAnnotation } from "../types";
import { CATEGORIES } from "../lib/categories";
import { copyText } from "../lib/util";
import { cn } from "../utils/cn";

interface Props {
  analysis: Analysis;
  annotations: ResolvedAnnotation[];
  onReset: () => void;
  onSaveAnnot: () => void;
  onPrint: () => void;
}

const prettyKey = (k: string) => k.replace(/([A-Z])/g, " $1").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6", className)}>
      <h3 className="mb-3 font-display text-lg font-semibold text-stone-900">{title}</h3>
      {children}
    </section>
  );
}

export function Insights({ analysis, annotations, onReset, onSaveAnnot, onPrint }: Props) {
  const [copied, setCopied] = useState(false);
  const tally = useMemo(() => {
    const map = new Map<string, { name: string; count: number; category: ResolvedAnnotation["category"] }>();
    annotations.forEach((a) => {
      const key = a.technique.toLowerCase();
      const cur = map.get(key);
      if (cur) cur.count++;
      else map.set(key, { name: a.technique, count: 1, category: a.category });
    });
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [annotations]);

  const hasAnything =
    analysis.summary || analysis.overview || analysis.themes || analysis.keyIdeas || analysis.interestingQuotes ||
    analysis.structure || analysis.questions || analysis.glossary || tally.length;

  if (!hasAnything) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-8 text-center text-sm text-stone-500">
        Import an AI analysis to see the summary, themes, key ideas and interesting quotes here.
      </div>
    );
  }

  const exportJson = async () => {
    const data = {
      ...analysis,
      annotations: annotations.map(({ range: _r, id: _i, source: _s, start: _st, end: _e, ...rest }) => rest),
    };
    const ok = await copyText(JSON.stringify(data, null, 2));
    setCopied(ok);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold text-stone-900">Analysis</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onPrint}
            className="rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-900 hover:bg-stone-900 hover:text-white"
          >
            Print A4 sheet
          </button>
          <button
            onClick={onSaveAnnot}
            className="rounded-full bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-stone-700"
          >
            Save .annot
          </button>
          <button onClick={exportJson} className="rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:border-stone-900">
            {copied ? "✓ Copied" : "Copy analysis as JSON"}
          </button>
          <button onClick={onReset} className="rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-red-600 hover:border-red-400">
            Clear analysis
          </button>
        </div>
      </div>

      {analysis.summary && (
        <Card title="Summary">
          <p className="whitespace-pre-line font-serif text-lg leading-relaxed text-stone-800">{analysis.summary}</p>
        </Card>
      )}

      {analysis.overview && (
        <Card title="Overview">
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(analysis.overview).map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">{prettyKey(k)}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-stone-800">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {analysis.themes && (
          <Card title="Themes">
            <ul className="space-y-3">
              {analysis.themes.map((t, i) => (
                <li key={i} className="border-l-2 border-orange-400 pl-3">
                  <p className="text-sm font-semibold text-stone-900">{t.theme}</p>
                  {t.explanation && <p className="text-sm leading-relaxed text-stone-600">{t.explanation}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}
        {analysis.keyIdeas && (
          <Card title="Key ideas">
            <ul className="space-y-3">
              {analysis.keyIdeas.map((t, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">{i + 1}</span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{t.idea}</p>
                    {t.explanation && <p className="text-sm leading-relaxed text-stone-600">{t.explanation}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      {analysis.interestingQuotes && (
        <Card title="Interesting quotes">
          <div className="grid gap-4 md:grid-cols-2">
            {analysis.interestingQuotes.map((q, i) => (
              <blockquote key={i} className="rounded-xl bg-amber-50 p-4">
                <p className="font-serif text-lg italic leading-snug text-stone-900">“{q.quote}”</p>
                {q.why && <p className="mt-2 text-sm leading-relaxed text-stone-600">{q.why}</p>}
              </blockquote>
            ))}
          </div>
        </Card>
      )}

      {tally.length > 0 && (
        <Card title="Techniques at a glance">
          <div className="flex flex-wrap gap-2">
            {tally.map((t) => (
              <span key={t.name} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium", CATEGORIES[t.category].chip)}>
                {t.name}
                <span className="rounded-full bg-white/80 px-1.5 text-[11px] font-semibold">{t.count}</span>
              </span>
            ))}
          </div>
        </Card>
      )}

      {analysis.structure && (
        <Card title="Structure">
          <ol className="space-y-3">
            {analysis.structure.map((s, i) => (
              <li key={i} className="grid gap-1 sm:grid-cols-[170px_1fr] sm:gap-4">
                <div>
                  <p className="text-sm font-semibold text-stone-900">{s.label}</p>
                  {s.lines && <p className="text-xs text-stone-400">Lines {s.lines}</p>}
                </div>
                <p className="text-sm leading-relaxed text-stone-600">{s.summary}</p>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {analysis.questions && (
          <Card title="Discussion questions">
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-700 marker:text-stone-400">
              {analysis.questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </Card>
        )}
        {analysis.glossary && (
          <Card title="Glossary">
            <dl className="space-y-2.5">
              {analysis.glossary.map((g, i) => (
                <div key={i}>
                  <dt className="inline text-sm font-semibold text-stone-900">{g.term}</dt>
                  <dd className="inline text-sm text-stone-600"> — {g.meaning}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}
      </div>
    </div>
  );
}
