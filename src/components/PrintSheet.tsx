import { Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Analysis, CategoryId, ResolvedAnnotation } from "../types";
import { CATEGORIES, CATEGORY_IDS } from "../lib/categories";
import { cn } from "../utils/cn";

export type PrintPalette = "color" | "bw";
export type PrintOrientation = "portrait" | "landscape";
export type PrintDensity = "compact" | "standard";

export interface PrintOptions {
  palette: PrintPalette;
  orientation: PrintOrientation;
  density: PrintDensity;
  includeEffect: boolean;
  showNumbers: boolean;
  onlyVisibleCategories: boolean;
  includeAnalysis: boolean;
}

interface Props {
  title?: string;
  author?: string;
  level?: string;
  poem: string;
  annotations: ResolvedAnnotation[];
  hiddenCategories: Set<CategoryId>;
  analysis: Analysis;
  options: PrintOptions;
}

interface ColorTheme {
  highlightBg: string;
  underline: string;
  stroke: string;
  cardBorder: string;
  cardAccent: string;
  badgeBg: string;
  badgeText: string;
  dot: string;
}

const COLOR_THEMES: Record<CategoryId, ColorTheme> = {
  imagery: {
    highlightBg: "rgba(186, 230, 253, 0.55)",
    underline: "1.5px solid #0284c7",
    stroke: "#0284c7",
    cardBorder: "#7dd3fc",
    cardAccent: "#0284c7",
    badgeBg: "#f0f9ff",
    badgeText: "#0369a1",
    dot: "#0ea5e9",
  },
  figurative: {
    highlightBg: "rgba(221, 214, 254, 0.55)",
    underline: "1.5px solid #7c3aed",
    stroke: "#7c3aed",
    cardBorder: "#c4b5fd",
    cardAccent: "#7c3aed",
    badgeBg: "#f5f3ff",
    badgeText: "#6d28d9",
    dot: "#8b5cf6",
  },
  sound: {
    highlightBg: "rgba(254, 240, 138, 0.65)",
    underline: "1.5px solid #ca8a04",
    stroke: "#ca8a04",
    cardBorder: "#fde047",
    cardAccent: "#ca8a04",
    badgeBg: "#fefce8",
    badgeText: "#a16207",
    dot: "#eab308",
  },
  structure: {
    highlightBg: "rgba(167, 243, 208, 0.55)",
    underline: "1.5px solid #059669",
    stroke: "#059669",
    cardBorder: "#6ee7b7",
    cardAccent: "#059669",
    badgeBg: "#ecfdf5",
    badgeText: "#047857",
    dot: "#10b981",
  },
  diction: {
    highlightBg: "rgba(254, 205, 211, 0.55)",
    underline: "1.5px solid #e11d48",
    stroke: "#e11d48",
    cardBorder: "#fda4af",
    cardAccent: "#e11d48",
    badgeBg: "#fff1f2",
    badgeText: "#be123c",
    dot: "#f43f5e",
  },
  symbolism: {
    highlightBg: "rgba(245, 208, 254, 0.55)",
    underline: "1.5px solid #c026d3",
    stroke: "#c026d3",
    cardBorder: "#f0abfc",
    cardAccent: "#c026d3",
    badgeBg: "#fdf4ff",
    badgeText: "#a21caf",
    dot: "#d946ef",
  },
  theme: {
    highlightBg: "rgba(254, 215, 170, 0.58)",
    underline: "1.5px solid #ea580c",
    stroke: "#ea580c",
    cardBorder: "#fdba74",
    cardAccent: "#ea580c",
    badgeBg: "#fff7ed",
    badgeText: "#c2410c",
    dot: "#f97316",
  },
  other: {
    highlightBg: "rgba(226, 232, 240, 0.7)",
    underline: "1.5px solid #475569",
    stroke: "#475569",
    cardBorder: "#cbd5e1",
    cardAccent: "#475569",
    badgeBg: "#f8fafc",
    badgeText: "#334155",
    dot: "#64748b",
  },
};

