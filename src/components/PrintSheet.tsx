import { Fragment, useMemo } from "react";
import type { Analysis, Brief, CategoryId, ResolvedAnnotation } from "../types";
import { CATEGORIES, CATEGORY_IDS } from "../lib/categories";
import { cn } from "../utils/cn";

export type PrintPalette = "color" | "bw";
export type PrintOrientation = "portrait" | "landscape";
export type PrintDensity = "compact" | "comfortable" | "spacious";
export type PrintMargins = "narrow" | "standard" | "wide";
export type AnnotationOrder = "poem" | "category" | "technique";
export type PoemHighlightMode = "highlight-refs" | "refs-only" | "plain";
export type PageBreakMode = "continuous" | "before-annotations" | "sections";

export interface PrintSectionToggles {
  brief: boolean;
  poem: boolean;
  summary: boolean;
  overview: boolean;
  themes: boolean;
  keyIdeas: boolean;
  interestingQuotes: boolean;
  techniquesTally: boolean;
  structure: boolean;
  questions: boolean;
  glossary: boolean;
  annotations: boolean;
}

export interface PrintAnnotationFields {
  numbers: boolean;
  quote: boolean;
  technique: boolean;
  category: boolean;
  explanation: boolean;
  effect: boolean;
  sourceBadge: boolean;
}

export interface PrintOptions {
  palette: PrintPalette;
  orientation: PrintOrientation;
  margins: PrintMargins;
  density: PrintDensity;
  annotationColumns: 1 | 2;
  annotationOrder: AnnotationOrder;
  poemHighlight: PoemHighlightMode;
  showLineNumbers: boolean;
  pageBreaks: PageBreakMode;
  includedCategories: CategoryId[];
  fields: PrintAnnotationFields;
  sections: PrintSectionToggles;
}

interface Props {
  brief: Brief;
  analysis: Analysis;
  annotations: ResolvedAnnotation[];
  options: PrintOptions;
}

interface ColorTheme {
  highlightBg: string;
  underline: string;
  accent: string;
  border: string;
  badgeBg: string;
  badgeText: string;
  dot: string;
}

const COLOR_THEMES: Record<CategoryId, ColorTheme> = {
  imagery: {
    highlightBg: "rgba(186, 230, 253, 0.55)",
    underline: "1.5px solid #0284c7",
    accent: "#0284c7",
    border: "#7dd3fc",
    badgeBg: "#f0f9ff",
    badgeText: "#0369a1",
    dot: "#0ea5e9",
  },
  figurative: {
    highlightBg: "rgba(221, 214, 254, 0.55)",
    underline: "1.5px solid #7c3aed",
    accent: "#7c3aed",
    border: "#c4b5fd",
    badgeBg: "#f5f3ff",
    badgeText: "#6d28d9",
    dot: "#8b5cf6",
  },
  sound: {
    highlightBg: "rgba(254, 240, 138, 0.65)",
    underline: "1.5px solid #ca8a04",
    accent: "#ca8a04",
    border: "#fde047",
    badgeBg: "#fefce8",
    badgeText: "#a16207",
    dot: "#eab308",
  },
  structure: {
    highlightBg: "rgba(167, 243, 208, 0.55)",
    underline: "1.5px solid #059669",
    accent: "#059669",
    border: "#6ee7b7",
    badgeBg: "#ecfdf5",
    badgeText: "#047857",
    dot: "#10b981",
  },
  diction: {
    highlightBg: "rgba(254, 205, 211, 0.55)",
    underline: "1.5px solid #e11d48",
    accent: "#e11d48",
    border: "#fda4af",
    badgeBg: "#fff1f2",
    badgeText: "#be123c",
    dot: "#f43f5e",
  },
  symbolism: {
    highlightBg: "rgba(245, 208, 254, 0.55)",
    underline: "1.5px solid #c026d3",
    accent: "#c026d3",
    border: "#f0abfc",
    badgeBg: "#fdf4ff",
    badgeText: "#a21caf",
    dot: "#d946ef",
  },
  theme: {
    highlightBg: "rgba(254, 215, 170, 0.58)",
    underline: "1.5px solid #ea580c",
    accent: "#ea580c",
    border: "#fdba74",
    badgeBg: "#fff7ed",
    badgeText: "#c2410c",
    dot: "#f97316",
  },
  other: {
    highlightBg: "rgba(226, 232, 240, 0.7)",
    underline: "1.5px solid #475569",
    accent: "#475569",
    border: "#cbd5e1",
    badgeBg: "#f8fafc",
    badgeText: "#334155",
    dot: "#64748b",
  },
};

