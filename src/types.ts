export type CategoryId =
  | "imagery"
  | "figurative"
  | "sound"
  | "structure"
  | "diction"
  | "symbolism"
  | "theme"
  | "other";

export interface Annotation {
  id: string;
  quote: string;
  technique: string;
  category: CategoryId;
  explanation: string;
  effect?: string;
  occurrence?: number;
  /** Exact offsets – set when created with the AI highlight tool */
  start?: number;
  end?: number;
  source?: "import" | "tool";
}

export interface Analysis {
  title?: string;
  author?: string;
  summary?: string;
  overview?: Record<string, string>;
  themes?: { theme: string; explanation: string }[];
  keyIdeas?: { idea: string; explanation: string }[];
  interestingQuotes?: { quote: string; why: string }[];
  structure?: { label: string; lines?: string; summary: string }[];
  questions?: string[];
  glossary?: { term: string; meaning: string }[];
  annotations: Annotation[];
}

export type ExtraId =
  | "summary"
  | "overview"
  | "themes"
  | "keyIdeas"
  | "quotes"
  | "structure"
  | "questions"
  | "glossary";

export interface Brief {
  title: string;
  author: string;
  poem: string;
  focus: string;
  techniques: string[];
  level: string;
  density: number;
  extras: Record<ExtraId, boolean>;
}

export interface Settings {
  apiKey: string;
  model: string;
  remember: boolean;
}

export interface ResolvedAnnotation extends Annotation {
  range: [number, number] | null;
}

export interface AnnotFile {
  format: "marginalia-annot";
  version: 1;
  savedAt: string;
  brief: Brief;
  analysis: Analysis;
}
