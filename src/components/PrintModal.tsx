import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Brief, CategoryId, ResolvedAnnotation } from "../types";
import { resolveAnnotations } from "../lib/analysis";
import { PrintSheet, type PrintOptions } from "./PrintSheet";
import { cn } from "../utils/cn";

interface Props {
  brief: Brief;
  analysis: Analysis;
  hiddenCategories: Set<CategoryId>;
  onClose: () => void;
}

export function PrintModal({ brief, analysis, hiddenCategories, onClose }: Props) {
  const poem = brief.poem.replace(/\r\n/g, "\n");
  const title = brief.title || analysis.title;
  const author = brief.author || analysis.author;
  const resolved: ResolvedAnnotation[] = useMemo(
    () => resolveAnnotations(poem, analysis.annotations),
    [poem, analysis.annotations],
  );

  const hasSecondary = Boolean(
    analysis.summary ||
      (analysis.overview && Object.keys(analysis.overview).length > 0) ||
      analysis.themes?.length ||
      analysis.keyIdeas?.length ||
      analysis.interestingQuotes?.length ||
      analysis.structure?.length ||
      analysis.questions?.length ||
      analysis.glossary?.length,
  );

  const [options, setOptions] = useState<PrintOptions>(() => ({
    palette: "color",
    orientation: "portrait",
    density: resolved.length > 16 ? "compact" : "standard",
    includeEffect: true,
    showNumbers: false,
    onlyVisibleCategories: hiddenCategories.size > 0,
    includeAnalysis: hasSecondary,
  }));

  const stageRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.85);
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
      const available = Math.max(320, stage.clientWidth - 48);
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
  }, [options]);

  const setOpt = <K extends keyof PrintOptions>(key: K, val: PrintOptions[K]) =>
    setOptions((prev) => ({ ...prev, [key]: val }));

  return (
    <div className="print-modal-root fixed inset-0 z-50 flex flex-col bg-stone-900/60 backdrop-blur-sm print:static print:block print:bg-white print:p-0">
      <style>{`
        @page {
          size: A4 ${options.orientation};
          margin: 8mm;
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

      {/* Controls */}
      <div className="border-b border-stone-200 bg-white px-4 py-3 shadow-sm print:hidden sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold leading-tight text-stone-900">
              Print A4 sheet
            </h2>
            <p className="text-xs text-stone-500">
              Annotations linked by arrows around the poem.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:ml-4">
            {/* Colour vs B&W */}
            <div className="flex rounded-xl bg-stone-100 p-0.5 text-xs font-medium">
              <button
                onClick={() => setOpt("palette", "color")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 transition",
                  options.palette === "color"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-500 hover:text-stone-800",
                )}
              >
                Colour
              </button>
              <button
                onClick={() => setOpt("palette", "bw")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 transition",
                  options.palette === "bw"
                    ? "bg-stone-900 text-white shadow-sm"
                    : "text-stone-500 hover:text-stone-800",
                )}
              >
                B&amp;W friendly
              </button>
            </div>

            {/* Orientation */}
            <div className="flex rounded-xl bg-stone-100 p-0.5 text-xs font-medium">
              <button
                onClick={() => setOpt("orientation", "portrait")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 transition",
                  options.orientation === "portrait"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-500 hover:text-stone-800",
                )}
              >
                Portrait A4
              </button>
              <button
                onClick={() => setOpt("orientation", "landscape")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 transition",
                  options.orientation === "landscape"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-500 hover:text-stone-800",
                )}
              >
                Landscape A4
              </button>
            </div>

            {/* Density */}
            <div className="flex rounded-xl bg-stone-100 p-0.5 text-xs font-medium">
              <button
                onClick={() => setOpt("density", "standard")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 transition",
                  options.density === "standard"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-500 hover:text-stone-800",
                )}
              >
                Standard
              </button>
              <button
                onClick={() => setOpt("density", "compact")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 transition",
                  options.density === "compact"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-500 hover:text-stone-800",
                )}
              >
                Compact
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-700">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                className="accent-stone-900"
                checked={options.includeEffect}
                onChange={(e) => setOpt("includeEffect", e.target.checked)}
              />
              Show effect
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                className="accent-stone-900"
                checked={options.showNumbers}
                onChange={(e) => setOpt("showNumbers", e.target.checked)}
              />
              Ref. numbers
            </label>
            {hasSecondary && (
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  className="accent-stone-900"
                  checked={options.includeAnalysis}
                  onChange={(e) => setOpt("includeAnalysis", e.target.checked)}
                />
                Study notes (p. 2+)
              </label>
            )}
            {hiddenCategories.size > 0 && (
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  className="accent-stone-900"
                  checked={options.onlyVisibleCategories}
                  onChange={(e) => setOpt("onlyVisibleCategories", e.target.checked)}
                />
                Filtered only
              </label>
            )}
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
      </div>

      {/* Preview stage (becomes the print document directly on @media print) */}
      <div
        ref={stageRef}
        className="scroll-thin flex-1 overflow-auto bg-stone-200/90 p-4 sm:p-6 print:overflow-visible print:bg-white print:p-0"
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
            }}
            className="bg-white p-[8mm] shadow-2xl print:!min-h-0 print:!w-auto print:!transform-none print:!p-0 print:!shadow-none"
          >
            <PrintSheet
              title={title}
              author={author}
              level={brief.level}
              poem={poem}
              annotations={resolved}
              hiddenCategories={hiddenCategories}
              analysis={analysis}
              options={options}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