interface BWTheme {
  symbol: string;
  underlineCss: React.CSSProperties;
  dashArray?: string;
  stroke: string;
}

const BW_THEMES: Record<CategoryId, BWTheme> = {
  imagery: {
    symbol: "◆",
    underlineCss: { borderBottom: "1.5px solid #1c1917" },
    stroke: "#1c1917",
  },
  figurative: {
    symbol: "●",
    underlineCss: { borderBottom: "1.5px dashed #1c1917" },
    dashArray: "4 2.5",
    stroke: "#292524",
  },
  sound: {
    symbol: "≈",
    underlineCss: {
      textDecorationLine: "underline",
      textDecorationStyle: "wavy",
      textDecorationColor: "#1c1917",
      textUnderlineOffset: "3px",
    },
    dashArray: "2 2",
    stroke: "#292524",
  },
  structure: {
    symbol: "═",
    underlineCss: { borderBottom: "3px double #1c1917" },
    stroke: "#1c1917",
  },
  diction: {
    symbol: "▲",
    underlineCss: { borderBottom: "1.5px dotted #1c1917" },
    dashArray: "1.5 2",
    stroke: "#44403c",
  },
  symbolism: {
    symbol: "★",
    underlineCss: { borderBottom: "2.5px solid #1c1917" },
    stroke: "#1c1917",
  },
  theme: {
    symbol: "■",
    underlineCss: { borderBottom: "1.5px dashed #57534e" },
    dashArray: "5 2 1.5 2",
    stroke: "#44403c",
  },
  other: {
    symbol: "○",
    underlineCss: { borderBottom: "1px solid #78716c" },
    dashArray: "3 3",
    stroke: "#57534e",
  },
};

interface ArrowGeom {
  id: string;
  category: CategoryId;
  path: string;
  startX: number;
  startY: number;
}

interface DiagramLayout {
  sideOf: Record<string, "left" | "right">;
  cardTops: Record<string, number>;
  arrows: ArrowGeom[];
  diagramHeight: number;
}

const prettyKey = (k: string) =>
  k
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