const BW_THEMES: Record<CategoryId, { symbol: string; underlineCss: React.CSSProperties }> = {
  imagery: { symbol: "◆", underlineCss: { borderBottom: "1.5px solid #1c1917" } },
  figurative: { symbol: "●", underlineCss: { borderBottom: "1.5px dashed #1c1917" } },
  sound: {
    symbol: "≈",
    underlineCss: {
      textDecorationLine: "underline",
      textDecorationStyle: "wavy",
      textDecorationColor: "#1c1917",
      textUnderlineOffset: "3px",
    },
  },
  structure: { symbol: "═", underlineCss: { borderBottom: "3px double #1c1917" } },
  diction: { symbol: "▲", underlineCss: { borderBottom: "1.5px dotted #1c1917" } },
  symbolism: { symbol: "★", underlineCss: { borderBottom: "2.5px solid #1c1917" } },
  theme: { symbol: "■", underlineCss: { borderBottom: "1.5px dashed #57534e" } },
  other: { symbol: "○", underlineCss: { borderBottom: "1px solid #78716c" } },
};

const prettyKey = (k: string) =>
  k
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

export function PrintSheet({ brief, analysis, annotations, options }: Props) {
  const isBW = options.palette === "bw";
  const poem = brief.poem.replace(/\r\n/g, "\n");
  const title = brief.title || analysis.title;
  const author = brief.author || analysis.author;
  const includedSet = useMemo(() => new Set(options.includedCategories), [options.includedCategories]);

  // Poem-ordered filtered annotations (used for stable reference numbers [1], [2], ...)
  const filteredInPoemOrder = useMemo(() => {
    return annotations
      .filter((a) => includedSet.has(a.category))
      .sort((a, b) => (a.range?.[0] ?? Infinity) - (b.range?.[0] ?? Infinity));
  }, [annotations, includedSet]);

  const anchoredInPoem = useMemo(
    () =>
      filteredInPoemOrder.filter(
        (a): a is ResolvedAnnotation & { range: [number, number] } => a.range !== null,
      ),
    [filteredInPoemOrder],
  );

  const numberById = useMemo(() => {
    const map: Record<string, number> = {};
    filteredInPoemOrder.forEach((a, idx) => {
      map[a.id] = idx + 1;
    });
    return map;
  }, [filteredInPoemOrder]);

  const usedCategories = useMemo(
    () => CATEGORY_IDS.filter((c) => filteredInPoemOrder.some((a) => a.category === c)),
    [filteredInPoemOrder],
  );

  const tally = useMemo(() => {
    const map = new Map<string, { name: string; count: number; category: CategoryId }>();
    filteredInPoemOrder.forEach((a) => {
      const key = a.technique.toLowerCase();
      const cur = map.get(key);
      if (cur) cur.count++;
      else map.set(key, { name: a.technique, count: 1, category: a.category });
    });
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [filteredInPoemOrder]);

  const groupedAnnotations = useMemo(() => {
    if (options.annotationOrder === "poem") {
      return [{ label: null as string | null, category: null as CategoryId | null, items: filteredInPoemOrder }];
    }
    if (options.annotationOrder === "category") {
      return CATEGORY_IDS.map((c) => ({
        label: CATEGORIES[c].label,
        category: c,
        items: filteredInPoemOrder.filter((a) => a.category === c),
      })).filter((g) => g.items.length > 0);
    }
    // technique
    const groups = new Map<string, { label: string; category: CategoryId; items: ResolvedAnnotation[] }>();
    for (const a of filteredInPoemOrder) {
      const key = a.technique.trim().toLowerCase();
      const existing = groups.get(key);
      if (existing) existing.items.push(a);
      else groups.set(key, { label: a.technique, category: a.category, items: [a] });
    }
    return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [filteredInPoemOrder, options.annotationOrder]);

  const poemLines = useMemo(() => {
    const out: { start: number; end: number; text: string; lineNo: number }[] = [];
    let pos = 0;
    let lineNo = 0;
    for (const raw of poem.split("\n")) {
      if (raw.length > 0) lineNo++;
      out.push({ start: pos, end: pos + raw.length, text: raw, lineNo: raw.length > 0 ? lineNo : 0 });
      pos += raw.length + 1;
    }
    return out;
  }, [poem]);

  const densityStyles = {
    compact: {
      sectionGap: "space-y-4",
      heading: "text-sm",
      body: "text-[9.5pt] leading-[1.45]",
      poem: "text-[10pt] leading-[1.65]",
      chunkPad: "py-2 pl-3",
      chunkGap: "space-y-1.5",
      cardPad: "p-2.5",
    },
    comfortable: {
      sectionGap: "space-y-5",
      heading: "text-base",
      body: "text-[10.5pt] leading-[1.55]",
      poem: "text-[11.5pt] leading-[1.8]",
      chunkPad: "py-2.5 pl-3.5",
      chunkGap: "space-y-2.5",
      cardPad: "p-3.5",
    },
    spacious: {
      sectionGap: "space-y-7",
      heading: "text-lg",
      body: "text-[11pt] leading-[1.65]",
      poem: "text-[12.5pt] leading-[1.95]",
      chunkPad: "py-3.5 pl-4",
      chunkGap: "space-y-3.5",
      cardPad: "p-4",
    },
  }[options.density];

  const sectionBreakClass =
    options.pageBreaks === "sections" ? "[break-before:page]" : "";

  const hasBriefDetails = Boolean(
    brief.focus.trim() || brief.techniques.length > 0 || brief.level.trim(),
  );

  const renderAnnotationChunk = (a: ResolvedAnnotation) => {
    const color = COLOR_THEMES[a.category];
    const bw = BW_THEMES[a.category];
    const num = numberById[a.id];

    return (
      <article
        key={a.id}
        style={{
          borderLeftColor: isBW ? "#1c1917" : color.accent,
          borderBottomColor: isBW ? "#d6d3d1" : "#e7e5e4",
        }}
        className={cn(
          "break-inside-avoid border-b border-l-[3px] last:border-b-0",
          densityStyles.chunkPad,
        )}
      >
        <p className={cn("text-stone-900", densityStyles.body)}>
          {options.fields.numbers && (
            <span
              style={
                isBW
                  ? { backgroundColor: "#1c1917", color: "#ffffff" }
                  : { backgroundColor: color.dot, color: "#ffffff" }
              }
              className="mr-2 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 align-middle font-sans text-[8.5pt] font-bold leading-none"
            >
              {num}
            </span>
          )}

          {options.fields.technique && (
            <strong className="font-semibold text-stone-900">{a.technique}</strong>
          )}

          {options.fields.category && (
            <span
              style={
                isBW
                  ? { borderColor: "#78716c", color: "#292524" }
                  : {
                      backgroundColor: color.badgeBg,
                      color: color.badgeText,
                      borderColor: color.border,
                    }
              }
              className={cn(
                "inline-block rounded border px-1.5 py-px align-middle font-sans text-[7.5pt] font-semibold uppercase tracking-wide",
                options.fields.technique || options.fields.numbers ? "ml-2" : "",
              )}
            >
              {isBW ? `${bw.symbol} ` : ""}
              {CATEGORIES[a.category].label}
            </span>
          )}

          {options.fields.sourceBadge && a.source === "tool" && (
            <span
              style={
                isBW
                  ? { borderColor: "#44403c", color: "#1c1917" }
                  : { backgroundColor: "#fef3c7", color: "#92400e", borderColor: "#fcd34d" }
              }
              className="ml-1.5 inline-block rounded border px-1.5 py-px align-middle font-sans text-[7pt] font-semibold uppercase tracking-wide"
            >
              AI Tool
            </span>
          )}

          {!a.range && (
            <span className="ml-1.5 inline-block rounded border border-stone-400 px-1.5 py-px align-middle font-sans text-[7pt] font-semibold uppercase tracking-wide text-stone-600">
              Unanchored
            </span>
          )}

          {options.fields.quote && (
            <span
              className={cn(
                "font-serif italic text-stone-700",
                options.fields.technique || options.fields.category || options.fields.numbers
                  ? "ml-2"
                  : "",
              )}
            >
              “{a.quote}”
            </span>
          )}
        </p>

        {(options.fields.explanation && a.explanation) || (options.fields.effect && a.effect) ? (
          <p className={cn("mt-1 text-stone-800", densityStyles.body)}>
            {options.fields.explanation && a.explanation && <span>{a.explanation}</span>}
            {options.fields.effect && a.effect && (
              <span
                className={cn(
                  "text-stone-700",
                  options.fields.explanation && a.explanation ? "ml-1.5" : "",
                )}
              >
                <strong className="font-semibold text-stone-900">Effect:</strong> {a.effect}
              </span>
            )}
          </p>
        ) : null}
      </article>
    );
  };

  return (
    <div className={cn("w-full bg-white text-stone-900", densityStyles.sectionGap)}>
      {/* Document Header */}
      <header className="border-b-2 border-stone-900 pb-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-stone-900">
              {title || "Annotated Poem"}
            </h1>
            {author && <p className="mt-0.5 font-serif text-base italic text-stone-600">{author}</p>}
          </div>
          <div className="text-right text-[8.5pt] text-stone-500">
            <p className="font-semibold uppercase tracking-wider text-stone-800">
              Marginalia{brief.level ? ` · ${brief.level}` : ""}
            </p>
            <p>
              {filteredInPoemOrder.length} annotation{filteredInPoemOrder.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </header>

      {/* Study Brief */}
      {options.sections.brief && hasBriefDetails && (
        <section className="break-inside-avoid rounded-lg border border-stone-300 bg-stone-50/70 p-3">
          <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
            Annotation brief
          </h2>
          <div className={cn("mt-1.5 space-y-1 text-stone-800", densityStyles.body)}>
            {brief.focus.trim() && (
              <p>
                <strong className="font-semibold text-stone-900">Focus: </strong>
                {brief.focus.trim()}
              </p>
            )}
            {brief.techniques.length > 0 && (
              <p>
                <strong className="font-semibold text-stone-900">Target techniques: </strong>
                {brief.techniques.join(", ")}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Poem Section */}
      {options.sections.poem && poem.trim() && (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
              Poem
            </h2>
            {options.poemHighlight !== "plain" && usedCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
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
                              borderColor: color.border,
                              color: color.badgeText,
                            }
                      }
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[7.5pt] font-medium"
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
          </div>

          <div
            className={cn(
              "rounded-xl border border-stone-300 bg-white font-serif text-stone-900",
              densityStyles.cardPad,
              densityStyles.poem,
            )}
          >
            {poemLines.map((line) => {
              if (!line.text.length) {
                return <div key={line.start} className="h-[0.75em]" aria-hidden="true" />;
              }

              const pts = new Set<number>([line.start, line.end]);
              if (options.poemHighlight !== "plain") {
                anchoredInPoem.forEach((a) => {
                  const s = Math.max(line.start, Math.min(line.end, a.range[0]));
                  const e = Math.max(line.start, Math.min(line.end, a.range[1]));
                  if (e > s) {
                    pts.add(s);
                    pts.add(e);
                  }
                });
              }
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
                  cover:
                    options.poemHighlight === "plain"
                      ? []
                      : anchoredInPoem.filter((a) => a.range[0] <= s && a.range[1] >= e),
                });
              }

              return (
                <div key={line.start} className="flex items-baseline gap-3">
                  {options.showLineNumbers && (
                    <span className="w-6 shrink-0 select-none text-right font-mono text-[8pt] tabular-nums text-stone-400">
                      {line.lineNo}
                    </span>
                  )}
                  <div className="min-w-0 flex-1 break-words">
                    {segs.map(({ s, e, cover }) => {
                      const text = poem.slice(s, e);
                      if (!cover.length) return <span key={s}>{text}</span>;
                      const primary = [...cover].sort(
                        (a, b) => a.range[1] - a.range[0] - (b.range[1] - b.range[0]),
                      )[0];
                      const color = COLOR_THEMES[primary.category];
                      const bw = BW_THEMES[primary.category];
                      const showRefs =
                        options.poemHighlight === "highlight-refs" ||
                        options.poemHighlight === "refs-only";
                      const endingHere = showRefs
                        ? cover.filter((c) => c.range[1] === e)
                        : [];

                      return (
                        <Fragment key={s}>
                          <span
                            style={
                              options.poemHighlight === "refs-only"
                                ? undefined
                                : isBW
                                  ? {
                                      backgroundColor: "rgba(0, 0, 0, 0.05)",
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
                            <sup className="ml-0.5 font-sans text-[7.5pt] font-bold text-stone-700">
                              [{endingHere.map((c) => numberById[c.id]).join(",")}]
                            </sup>
                          )}
                        </Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Annotations as Paragraph Chunks */}
      {options.sections.annotations && filteredInPoemOrder.length > 0 && (
        <section
          className={cn(
            "space-y-3",
            (options.pageBreaks === "before-annotations" || options.pageBreaks === "sections") &&
              "[break-before:page]",
          )}
        >
          <div className="flex items-baseline justify-between border-b border-stone-300 pb-1.5">
            <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
              Annotations
            </h2>
            <span className="text-[8.5pt] text-stone-500">
              {filteredInPoemOrder.length} note{filteredInPoemOrder.length === 1 ? "" : "s"}
              {options.annotationOrder === "category"
                ? " · grouped by category"
                : options.annotationOrder === "technique"
                  ? " · grouped by technique"
                  : " · in poem order"}
            </span>
          </div>

          <div className="space-y-4">
            {groupedAnnotations.map((group, gi) => (
              <div key={group.label ?? gi} className="space-y-2">
                {group.label && (
                  <h3
                    style={
                      group.category && !isBW
                        ? { color: COLOR_THEMES[group.category].badgeText }
                        : undefined
                    }
                    className="border-b border-stone-200 pb-1 font-sans text-[9pt] font-bold uppercase tracking-wider text-stone-800"
                  >
                    {group.category && isBW ? `${BW_THEMES[group.category].symbol} ` : ""}
                    {group.label} ({group.items.length})
                  </h3>
                )}
                <div
                  className={cn(
                    options.annotationColumns === 2
                      ? "grid grid-cols-2 gap-x-5 gap-y-2"
                      : densityStyles.chunkGap,
                  )}
                >
                  {group.items.map(renderAnnotationChunk)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Summary */}
      {options.sections.summary && analysis.summary && (
        <section className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad, sectionBreakClass)}>
          <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
            Summary
          </h2>
          <p className={cn("mt-1.5 whitespace-pre-line font-serif text-stone-800", densityStyles.body)}>
            {analysis.summary}
          </p>
        </section>
      )}

      {/* Overview */}
      {options.sections.overview &&
        analysis.overview &&
        Object.keys(analysis.overview).length > 0 && (
          <section className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad, sectionBreakClass)}>
            <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
              Overview
            </h2>
            <dl className="mt-2 grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-3">
              {Object.entries(analysis.overview).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[8pt] font-semibold uppercase tracking-wider text-stone-500">
                    {prettyKey(k)}
                  </dt>
                  <dd className={cn("mt-0.5 text-stone-800", densityStyles.body)}>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

      {/* Themes & Key Ideas */}
      {((options.sections.themes && analysis.themes?.length) ||
        (options.sections.keyIdeas && analysis.keyIdeas?.length)) && (
        <section className={cn("grid gap-4 sm:grid-cols-2", sectionBreakClass)}>
          {options.sections.themes && analysis.themes?.length ? (
            <div className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad)}>
              <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
                Themes
              </h2>
              <ul className="mt-2 space-y-2.5">
                {analysis.themes.map((t, i) => (
                  <li
                    key={i}
                    style={{ borderLeftColor: isBW ? "#1c1917" : "#fb923c" }}
                    className="border-l-2 pl-2.5"
                  >
                    <p className={cn("font-semibold text-stone-900", densityStyles.body)}>{t.theme}</p>
                    {t.explanation && (
                      <p className={cn("text-stone-700", densityStyles.body)}>{t.explanation}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {options.sections.keyIdeas && analysis.keyIdeas?.length ? (
            <div className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad)}>
              <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
                Key ideas
              </h2>
              <ul className="mt-2 space-y-2.5">
                {analysis.keyIdeas.map((k, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-900 text-[8.5pt] font-semibold text-white">
                      {i + 1}
                    </span>
                    <div>
                      <p className={cn("font-semibold text-stone-900", densityStyles.body)}>{k.idea}</p>
                      {k.explanation && (
                        <p className={cn("text-stone-700", densityStyles.body)}>{k.explanation}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      )}

      {/* Interesting Quotes */}
      {options.sections.interestingQuotes && analysis.interestingQuotes?.length ? (
        <section className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad, sectionBreakClass)}>
          <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
            Interesting quotes
          </h2>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            {analysis.interestingQuotes.map((q, i) => (
              <blockquote
                key={i}
                style={{ backgroundColor: isBW ? "#f5f5f4" : "#fffbeb" }}
                className="rounded-lg border border-stone-200 p-3"
              >
                <p className={cn("font-serif italic text-stone-900", densityStyles.body)}>
                  “{q.quote}”
                </p>
                {q.why && <p className={cn("mt-1 text-stone-700", densityStyles.body)}>{q.why}</p>}
              </blockquote>
            ))}
          </div>
        </section>
      ) : null}

      {/* Techniques at a glance */}
      {options.sections.techniquesTally && tally.length > 0 && (
        <section className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad, sectionBreakClass)}>
          <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
            Techniques at a glance
          </h2>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {tally.map((t) => {
              const color = COLOR_THEMES[t.category];
              const bw = BW_THEMES[t.category];
              return (
                <span
                  key={t.name}
                  style={
                    isBW
                      ? { borderColor: "#57534e", color: "#1c1917" }
                      : {
                          backgroundColor: color.badgeBg,
                          borderColor: color.border,
                          color: color.badgeText,
                        }
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[8.5pt] font-medium"
                >
                  {isBW ? `${bw.symbol} ` : ""}
                  {t.name}
                  <span className="rounded-full bg-stone-900/10 px-1.5 text-[8pt] font-semibold">
                    {t.count}
                  </span>
                </span>
              );
            })}
          </div>
        </section>
      )}

      {/* Structure */}
      {options.sections.structure && analysis.structure?.length ? (
        <section className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad, sectionBreakClass)}>
          <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
            Structure
          </h2>
          <ol className="mt-2.5 space-y-2">
            {analysis.structure.map((s, i) => (
              <li key={i} className="grid gap-1 sm:grid-cols-[150px_1fr] sm:gap-4">
                <div>
                  <p className={cn("font-semibold text-stone-900", densityStyles.body)}>{s.label}</p>
                  {s.lines && <p className="text-[8.5pt] text-stone-500">Lines {s.lines}</p>}
                </div>
                <p className={cn("text-stone-700", densityStyles.body)}>{s.summary}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* Discussion Questions & Glossary */}
      {((options.sections.questions && analysis.questions?.length) ||
        (options.sections.glossary && analysis.glossary?.length)) && (
        <section className={cn("grid gap-4 sm:grid-cols-2", sectionBreakClass)}>
          {options.sections.questions && analysis.questions?.length ? (
            <div className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad)}>
              <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
                Discussion questions
              </h2>
              <ul className={cn("mt-2 list-disc space-y-1.5 pl-4 text-stone-800", densityStyles.body)}>
                {analysis.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {options.sections.glossary && analysis.glossary?.length ? (
            <div className={cn("break-inside-avoid rounded-xl border border-stone-300", densityStyles.cardPad)}>
              <h2 className={cn("font-display font-semibold text-stone-900", densityStyles.heading)}>
                Glossary
              </h2>
              <dl className="mt-2 space-y-1.5">
                {analysis.glossary.map((g, i) => (
                  <div key={i} className={densityStyles.body}>
                    <dt className="inline font-semibold text-stone-900">{g.term}</dt>
                    <dd className="inline text-stone-700"> — {g.meaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
