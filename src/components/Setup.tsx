import type { Brief } from "../types";
import { DENSITY_OPTIONS, EXTRAS, LEVELS, TECHNIQUES } from "../lib/analysis";
import { cn } from "../utils/cn";

interface Props {
  brief: Brief;
  setBrief: (b: Brief) => void;
  onNext: () => void;
  onSample: () => void;
  onOpenAnnot: () => void;
}

const field =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10";

export function Setup({ brief, setBrief, onNext, onSample, onOpenAnnot }: Props) {
  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => setBrief({ ...brief, [k]: v });
  const toggleTech = (t: string) =>
    set("techniques", brief.techniques.includes(t) ? brief.techniques.filter((x) => x !== t) : [...brief.techniques, t]);
  const lineCount = brief.poem.trim() ? brief.poem.trim().split("\n").length : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Poem */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">The poem</h2>
            <p className="text-sm text-stone-500">Paste or type the text you want to annotate.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={onOpenAnnot}
              className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-900 hover:bg-stone-100"
            >
              Open .annot
            </button>
            <button
              onClick={onSample}
              className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-900 hover:bg-stone-900 hover:text-white"
            >
              ✦ Try an example
            </button>
          </div>
        </div>
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <input className={field} placeholder="Title (optional)" value={brief.title} onChange={(e) => set("title", e.target.value)} />
          <input className={field} placeholder="Author (optional)" value={brief.author} onChange={(e) => set("author", e.target.value)} />
        </div>
        <textarea
          className={cn(field, "min-h-[360px] resize-y font-serif text-lg leading-8")}
          placeholder={"Shall I compare thee to a summer's day?\nThou art more lovely and more temperate…"}
          value={brief.poem}
          onChange={(e) => set("poem", e.target.value)}
        />
        <p className="mt-2 text-xs text-stone-400">{lineCount} lines · {brief.poem.length} characters</p>
      </section>

      {/* Brief */}
      <section className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-stone-900">Your brief</h2>
          <p className="text-sm text-stone-500">Tell the AI what you want annotated.</p>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-800">What should be annotated?</label>
          <textarea
            className={cn(field, "min-h-[90px] resize-y")}
            placeholder="e.g. Focus on how the speaker's attitude to nature changes. Highlight all uses of colour imagery."
            value={brief.focus}
            onChange={(e) => set("focus", e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-800">Techniques to look for</label>
          <div className="flex flex-wrap gap-1.5">
            {TECHNIQUES.map((t) => {
              const on = brief.techniques.includes(t);
              return (
                <button
                  key={t}
                  onClick={() => toggleTech(t)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition",
                    on ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-600 hover:border-stone-500",
                  )}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-stone-400">Leave empty to let the AI choose.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-800">Level</label>
            <select className={field} value={brief.level} onChange={(e) => set("level", e.target.value)}>
              {LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-800">Annotation density</label>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1">
              {DENSITY_OPTIONS.map((d) => (
                <button
                  key={d.value}
                  title={d.hint}
                  onClick={() => set("density", d.value)}
                  className={cn(
                    "rounded-lg px-1 py-1.5 text-xs font-medium transition",
                    brief.density === d.value ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800",
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-800">Also include</label>
          <div className="grid gap-2 sm:grid-cols-2">
            {EXTRAS.map((x) => (
              <label
                key={x.id}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition",
                  brief.extras[x.id] ? "border-stone-900 bg-stone-50" : "border-stone-200 hover:border-stone-400",
                )}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-stone-900"
                  checked={brief.extras[x.id]}
                  onChange={(e) => set("extras", { ...brief.extras, [x.id]: e.target.checked })}
                />
                <span>
                  <span className="block text-sm font-medium text-stone-800">{x.label}</span>
                  <span className="block text-xs text-stone-500">{x.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <button
          disabled={!brief.poem.trim()}
          onClick={onNext}
          className="w-full rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300"
        >
          Generate prompt →
        </button>
      </section>
    </div>
  );
}
