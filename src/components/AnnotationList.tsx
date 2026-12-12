import { useEffect, useRef } from "react";
import type { CategoryId, ResolvedAnnotation } from "../types";
import { CATEGORIES, CATEGORY_IDS } from "../lib/categories";
import { cn } from "../utils/cn";

interface Props {
  annotations: ResolvedAnnotation[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onDelete: (id: string) => void;
  hidden: Set<CategoryId>;
  toggleCategory: (c: CategoryId) => void;
}

export function AnnotationList({ annotations, activeId, onSelect, onDelete, hidden, toggleCategory }: Props) {
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => {
    if (activeId) refs.current[activeId]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId]);

  const used = CATEGORY_IDS.filter((c) => annotations.some((a) => a.category === c));
  const visible = annotations
    .filter((a) => !hidden.has(a.category))
    .sort((a, b) => (a.range?.[0] ?? Infinity) - (b.range?.[0] ?? Infinity));

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-stone-200 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-stone-900">Annotations</h3>
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
            {visible.length}/{annotations.length}
          </span>
        </div>
        {used.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {used.map((c) => {
              const off = hidden.has(c);
              return (
                <button
                  key={c}
                  onClick={() => toggleCategory(c)}
                  title={CATEGORIES[c].hint}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition",
                    off ? "border-stone-200 bg-white text-stone-400 line-through" : CATEGORIES[c].chip,
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", off ? "bg-stone-300" : CATEGORIES[c].dot)} />
                  {CATEGORIES[c].label}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No annotations yet.</p>
        )}
      </div>

      <div className="scroll-thin flex-1 space-y-2 overflow-y-auto p-3">
        {visible.map((a, i) => {
          const cat = CATEGORIES[a.category];
          const active = a.id === activeId;
          return (
            <div
              key={a.id}
              ref={(el) => {
                refs.current[a.id] = el;
              }}
              onClick={() => onSelect(active ? null : a.id)}
              className={cn(
                "cursor-pointer rounded-xl border bg-white p-3 transition",
                active ? cn("border-2 shadow-md", cat.border) : "border-stone-200 hover:border-stone-400",
              )}
            >
              <div className="flex items-start gap-2.5">
                <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", cat.dot)} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold text-stone-900">{a.technique}</span>
                    <span className={cn("text-[11px] font-medium uppercase tracking-wide", cat.text)}>{cat.label}</span>
                    {a.source === "tool" && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">AI TOOL</span>
                    )}
                    {!a.range && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">NOT FOUND IN POEM</span>
                    )}
                  </div>
                  <p className="mt-1 font-serif text-[15px] italic leading-snug text-stone-600">“{a.quote}”</p>
                  {active && (
                    <div className="mt-2.5 space-y-2 border-t border-stone-100 pt-2.5 text-sm leading-relaxed text-stone-700">
                      {a.explanation && <p>{a.explanation}</p>}
                      {a.effect && (
                        <p>
                          <span className="font-semibold text-stone-900">Effect: </span>
                          {a.effect}
                        </p>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(a.id);
                        }}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Delete annotation
                      </button>
                    </div>
                  )}
                </div>
                <span className="text-xs tabular-nums text-stone-300">{i + 1}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
