import type { Analysis, AnnotFile, Annotation, Brief, ExtraId } from "../types";
import { normaliseAnalysisObject } from "./analysis";

export const ANNOT_FORMAT = "marginalia-annot" as const;
export const ANNOT_VERSION = 1 as const;

export const DEFAULT_BRIEF: Brief = {
  title: "",
  author: "",
  poem: "",
  focus: "",
  techniques: [],
  level: "A-level / AP",
  density: 15,
  extras: {
    summary: true,
    overview: true,
    themes: true,
    keyIdeas: true,
    quotes: true,
    structure: true,
    questions: true,
    glossary: true,
  },
};

export function hasAnalysisContent(a: Analysis): boolean {
  return Boolean(
    a.annotations.length > 0 ||
      a.summary ||
      (a.overview && Object.keys(a.overview).length > 0) ||
      a.themes?.length ||
      a.keyIdeas?.length ||
      a.interestingQuotes?.length ||
      a.structure?.length ||
      a.questions?.length ||
      a.glossary?.length,
  );
}

function normalizeBrief(raw: unknown): Brief {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const extrasRaw =
    obj.extras && typeof obj.extras === "object" && !Array.isArray(obj.extras)
      ? (obj.extras as Record<string, unknown>)
      : {};
  const extras = { ...DEFAULT_BRIEF.extras } as Record<ExtraId, boolean>;
  for (const k of Object.keys(DEFAULT_BRIEF.extras) as ExtraId[]) {
    if (typeof extrasRaw[k] === "boolean") extras[k] = extrasRaw[k] as boolean;
  }

  const techniques = Array.isArray(obj.techniques)
    ? obj.techniques.filter((t): t is string => typeof t === "string" && t.trim().length > 0)
    : [...DEFAULT_BRIEF.techniques];

  const density =
    typeof obj.density === "number" && Number.isFinite(obj.density) && obj.density > 0
      ? Math.round(obj.density)
      : DEFAULT_BRIEF.density;

  return {
    title: typeof obj.title === "string" ? obj.title : DEFAULT_BRIEF.title,
    author: typeof obj.author === "string" ? obj.author : DEFAULT_BRIEF.author,
    poem: typeof obj.poem === "string" ? obj.poem.replace(/\r\n/g, "\n") : DEFAULT_BRIEF.poem,
    focus: typeof obj.focus === "string" ? obj.focus : DEFAULT_BRIEF.focus,
    techniques,
    level: typeof obj.level === "string" && obj.level.trim() ? obj.level : DEFAULT_BRIEF.level,
    density,
    extras,
  };
}

function cleanAnnotation(a: Annotation): Annotation {
  const out: Annotation = {
    id: a.id,
    quote: a.quote,
    technique: a.technique,
    category: a.category,
    explanation: a.explanation,
  };
  if (a.effect) out.effect = a.effect;
  if (a.occurrence !== undefined) out.occurrence = a.occurrence;
  if (a.start !== undefined && a.end !== undefined) {
    out.start = a.start;
    out.end = a.end;
  }
  if (a.source) out.source = a.source;
  return out;
}

function cleanAnalysis(a: Analysis): Analysis {
  const out: Analysis = {
    annotations: a.annotations.map(cleanAnnotation),
  };
  if (a.title) out.title = a.title;
  if (a.author) out.author = a.author;
  if (a.summary) out.summary = a.summary;
  if (a.overview && Object.keys(a.overview).length) out.overview = a.overview;
  if (a.themes?.length) out.themes = a.themes;
  if (a.keyIdeas?.length) out.keyIdeas = a.keyIdeas;
  if (a.interestingQuotes?.length) out.interestingQuotes = a.interestingQuotes;
  if (a.structure?.length) out.structure = a.structure;
  if (a.questions?.length) out.questions = a.questions;
  if (a.glossary?.length) out.glossary = a.glossary;
  return out;
}

