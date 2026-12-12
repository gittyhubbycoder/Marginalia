import { useEffect, useMemo, useRef, useState } from "react";
import type { ResolvedAnnotation } from "../types";
import { CATEGORIES } from "../lib/categories";
import { cn } from "../utils/cn";
import { Spinner } from "./PromptStep";

type Item = ResolvedAnnotation & { range: [number, number] };

interface Props {
  poem: string;
  items: Item[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  toolEnabled: boolean;
  busy: boolean;
  onAnnotateSelection: (start: number, end: number, text: string) => void;
}

interface Pending {
  start: number;
  end: number;
  text: string;
  top: number;
  left: number;
}

export function PoemView({ poem, items, activeId, onSelect, toolEnabled, busy, onAnnotateSelection }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const segments = useMemo(() => {
    const pts = new Set<number>([0, poem.length]);
    items.forEach((i) => {
      pts.add(Math.max(0, Math.min(poem.length, i.range[0])));
      pts.add(Math.max(0, Math.min(poem.length, i.range[1])));
    });
    const sorted = [...pts].sort((a, b) => a - b);
    const out: { s: number; e: number; cover: Item[] }[] = [];
    for (let k = 0; k < sorted.length - 1; k++) {
      const s = sorted[k];
      const e = sorted[k + 1];
      if (e <= s) continue;
      out.push({ s, e, cover: items.filter((i) => i.range[0] <= s && i.range[1] >= e) });
    }
    return out;
  }, [poem, items]);

  // Track text selection for the AI highlight tool
  useEffect(() => {
    if (!toolEnabled) {
      setPending(null);
      return;
    }
    const read = () => {
      const el = ref.current;
      const sel = window.getSelection();
      if (!el || !sel || sel.rangeCount === 0 || sel.isCollapsed) return setPending(null);
      const r = sel.getRangeAt(0);
      if (!el.contains(r.commonAncestorContainer)) return setPending(null);
      const pre = document.createRange();
      pre.selectNodeContents(el);
      pre.setEnd(r.startContainer, r.startOffset);
      let start = pre.toString().length;
      let end = start + r.toString().length;
      end = Math.min(end, poem.length);
      let text = poem.slice(start, end);
      const lead = text.length - text.trimStart().length;
      start += lead;
      text = text.trim();
      end = start + text.length;
      if (!text) return setPending(null);
      const rect = r.getBoundingClientRect();
      const top = rect.top > 64 ? rect.top - 52 : rect.bottom + 10;
      const left = Math.max(110, Math.min(window.innerWidth - 110, rect.left + rect.width / 2));
      setPending({ start, end, text, top, left });
    };
    const onUp = () => setTimeout(read, 10);
    const hide = () => setPending(null);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("keyup", onUp);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("keyup", onUp);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [toolEnabled, poem]);

  const handleClick = (cover: Item[]) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    const idx = cover.findIndex((c) => c.id === activeId);
    if (idx === -1) {
      const shortest = [...cover].sort((a, b) => a.range[1] - a.range[0] - (b.range[1] - b.range[0]))[0];
      onSelect(shortest.id);
    } else if (cover.length === 1) {
      onSelect(null);
    } else {
      onSelect(cover[(idx + 1) % cover.length].id);
    }
  };

  return (
    <>
      <div
        ref={ref}
        className={cn(
          "whitespace-pre-wrap break-words font-serif text-[1.2rem] leading-[2.1rem] text-stone-900 sm:text-[1.3rem] sm:leading-[2.3rem]",
          toolEnabled && "cursor-text",
        )}
      >
        {segments.map(({ s, e, cover }) => {
          const text = poem.slice(s, e);
          if (!cover.length) return <span key={s}>{text}</span>;
          const active = cover.find((c) => c.id === activeId);
          const primary =
            active ?? [...cover].sort((a, b) => a.range[1] - a.range[0] - (b.range[1] - b.range[0]))[0];
          const cat = CATEGORIES[primary.category];
          return (
            <span
              key={s}
              data-ann={primary.id}
              title={cover.map((c) => c.technique).join(" · ")}
              onClick={() => handleClick(cover)}
              className={cn(
                "cursor-pointer rounded-[3px] border-b-2 transition-colors",
                cat.border,
                active ? cn(cat.bgActive, "ring-2", cat.ring) : cn(cat.bg, "hover:brightness-95"),
                cover.length > 1 && "border-b-4",
              )}
            >
              {text}
            </span>
          );
        })}
      </div>

      {toolEnabled && (pending || busy) && (
        <div
          className="fixed z-40 -translate-x-1/2"
          style={{ top: pending?.top ?? 80, left: pending?.left ?? "50%" }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {busy ? (
            <div className="flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-xl">
              <Spinner /> AI is annotating…
            </div>
          ) : (
            pending && (
              <button
                onClick={() => {
                  onAnnotateSelection(pending.start, pending.end, pending.text);
                  window.getSelection()?.removeAllRanges();
                  setPending(null);
                }}
                className="flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-xl ring-4 ring-amber-300/60 transition hover:bg-stone-700"
              >
                ✦ Annotate selection with AI
              </button>
            )
          )}
        </div>
      )}
    </>
  );
}
