import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Brief, CategoryId, ResolvedAnnotation } from "../types";
import { resolveAnnotations } from "../lib/analysis";
import { CATEGORIES, CATEGORY_IDS } from "../lib/categories";
import {
  PrintSheet,
  type AnnotationOrder,
  type PageBreakMode,
  type PoemHighlightMode,
  type PrintAnnotationFields,
  type PrintDensity,
  type PrintMargins,
  type PrintOptions,
  type PrintSectionToggles,
} from "./PrintSheet";
import { cn } from "../utils/cn";

interface Props {
  brief: Brief;
  analysis: Analysis;
  hiddenCategories: Set<CategoryId>;
  onClose: () => void;
}

const MM_TO_PX = 96 / 25.4;

const MARGIN_MM: Record<PrintMargins, number> = {
  narrow: 9,
  standard: 14,
  wide: 20,
};

function Segmented<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string }[];
}) {
  return (
    <div className="grid grid-flow-col auto-cols-fr gap-0.5 rounded-xl bg-stone-100 p-0.5 text-[11px] font-medium">
      {items.map((item) => (
        <button
          key={item.value}
          onClick={() => onChange(item.value)}
          className={cn(
            "rounded-lg px-2 py-1.5 text-center transition",
            value === item.value
              ? "bg-white text-stone-900 shadow-sm"
              : "text-stone-500 hover:text-stone-800",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function PrintModal({ brief, analysis, hiddenCategories, onClose }: Props) {
  const poem = brief.poem.replace(/\r\n/g, "\n");
  const resolved: ResolvedAnnotation[] = useMemo(
    () => resolveAnnotations(poem, analysis.annotations),
    [poem, analysis.annotations],
  );

  const presentCategories = useMemo(
    () => CATEGORY_IDS.filter((c) => resolved.some((a) => a.category === c)),
    [resolved],
  );

  const categoryCounts = useMemo(() => {
    const map: Partial<Record<CategoryId, number>> = {};
    for (const a of resolved) {
      map[a.category] = (map[a.category] ?? 0) + 1;
    }
    return map;
  }, [resolved]);

  const initialCategories = useMemo(() => {
    const visible = CATEGORY_IDS.filter((c) => !hiddenCategories.has(c));
    return visible.length ? visible : [...CATEGORY_IDS];
  }, [hiddenCategories]);

  const hasBrief = Boolean(brief.focus.trim() || brief.techniques.length > 0 || brief.level.trim());
  const hasOverview = Boolean(analysis.overview && Object.keys(analysis.overview).length > 0);

  const [options, setOptions] = useState<PrintOptions>(() => ({
    palette: "color",
    orientation: "portrait",
    margins: "standard",
    density: resolved.length > 20 ? "compact" : "comfortable",
    annotationColumns: 1,
    annotationOrder: "poem",
    poemHighlight: "highlight-refs",
    showLineNumbers: false,
    pageBreaks: "continuous",
    includedCategories: initialCategories,
    fields: {
      numbers: true,
      quote: true,
      technique: true,
      category: true,
      explanation: true,
      effect: true,
      sourceBadge: true,
    },
    sections: {
      brief: Boolean(brief.focus.trim() || brief.techniques.length > 0),
      poem: poem.trim().length > 0,
      summary: Boolean(analysis.summary),
      overview: hasOverview,
      themes: Boolean(analysis.themes?.length),
      keyIdeas: Boolean(analysis.keyIdeas?.length),
      interestingQuotes: Boolean(analysis.interestingQuotes?.length),
      techniquesTally: resolved.length > 0,
      structure: Boolean(analysis.structure?.length),
      questions: Boolean(analysis.questions?.length),
      glossary: Boolean(analysis.glossary?.length),
      annotations: resolved.length > 0,
    },
  }));

  const [mobilePane, setMobilePane] = useState<"preview" | "settings">("preview");
  const stageRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.75);
  const [paperSize, setPaperSize] = useState({ width: 794, height: 1123 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const paper = paperRef.current;
      if (!stage || !paper) return;
      const available = Math.max(280, stage.clientWidth - 40);
      const pw = paper.offsetWidth || (options.orientation === "landscape" ? 1123 : 794);
      const ph = paper.offsetHeight || (options.orientation === "landscape" ? 794 : 1123);
      setPaperSize({ width: pw, height: ph });
      setScale(Math.min(1, available / pw));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    if (paperRef.current) ro.observe(paperRef.current);
    return () => ro.disconnect();
  }, [options, mobilePane]);

  const setOpt = <K extends keyof PrintOptions>(key: K, val: PrintOptions[K]) =>
    setOptions((prev) => ({ ...prev, [key]: val }));

  const setField = (key: keyof PrintAnnotationFields, val: boolean) =>
    setOptions((prev) => ({ ...prev, fields: { ...prev.fields, [key]: val } }));

  const setSection = (key: keyof PrintSectionToggles, val: boolean) =>
    setOptions((prev) => ({ ...prev, sections: { ...prev.sections, [key]: val } }));

  const toggleCat = (cat: CategoryId) =>
    setOptions((prev) => {
      const has = prev.includedCategories.includes(cat);
      return {
        ...prev,
        includedCategories: has
          ? prev.includedCategories.filter((c) => c !== cat)
          : [...prev.includedCategories, cat],
      };
    });

  const marginMm = MARGIN_MM[options.margins];
  const pageHeightMm = options.orientation === "landscape" ? 210 : 297;
  const usableHeightPx = (pageHeightMm - 2 * marginMm) * MM_TO_PX;
  const topOffsetPx = marginMm * MM_TO_PX;
  const estimatedPages = Math.max(
    1,
    Math.ceil(Math.max(1, paperSize.height - 2 * topOffsetPx) / usableHeightPx),
  );

  const includedAnnotationCount = resolved.filter((a) =>
    options.includedCategories.includes(a.category),
  ).length;

  const sectionItems: {
    key: keyof PrintSectionToggles;
    label: string;
    available: boolean;
    badge?: string;
  }[] = [
    { key: "poem", label: "Poem text", available: poem.trim().length > 0 },
    { key: "annotations", label: "Annotations", available: resolved.length > 0, badge: `${includedAnnotationCount}` },
    { key: "brief", label: "Study brief / focus", available: hasBrief },
    { key: "summary", label: "Summary", available: Boolean(analysis.summary) },
    { key: "overview", label: "Overview", available: hasOverview },
    { key: "themes", label: "Themes", available: Boolean(analysis.themes?.length), badge: analysis.themes?.length ? `${analysis.themes.length}` : undefined },
    { key: "keyIdeas", label: "Key ideas", available: Boolean(analysis.keyIdeas?.length), badge: analysis.keyIdeas?.length ? `${analysis.keyIdeas.length}` : undefined },
    { key: "interestingQuotes", label: "Interesting quotes", available: Boolean(analysis.interestingQuotes?.length), badge: analysis.interestingQuotes?.length ? `${analysis.interestingQuotes.length}` : undefined },
    { key: "techniquesTally", label: "Techniques at a glance", available: resolved.length > 0 },
    { key: "structure", label: "Structure", available: Boolean(analysis.structure?.length), badge: analysis.structure?.length ? `${analysis.structure.length}` : undefined },
    { key: "questions", label: "Discussion questions", available: Boolean(analysis.questions?.length), badge: analysis.questions?.length ? `${analysis.questions.length}` : undefined },
    { key: "glossary", label: "Glossary", available: Boolean(analysis.glossary?.length), badge: analysis.glossary?.length ? `${analysis.glossary.length}` : undefined },
  ];

  const enableAllSections = () =>
    setOptions((prev) => ({
      ...prev,
      sections: {
        brief: hasBrief,
        poem: poem.trim().length > 0,
        summary: Boolean(analysis.summary),
        overview: hasOverview,
        themes: Boolean(analysis.themes?.length),
        keyIdeas: Boolean(analysis.keyIdeas?.length),
        interestingQuotes: Boolean(analysis.interestingQuotes?.length),
        techniquesTally: resolved.length > 0,
        structure: Boolean(analysis.structure?.length),
        questions: Boolean(analysis.questions?.length),
        glossary: Boolean(analysis.glossary?.length),
        annotations: resolved.length > 0,
      },
    }));

  const annotationsOnlySections = () =>
    setOptions((prev) => ({
      ...prev,
      sections: {
        brief: false,
        poem: poem.trim().length > 0,
        summary: false,
        overview: false,
        themes: false,
        keyIdeas: false,
        interestingQuotes: false,
        techniquesTally: false,
        structure: false,
        questions: false,
        glossary: false,
        annotations: resolved.length > 0,
      },
    }));

  return (
    <div className="print-modal-root fixed inset-0 z-50 flex flex-col bg-stone-900/60 backdrop-blur-sm print:static print:block print:bg-white print:p-0">
      <style>{`
        @page {
          size: A4 ${options.orientation};
          margin: ${marginMm}mm;
        }
        @media print {
          html, body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Top Bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-stone-200 bg-white px-4 py-3 shadow-sm print:hidden sm:px-6">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight text-stone-900">
            Print / Save A4 PDF
          </h2>
          <p className="text-xs text-stone-500">
            ~{estimatedPages} A4 {options.orientation} page{estimatedPages === 1 ? "" : "s"} ·{" "}
            {includedAnnotationCount} annotation{includedAnnotationCount === 1 ? "" : "s"} ·{" "}
            {options.palette === "bw" ? "B&W friendly" : "Colour"}
          </p>
        </div>

        <div className="flex rounded-xl bg-stone-100 p-0.5 text-xs font-medium lg:hidden">
          <button
            onClick={() => setMobilePane("preview")}
            className={cn(
              "rounded-lg px-2.5 py-1.5 transition",
              mobilePane === "preview" ? "bg-white text-stone-900 shadow-sm" : "text-stone-500",
            )}
          >
            Preview
          </button>
          <button
            onClick={() => setMobilePane("settings")}
            className={cn(
              "rounded-lg px-2.5 py-1.5 transition",
              mobilePane === "settings" ? "bg-white text-stone-900 shadow-sm" : "text-stone-500",
            )}
          >
            Settings
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-stone-700"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="6" y="14" width="12" height="8" rx="1" />
            </svg>
            Print / Save PDF
          </button>
          <button
            onClick={onClose}
            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:border-stone-900"
          >
            Close
          </button>
        </div>
      </div>

      {/* Body: Settings Sidebar + Live A4 Preview */}
      <div className="flex min-h-0 flex-1 overflow-hidden print:block print:overflow-visible">
        {/* Settings Sidebar */}
        <aside
          className={cn(
            "scroll-thin w-full shrink-0 space-y-5 overflow-y-auto border-r border-stone-200 bg-white p-4 print:hidden lg:block lg:w-88",
            mobilePane === "settings" ? "block" : "hidden",
          )}
        >
          {/* Page & Style */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Page &amp; style
            </h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">Palette</label>
              <Segmented
                value={options.palette}
                onChange={(v) => setOpt("palette", v)}
                items={[
                  { value: "color", label: "Colour" },
                  { value: "bw", label: "B&W friendly" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">A4 Orientation</label>
              <Segmented
                value={options.orientation}
                onChange={(v) => setOpt("orientation", v)}
                items={[
                  { value: "portrait", label: "Portrait" },
                  { value: "landscape", label: "Landscape" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">Typography density</label>
              <Segmented<PrintDensity>
                value={options.density}
                onChange={(v) => setOpt("density", v)}
                items={[
                  { value: "compact", label: "Compact" },
                  { value: "comfortable", label: "Comfortable" },
                  { value: "spacious", label: "Spacious" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">Page margins</label>
              <Segmented<PrintMargins>
                value={options.margins}
                onChange={(v) => setOpt("margins", v)}
                items={[
                  { value: "narrow", label: "Narrow (9mm)" },
                  { value: "standard", label: "Standard (14mm)" },
                  { value: "wide", label: "Wide (20mm)" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">Page breaks</label>
              <Segmented<PageBreakMode>
                value={options.pageBreaks}
                onChange={(v) => setOpt("pageBreaks", v)}
                items={[
                  { value: "continuous", label: "Continuous" },
                  { value: "before-annotations", label: "Notes new p." },
                  { value: "sections", label: "Per section" },
                ]}
              />
            </div>
          </div>

          {/* Poem Settings */}
          <div className="space-y-2.5 border-t border-stone-200 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Poem display
            </h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">Quote marking</label>
              <Segmented<PoemHighlightMode>
                value={options.poemHighlight}
                onChange={(v) => setOpt("poemHighlight", v)}
                items={[
                  { value: "highlight-refs", label: "Highlight + [1]" },
                  { value: "refs-only", label: "[1] only" },
                  { value: "plain", label: "Plain" },
                ]}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-stone-900"
                checked={options.showLineNumbers}
                onChange={(e) => setOpt("showLineNumbers", e.target.checked)}
              />
              Show poem line numbers
            </label>
          </div>

          {/* Annotation Settings */}
          <div className="space-y-2.5 border-t border-stone-200 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Annotations
            </h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">Order &amp; grouping</label>
              <Segmented<AnnotationOrder>
                value={options.annotationOrder}
                onChange={(v) => setOpt("annotationOrder", v)}
                items={[
                  { value: "poem", label: "Poem order" },
                  { value: "category", label: "By category" },
                  { value: "technique", label: "By technique" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">Chunk columns</label>
              <Segmented<"1" | "2">
                value={String(options.annotationColumns) as "1" | "2"}
                onChange={(v) => setOpt("annotationColumns", v === "2" ? 2 : 1)}
                items={[
                  { value: "1", label: "1 column (paragraph)" },
                  { value: "2", label: "2 columns" },
                ]}
              />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-stone-700">Fields per annotation</p>
              <div className="grid grid-cols-2 gap-1.5 text-xs text-stone-700">
                {(
                  [
                    ["numbers", "Ref. numbers [1]"],
                    ["quote", "Quoted phrase"],
                    ["technique", "Technique"],
                    ["category", "Category tag"],
                    ["explanation", "Explanation"],
                    ["effect", "Effect"],
                    ["sourceBadge", "AI Tool badge"],
                  ] as [keyof PrintAnnotationFields, string][]
                ).map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 accent-stone-900"
                      checked={options.fields[key]}
                      onChange={(e) => setField(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {presentCategories.length > 0 && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-xs font-medium text-stone-700">Filter categories</p>
                  <div className="flex gap-2 text-[11px]">
                    <button
                      onClick={() => setOpt("includedCategories", [...CATEGORY_IDS])}
                      className="font-medium text-stone-600 hover:text-stone-900 hover:underline"
                    >
                      All
                    </button>
                    <button
                      onClick={() => setOpt("includedCategories", [])}
                      className="font-medium text-stone-600 hover:text-stone-900 hover:underline"
                    >
                      None
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {presentCategories.map((c) => {
                    const on = options.includedCategories.includes(c);
                    return (
                      <button
                        key={c}
                        onClick={() => toggleCat(c)}
                        className={cn(
                          "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition",
                          on
                            ? CATEGORIES[c].chip
                            : "border-stone-200 bg-white text-stone-400 line-through",
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            on ? CATEGORIES[c].dot : "bg-stone-300",
                          )}
                        />
                        {CATEGORIES[c].label} ({categoryCounts[c] ?? 0})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sections & Details */}
          <div className="space-y-2.5 border-t border-stone-200 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Sections &amp; details
              </h3>
              <div className="flex gap-2 text-[11px]">
                <button
                  onClick={enableAllSections}
                  className="font-medium text-stone-600 hover:text-stone-900 hover:underline"
                >
                  All
                </button>
                <button
                  onClick={annotationsOnlySections}
                  className="font-medium text-stone-600 hover:text-stone-900 hover:underline"
                >
                  Poem + Notes
                </button>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              {sectionItems.map((s) => (
                <label
                  key={s.key}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-1.5 py-1",
                    s.available
                      ? "cursor-pointer text-stone-800 hover:bg-stone-50"
                      : "cursor-not-allowed text-stone-300",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      disabled={!s.available}
                      className="h-3.5 w-3.5 accent-stone-900"
                      checked={s.available && options.sections[s.key]}
                      onChange={(e) => setSection(s.key, e.target.checked)}
                    />
                    {s.label}
                  </span>
                  {s.badge && (
                    <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500">
                      {s.badge}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Live A4 Preview */}
        <div
          ref={stageRef}
          className={cn(
            "scroll-thin flex-1 overflow-auto bg-stone-200/90 p-4 sm:p-6 lg:block print:block print:overflow-visible print:bg-white print:p-0",
            mobilePane === "preview" ? "block" : "hidden",
          )}
        >
          <div
            className="mx-auto print:!h-auto print:!w-auto"
            style={{
              width: `${paperSize.width * scale}px`,
              height: `${paperSize.height * scale}px`,
            }}
          >
            <div
              ref={paperRef}
              style={{
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                width: options.orientation === "landscape" ? "297mm" : "210mm",
                minHeight: options.orientation === "landscape" ? "210mm" : "297mm",
                padding: `${marginMm}mm`,
              }}
              className="relative bg-white shadow-2xl print:!min-h-0 print:!w-auto print:!transform-none print:!p-0 print:!shadow-none"
            >
              <PrintSheet
                brief={brief}
                analysis={analysis}
                annotations={resolved}
                options={options}
              />

              {/* Subtle A4 page-break guides in preview */}
              {Array.from({ length: Math.max(0, estimatedPages - 1) }, (_, idx) => {
                const y = topOffsetPx + (idx + 1) * usableHeightPx;
                return (
                  <div
                    key={idx}
                    style={{ top: `${y}px` }}
                    className="pointer-events-none absolute inset-x-0 border-t border-dashed border-stone-300 print:hidden"
                  >
                    <span className="absolute -top-2.5 right-2 rounded bg-stone-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-stone-500">
                      Page {idx + 2}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