export function serializeAnnotFile(brief: Brief, analysis: Analysis): string {
  const payload: AnnotFile = {
    format: ANNOT_FORMAT,
    version: ANNOT_VERSION,
    savedAt: new Date().toISOString(),
    brief: {
      ...brief,
      poem: brief.poem.replace(/\r\n/g, "\n"),
    },
    analysis: cleanAnalysis(analysis),
  };
  return JSON.stringify(payload, null, 2) + "\n";
}

export function parseAnnotFile(rawText: string): { brief: Brief; analysis: Analysis } {
  const cleaned = rawText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    throw new Error("This .annot file is empty.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("This file isn't valid JSON and couldn't be opened as a .annot file.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Invalid .annot file format: expected a JSON object.");
  }

  const obj = parsed as Record<string, unknown>;
  const isEnvelope =
    obj.format === ANNOT_FORMAT || obj.brief !== undefined || obj.analysis !== undefined;

  if (isEnvelope) {
    if (obj.brief !== undefined && (typeof obj.brief !== "object" || obj.brief === null || Array.isArray(obj.brief))) {
      throw new Error("Invalid .annot file: 'brief' must be an object.");
    }
    if (
      obj.analysis !== undefined &&
      (typeof obj.analysis !== "object" || obj.analysis === null || Array.isArray(obj.analysis))
    ) {
      throw new Error("Invalid .annot file: 'analysis' must be an object.");
    }

    const brief = normalizeBrief(obj.brief);
    const analysis = normaliseAnalysisObject(obj.analysis ?? { annotations: [] }, {
      allowEmpty: true,
      preserveMeta: true,
    });

    const hasBriefData = Boolean(brief.poem.trim() || brief.title.trim() || brief.focus.trim());
    if (!hasBriefData && !hasAnalysisContent(analysis)) {
      throw new Error("This .annot file appears to be empty.");
    }
    return { brief, analysis };
  }

  if (typeof obj.poem === "string") {
    const brief = normalizeBrief(obj);
    const analysis = normaliseAnalysisObject(obj, { allowEmpty: true, preserveMeta: true });
    return { brief, analysis };
  }

  throw new Error(
    "This file isn't a complete .annot file (no poem or brief found). If it's raw AI JSON, paste it in 'Prompt & import'.",
  );
}

export function ensureAnnotExtension(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "marginalia-annotations.annot";
  return trimmed.toLowerCase().endsWith(".annot") ? trimmed : `${trimmed}.annot`;
}

export function suggestAnnotFilename(brief: Brief, analysis: Analysis, currentName?: string | null): string {
  if (currentName && currentName.trim()) {
    return ensureAnnotExtension(currentName);
  }
  const base = (brief.title || analysis.title || "").trim();
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "marginalia-annotations"}.annot`;
}

type SavePickerFn = (options?: {
  suggestedName?: string;
  types?: { description?: string; accept: Record<string, string[]> }[];
}) => Promise<{
  name: string;
  createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
}>;

export async function saveAnnotToDisk(
  content: string,
  filename: string,
): Promise<{ saved: boolean; filename: string }> {
  const targetName = ensureAnnotExtension(filename);
  const win = window as Window & { showSaveFilePicker?: SavePickerFn };

  if (typeof win.showSaveFilePicker === "function" && window.self === window.top) {
    try {
      const handle = await win.showSaveFilePicker({
        suggestedName: targetName,
        types: [
          {
            description: "Marginalia Annotation File",
            accept: { "application/json": [".annot"] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return { saved: true, filename: handle.name || targetName };
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        return { saved: false, filename: targetName };
      }
      // Fall through to Blob download if picker fails (e.g. SecurityError)
    }
  }

  const blob = new Blob([content], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = targetName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { saved: true, filename: targetName };
}

export async function readAnnotFile(file: File): Promise<{ brief: Brief; analysis: Analysis; filename: string }> {
  const text = await file.text();
  const { brief, analysis } = parseAnnotFile(text);
  return { brief, analysis, filename: file.name };
}