export function PrintSheet({
  title,
  author,
  level,
  poem,
  annotations,
  hiddenCategories,
  analysis,
  options,
}: Props) {
  const isBW = options.palette === "bw";
  const isLandscape = options.orientation === "landscape";
  const isCompact = options.density === "compact";

  // Printable A4 width minus 8mm page margins on each side: portrait ~733px, landscape ~1062px
  const sheetWidth = isLandscape ? 1060 : 732;
  const colWidth = isLandscape ? (isCompact ? 275 : 292) : isCompact ? 182 : 190;
  const gutterWidth = isLandscape ? 28 : 22;

  const diagramRef = useRef<HTMLDivElement>(null);
  const poemWrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeAnnotations = useMemo(() => {
    const filtered = options.onlyVisibleCategories
      ? annotations.filter((a) => !hiddenCategories.has(a.category))
      : annotations;
    return [...filtered].sort(
      (a, b) => (a.range?.[0] ?? Infinity) - (b.range?.[0] ?? Infinity),
    );
  }, [annotations, hiddenCategories, options.onlyVisibleCategories]);

  const anchored = useMemo(
    () =>
      activeAnnotations.filter(
        (a): a is ResolvedAnnotation & { range: [number, number] } => a.range !== null,
      ),
    [activeAnnotations],
  );
  const unanchored = useMemo(
    () => activeAnnotations.filter((a) => a.range === null),
    [activeAnnotations],
  );

  const numberById = useMemo(() => {
    const map: Record<string, number> = {};
    anchored.forEach((a, idx) => {
      map[a.id] = idx + 1;
    });
    return map;
  }, [anchored]);

  const usedCategories = useMemo(
    () => CATEGORY_IDS.filter((c) => activeAnnotations.some((a) => a.category === c)),
    [activeAnnotations],
  );

  const poemLines = useMemo(() => {
    const out: { start: number; end: number; text: string }[] = [];
    let pos = 0;
    for (const raw of poem.split("\n")) {
      out.push({ start: pos, end: pos + raw.length, text: raw });
      pos += raw.length + 1;
    }
    return out;
  }, [poem]);

  const [layout, setLayout] = useState<DiagramLayout>(() => {
    const sideOf: Record<string, "left" | "right"> = {};
    anchored.forEach((a, i) => {
      sideOf[a.id] = i % 2 === 0 ? "left" : "right";
    });
    return { sideOf, cardTops: {}, arrows: [], diagramHeight: 300 };
  });

  const computeLayout = useCallback(() => {
    const diagramEl = diagramRef.current;
    const poemEl = poemWrapRef.current;
    if (!diagramEl || !poemEl) return;

    const dRect = diagramEl.getBoundingClientRect();
    if (dRect.width <= 0 || diagramEl.offsetWidth <= 0) return;
    const scale = dRect.width / diagramEl.offsetWidth;

    const normalizeRect = (r: DOMRect) => {
      const left = (r.left - dRect.left) / scale;
      const right = (r.right - dRect.left) / scale;
      const top = (r.top - dRect.top) / scale;
      const bottom = (r.bottom - dRect.top) / scale;
      return {
        left,
        right,
        top,
        bottom,
        midX: (left + right) / 2,
        midY: (top + bottom) / 2,
      };
    };

    const poemRect = normalizeRect(poemEl.getBoundingClientRect());

    // Measure visual line rects inside the poem for edge-vs-interior arrow routing
    const visualLineRects: ReturnType<typeof normalizeRect>[] = [];
    poemEl.querySelectorAll<HTMLElement>("[data-poem-line]").forEach((lineEl) => {
      const range = document.createRange();
      range.selectNodeContents(lineEl);
      for (const r of Array.from(range.getClientRects())) {
        if (r.width > 0 && r.height > 0) visualLineRects.push(normalizeRect(r));
      }
    });

    // Collect quote rects per annotation id
    const quoteSpans = Array.from(diagramEl.querySelectorAll<HTMLElement>("[data-print-quote]"));
    const rectsById: Record<string, ReturnType<typeof normalizeRect>[]> = {};
    for (const span of quoteSpans) {
      const ids = (span.dataset.printQuote ?? "").split(/\s+/).filter(Boolean);
      const clientRects = Array.from(span.getClientRects()).filter(
        (r) => r.width > 0 && r.height > 0,
      );
      if (!clientRects.length) continue;
      const norm = clientRects.map(normalizeRect);
      for (const id of ids) {
        if (!rectsById[id]) rectsById[id] = [];
        rectsById[id].push(...norm);
      }
    }

    // Measure card heights
    const cardHeights: Record<string, number> = {};
    for (const a of anchored) {
      const el = cardRefs.current[a.id];
      cardHeights[a.id] = el ? el.offsetHeight : 64;
    }

    // Balanced placement on Left / Right margins aligned near quote Y
    const cardGap = isCompact ? 6 : 9;
    let leftCursor = 0;
    let rightCursor = 0;
    const sideOf: Record<string, "left" | "right"> = {};
    const cardTops: Record<string, number> = {};

    anchored.forEach((a, idx) => {
      const qRects = rectsById[a.id] ?? [];
      const h = cardHeights[a.id] ?? 64;
      const targetMidY = qRects.length
        ? qRects.reduce((sum, r) => sum + r.midY, 0) / qRects.length
        : idx * 40;
      const idealTop = Math.max(0, targetMidY - h / 2);

      const leftTop = Math.max(idealTop, leftCursor);
      const rightTop = Math.max(idealTop, rightCursor);
      const leftDist = Math.abs(leftTop + h / 2 - targetMidY);
      const rightDist = Math.abs(rightTop + h / 2 - targetMidY);

      let side: "left" | "right";
      if (Math.abs(leftDist - rightDist) < 10) {
        side = leftCursor <= rightCursor ? "left" : "right";
      } else {
        side = leftDist <= rightDist ? "left" : "right";
      }

      sideOf[a.id] = side;
      if (side === "left") {
        cardTops[a.id] = leftTop;
        leftCursor = leftTop + h + cardGap;
      } else {
        cardTops[a.id] = rightTop;
        rightCursor = rightTop + h + cardGap;
      }
    });

    const poemBottom = poemEl.offsetTop + poemEl.offsetHeight;
    const diagramHeight = Math.max(poemBottom + 8, leftCursor, rightCursor, 180);

    // Compute arrows
    const arrows: ArrowGeom[] = [];
    for (const a of anchored) {
      const qRects = rectsById[a.id];
      if (!qRects?.length) continue;
      const side = sideOf[a.id];
      const top = cardTops[a.id] ?? 0;
      const h = cardHeights[a.id] ?? 64;
      const cardMidY = top + h / 2;

      // Pick the fragment rect closest vertically to the card
      const targetRect = [...qRects].sort(
        (r1, r2) => Math.abs(r1.midY - cardMidY) - Math.abs(r2.midY - cardMidY),
      )[0];

      // Find matching visual line to know if target is at outer edge or interior
      let lineRect = targetRect;
      let bestOverlap = -1;
      for (const lr of visualLineRects) {
        const overlap =
          Math.min(lr.bottom, targetRect.bottom) - Math.max(lr.top, targetRect.top);
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          lineRect = lr;
        }
      }

      const cardX = side === "left" ? colWidth : sheetWidth - colWidth;
      const clampY = (y: number) =>
        Math.max(top + 10, Math.min(top + h - 10, y));

      const atOuterEdge =
        side === "left"
          ? targetRect.left <= lineRect.left + 14
          : targetRect.right >= lineRect.right - 14;

      if (atOuterEdge) {
        const targetX = side === "left" ? targetRect.left - 3 : targetRect.right + 3;
        const targetY = targetRect.midY;
        const startY = clampY(targetY);
        const dx = targetX - cardX;
        const path = `M ${cardX.toFixed(1)} ${startY.toFixed(1)} C ${(cardX + dx * 0.55).toFixed(1)} ${startY.toFixed(1)}, ${(cardX + dx * 0.45).toFixed(1)} ${targetY.toFixed(1)}, ${targetX.toFixed(1)} ${targetY.toFixed(1)}`;
        arrows.push({ id: a.id, category: a.category, path, startX: cardX, startY });
      } else {
        // Interior word: curve smoothly through inter-line space to top or bottom of highlight
        const isAbove = cardMidY <= targetRect.midY;
        const targetX = targetRect.midX;
        const targetY = isAbove ? targetRect.top - 1 : targetRect.bottom + 1;
        const startY = clampY(targetY);
        const gutterX = side === "left" ? poemRect.left - 8 : poemRect.right + 8;
        const approachY = targetY + (isAbove ? -22 : 22);
        const path = `M ${cardX.toFixed(1)} ${startY.toFixed(1)} C ${gutterX.toFixed(1)} ${startY.toFixed(1)}, ${targetX.toFixed(1)} ${approachY.toFixed(1)}, ${targetX.toFixed(1)} ${targetY.toFixed(1)}`;
        arrows.push({ id: a.id, category: a.category, path, startX: cardX, startY });
      }
    }

    setLayout({ sideOf, cardTops, arrows, diagramHeight });
  }, [anchored, colWidth, isCompact, options.includeEffect, options.palette, options.showNumbers, sheetWidth]);

  useLayoutEffect(() => {
    computeLayout();
    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) computeLayout();
    });
    const ro = new ResizeObserver(() => computeLayout());
    if (diagramRef.current) ro.observe(diagramRef.current);
    const onBeforePrint = () => computeLayout();
    window.addEventListener("beforeprint", onBeforePrint);
    return () => {
      cancelled = true;
      ro.disconnect();
      window.removeEventListener("beforeprint", onBeforePrint);
    };
  }, [computeLayout]);

  const hasSecondaryPages =
    options.includeAnalysis &&
    Boolean(
      analysis.summary ||
        (analysis.overview && Object.keys(analysis.overview).length > 0) ||
        analysis.themes?.length ||
        analysis.keyIdeas?.length ||
        analysis.interestingQuotes?.length ||
        analysis.structure?.length ||
        analysis.questions?.length ||
        analysis.glossary?.length,
    );

  const leftCards = anchored.filter((a) => layout.sideOf[a.id] !== "right");
  const rightCards = anchored.filter((a) => layout.sideOf[a.id] === "right");

  const renderCard = (a: ResolvedAnnotation & { range: [number, number] }) => {
    const color = COLOR_THEMES[a.category];
    const bw = BW_THEMES[a.category];
    const num = numberById[a.id];

    return (
      <div
        key={a.id}
        ref={(el) => {
          cardRefs.current[a.id] = el;
        }}
        style={{
          position: "absolute",
          top: `${layout.cardTops[a.id] ?? 0}px`,
          left: 0,
          right: 0,
          borderColor: isBW ? "#44403c" : color.cardBorder,
          borderLeftWidth: layout.sideOf[a.id] === "right" ? "3px" : "1px",
          borderRightWidth: layout.sideOf[a.id] === "left" ? "3px" : "1px",
          borderLeftColor: isBW ? "#1c1917" : layout.sideOf[a.id] === "right" ? color.cardAccent : color.cardBorder,
          borderRightColor: isBW ? "#1c1917" : layout.sideOf[a.id] === "left" ? color.cardAccent : color.cardBorder,
        }}
        className={cn(
          "break-inside-avoid rounded-lg border bg-white",
          isCompact ? "px-2 py-1.5" : "px-2.5 py-2",
        )}
      >
        <div className="flex flex-wrap items-center gap-1">
          {options.showNumbers && (
            <span
              style={
                isBW
                  ? { backgroundColor: "#1c1917", color: "#ffffff" }
                  : { backgroundColor: color.dot, color: "#ffffff" }
              }
              className="inline-flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[8px] font-bold leading-none"
            >
              {num}
            </span>
          )}
          <span
            className={cn(
              "font-semibold leading-tight text-stone-900",
              isCompact ? "text-[9.5px]" : "text-[10.5px]",
            )}
          >
            {a.technique}
          </span>
          <span
            style={
              isBW
                ? { borderColor: "#78716c", color: "#292524" }
                : {
                    backgroundColor: color.badgeBg,
                    color: color.badgeText,
                    borderColor: color.cardBorder,
                  }
            }
            className="ml-auto rounded border px-1 py-px text-[7.5px] font-semibold uppercase tracking-wide"
          >
            {isBW ? `${bw.symbol} ` : ""}
            {CATEGORIES[a.category].label.split(" ")[0]}
          </span>
        </div>

        <p
          className={cn(
            "mt-0.5 font-serif italic leading-tight text-stone-500",
            isCompact ? "text-[8.5px]" : "text-[9.5px]",
          )}
        >
          “{a.quote}”
        </p>

        {a.explanation && (
          <p
            className={cn(
              "mt-1 leading-snug text-stone-800",
              isCompact ? "text-[8.5px]" : "text-[9.5px]",
            )}
          >
            {a.explanation}
          </p>
        )}

        {options.includeEffect && a.effect && (
          <p
            className={cn(
              "mt-0.5 leading-snug text-stone-600",
              isCompact ? "text-[8.5px]" : "text-[9.5px]",
            )}
          >
            <span className="font-semibold text-stone-900">Effect: </span>
            {a.effect}
          </p>
        )}
      </div>
    );
  };

  return (
    <div
      style={{ width: `${sheetWidth}px` }}
      className={cn(
        "mx-auto bg-white text-stone-900",
        isBW && "print-bw-sheet",
      )}
    >
      {/* Page 1: Poem surrounded by arrow-linked marginalia */}
      <section className="space-y-3">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-300 pb-2.5">
          <div>
            <h1
              className={cn(
                "font-display font-semibold tracking-tight text-stone-900",
                isCompact ? "text-xl" : "text-2xl",
              )}
            >
              {title || "Annotated Poem"}
            </h1>
            {author && (
              <p className="font-serif text-sm italic text-stone-600">{author}</p>
            )}
          </div>
          <div className="text-right text-[10px] text-stone-500">
            <p className="font-semibold uppercase tracking-wider text-stone-700">
              Marginalia{level ? ` · ${level}` : ""}
            </p>
            <p>
              {anchored.length} annotation{anchored.length === 1 ? "" : "s"}
              {unanchored.length > 0 ? ` (+${unanchored.length} unanchored)` : ""}
            </p>
          </div>
        </header>

        {usedCategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-stone-200 pb-2">
            {usedCategories.map((c) => {
              const color = COLOR_THEMES[c];
              const bw = BW_THEMES[c];
              return (
                <span
                  key={c}
                  style={
                    isBW
                      ? { borderColor: "#57534e", color: "#1c1917" }
                      : {
                          backgroundColor: color.badgeBg,
                          borderColor: color.cardBorder,
                          color: color.badgeText,
                        }
                  }
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-medium"
                >
                  {isBW ? (
                    <span className="font-bold">{bw.symbol}</span>
                  ) : (
                    <span
                      style={{ backgroundColor: color.dot }}
                      className="h-1.5 w-1.5 rounded-full"
                    />
                  )}
                  {CATEGORIES[c].label}
                </span>
              );
            })}
          </div>
        )}

        {/* Diagram: Left margin | Poem | Right margin + SVG Arrow Overlay */}
        <div
          ref={diagramRef}
          style={{ minHeight: `${layout.diagramHeight}px` }}
          className="relative flex items-start"
        >
          {/* Left Margin Column */}
          <div
            style={{ width: `${colWidth}px`, height: `${layout.diagramHeight}px` }}
            className="relative shrink-0"
          >
            {leftCards.map(renderCard)}
          </div>

          {/* Center Poem */}
          <div
            style={{ paddingLeft: `${gutterWidth}px`, paddingRight: `${gutterWidth}px` }}
            className="min-w-0 flex-1 pt-2"
          >
            <div
              ref={poemWrapRef}
              className={cn(
                "font-serif text-stone-900",
                isCompact
                  ? "text-[11.5px] leading-[1.95]"
                  : "text-[12.5px] leading-[2.05]",
              )}
            >
              {poemLines.map((line) => {
                if (!line.text.length) {
                  return <div key={line.start} className="h-[0.75em]" aria-hidden="true" />;
                }
                const pts = new Set<number>([line.start, line.end]);
                anchored.forEach((a) => {
                  const s = Math.max(line.start, Math.min(line.end, a.range[0]));
                  const e = Math.max(line.start, Math.min(line.end, a.range[1]));
                  if (e > s) {
                    pts.add(s);
                    pts.add(e);
                  }
                });
                const sorted = [...pts].sort((a, b) => a - b);
                const segs: {
                  s: number;
                  e: number;
                  cover: (ResolvedAnnotation & { range: [number, number] })[];
                }[] = [];
                for (let k = 0; k < sorted.length - 1; k++) {
                  const s = sorted[k];
                  const e = sorted[k + 1];
                  if (e <= s) continue;
                  segs.push({
                    s,
                    e,
                    cover: anchored.filter((a) => a.range[0] <= s && a.range[1] >= e),
                  });
                }

                return (
                  <div key={line.start} data-poem-line="1" className="break-words">
                    {segs.map(({ s, e, cover }) => {
                      const text = poem.slice(s, e);
                      if (!cover.length) return <span key={s}>{text}</span>;
                      const primary = [...cover].sort(
                        (a, b) => a.range[1] - a.range[0] - (b.range[1] - b.range[0]),
                      )[0];
                      const color = COLOR_THEMES[primary.category];
                      const bw = BW_THEMES[primary.category];
                      const endingHere = options.showNumbers
                        ? cover.filter((c) => c.range[1] === e)
                        : [];

                      return (
                        <Fragment key={s}>
                          <span
                            data-print-quote={cover.map((c) => c.id).join(" ")}
                            style={
                              isBW
                                ? {
                                    backgroundColor: "rgba(0, 0, 0, 0.055)",
                                    borderRadius: "2px",
                                    ...bw.underlineCss,
                                  }
                                : {
                                    backgroundColor: color.highlightBg,
                                    borderBottom: color.underline,
                                    borderRadius: "2px",
                                  }
                            }
                          >
                            {text}
                          </span>
                          {endingHere.length > 0 && (
                            <sup className="ml-0.5 font-sans text-[7.5px] font-bold text-stone-700">
                              {endingHere.map((c) => numberById[c.id]).join(",")}
                            </sup>
                          )}
                        </Fragment>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Margin Column */}
          <div
            style={{ width: `${colWidth}px`, height: `${layout.diagramHeight}px` }}
            className="relative shrink-0"
          >
            {rightCards.map(renderCard)}
          </div>

          {/* SVG Arrow Overlay */}
          <svg
            width={sheetWidth}
            height={layout.diagramHeight}
            viewBox={`0 0 ${sheetWidth} ${layout.diagramHeight}`}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            <defs>
              {CATEGORY_IDS.map((c) => {
                const stroke = isBW ? BW_THEMES[c].stroke : COLOR_THEMES[c].stroke;
                return (
                  <marker
                    key={c}
                    id={`arrow-${options.palette}-${c}`}
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill={stroke} />
                  </marker>
                );
              })}
            </defs>
            {layout.arrows.map((ar) => {
              const stroke = isBW ? BW_THEMES[ar.category].stroke : COLOR_THEMES[ar.category].stroke;
              const dash = isBW ? BW_THEMES[ar.category].dashArray : undefined;
              return (
                <g key={ar.id} opacity={isBW ? 0.92 : 0.85}>
                  <circle cx={ar.startX} cy={ar.startY} r="2.2" fill={stroke} />
                  <path
                    d={ar.path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="1.25"
                    strokeDasharray={dash}
                    markerEnd={`url(#arrow-${options.palette}-${ar.category})`}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {unanchored.length > 0 && (
          <div className="break-inside-avoid rounded-lg border border-stone-300 bg-stone-50 p-2.5">
            <p className="text-[9.5px] font-semibold uppercase tracking-wider text-stone-600">
              Additional notes (quote not matched in poem text)
            </p>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              {unanchored.map((a) => (
                <div key={a.id} className="text-[9.5px] leading-snug text-stone-800">
                  <span className="font-semibold">{a.technique}</span>{" "}
                  <span className="font-serif italic text-stone-600">“{a.quote}”</span>
                  {a.explanation ? ` — ${a.explanation}` : ""}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Page 2+: Study notes & analysis */}
      {hasSecondaryPages && (
        <section className="mt-6 space-y-4 border-t border-stone-200 pt-5 print:mt-0 print:border-t-0 print:pt-0 [break-before:page]">
          <header className="flex items-end justify-between border-b border-stone-300 pb-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                {title ? `${title} — Analysis & Notes` : "Analysis & Study Notes"}
              </h2>
              {author && <p className="font-serif text-xs italic text-stone-600">{author}</p>}
            </div>
            <span className="text-[9px] font-semibold uppercase tracking-wider text-stone-500">
              Marginalia
            </span>
          </header>

          {analysis.summary && (
            <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
              <h3 className="font-display text-sm font-semibold text-stone-900">Summary</h3>
              <p className="mt-1 whitespace-pre-line font-serif text-xs leading-relaxed text-stone-800">
                {analysis.summary}
              </p>
            </div>
          )}

          {analysis.overview && Object.keys(analysis.overview).length > 0 && (
            <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
              <h3 className="font-display text-sm font-semibold text-stone-900">Overview</h3>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                {Object.entries(analysis.overview).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[9px] font-semibold uppercase tracking-wider text-stone-500">
                      {prettyKey(k)}
                    </dt>
                    <dd className="text-[11px] leading-snug text-stone-800">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {(analysis.themes?.length || analysis.keyIdeas?.length) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {analysis.themes?.length ? (
                <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
                  <h3 className="font-display text-sm font-semibold text-stone-900">Themes</h3>
                  <ul className="mt-2 space-y-2">
                    {analysis.themes.map((t, i) => (
                      <li
                        key={i}
                        style={{ borderLeftColor: isBW ? "#1c1917" : "#fb923c" }}
                        className="border-l-2 pl-2.5"
                      >
                        <p className="text-[11px] font-semibold text-stone-900">{t.theme}</p>
                        {t.explanation && (
                          <p className="text-[10.5px] leading-snug text-stone-700">{t.explanation}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {analysis.keyIdeas?.length ? (
                <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
                  <h3 className="font-display text-sm font-semibold text-stone-900">Key ideas</h3>
                  <ul className="mt-2 space-y-2">
                    {analysis.keyIdeas.map((k, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-stone-900 text-[9px] font-semibold text-white">
                          {i + 1}
                        </span>
                        <div>
                          <p className="text-[11px] font-semibold text-stone-900">{k.idea}</p>
                          {k.explanation && (
                            <p className="text-[10.5px] leading-snug text-stone-700">{k.explanation}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}

          {analysis.interestingQuotes?.length ? (
            <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
              <h3 className="font-display text-sm font-semibold text-stone-900">Interesting quotes</h3>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {analysis.interestingQuotes.map((q, i) => (
                  <blockquote
                    key={i}
                    style={{ backgroundColor: isBW ? "#f5f5f4" : "#fffbeb" }}
                    className="rounded-md border border-stone-200 p-2.5"
                  >
                    <p className="font-serif text-xs italic leading-snug text-stone-900">
                      “{q.quote}”
                    </p>
                    {q.why && (
                      <p className="mt-1 text-[10.5px] leading-snug text-stone-700">{q.why}</p>
                    )}
                  </blockquote>
                ))}
              </div>
            </div>
          ) : null}

          {analysis.structure?.length ? (
            <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
              <h3 className="font-display text-sm font-semibold text-stone-900">Structure</h3>
              <ol className="mt-2 space-y-1.5">
                {analysis.structure.map((s, i) => (
                  <li key={i} className="grid gap-1 sm:grid-cols-[130px_1fr] sm:gap-3">
                    <div>
                      <p className="text-[11px] font-semibold text-stone-900">{s.label}</p>
                      {s.lines && <p className="text-[9.5px] text-stone-500">Lines {s.lines}</p>}
                    </div>
                    <p className="text-[10.5px] leading-snug text-stone-700">{s.summary}</p>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {(analysis.questions?.length || analysis.glossary?.length) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {analysis.questions?.length ? (
                <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
                  <h3 className="font-display text-sm font-semibold text-stone-900">
                    Discussion questions
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[10.5px] leading-snug text-stone-800">
                    {analysis.questions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {analysis.glossary?.length ? (
                <div className="break-inside-avoid rounded-lg border border-stone-300 p-3">
                  <h3 className="font-display text-sm font-semibold text-stone-900">Glossary</h3>
                  <dl className="mt-2 space-y-1.5">
                    {analysis.glossary.map((g, i) => (
                      <div key={i} className="text-[10.5px] leading-snug">
                        <dt className="inline font-semibold text-stone-900">{g.term}</dt>
                        <dd className="inline text-stone-700"> — {g.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
