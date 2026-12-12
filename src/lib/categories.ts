import type { CategoryId } from "../types";

export interface CategoryStyle {
  label: string;
  hint: string;
  bg: string;
  bgActive: string;
  border: string;
  ring: string;
  dot: string;
  chip: string;
  text: string;
}

export const CATEGORIES: Record<CategoryId, CategoryStyle> = {
  imagery: {
    label: "Imagery",
    hint: "Sensory description, visual detail",
    bg: "bg-sky-200/70",
    bgActive: "bg-sky-300",
    border: "border-sky-500",
    ring: "ring-sky-500",
    dot: "bg-sky-500",
    chip: "bg-sky-50 text-sky-800 border-sky-200",
    text: "text-sky-700",
  },
  figurative: {
    label: "Figurative language",
    hint: "Metaphor, simile, personification, irony…",
    bg: "bg-violet-200/70",
    bgActive: "bg-violet-300",
    border: "border-violet-500",
    ring: "ring-violet-500",
    dot: "bg-violet-500",
    chip: "bg-violet-50 text-violet-800 border-violet-200",
    text: "text-violet-700",
  },
  sound: {
    label: "Sound & rhythm",
    hint: "Alliteration, assonance, rhyme, meter",
    bg: "bg-yellow-200/80",
    bgActive: "bg-yellow-300",
    border: "border-yellow-500",
    ring: "ring-yellow-500",
    dot: "bg-yellow-500",
    chip: "bg-yellow-50 text-yellow-800 border-yellow-200",
    text: "text-yellow-700",
  },
  structure: {
    label: "Structure & form",
    hint: "Enjambment, caesura, stanza, syntax, repetition",
    bg: "bg-emerald-200/70",
    bgActive: "bg-emerald-300",
    border: "border-emerald-500",
    ring: "ring-emerald-500",
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-800 border-emerald-200",
    text: "text-emerald-700",
  },
  diction: {
    label: "Diction & tone",
    hint: "Word choice, connotation, register",
    bg: "bg-rose-200/70",
    bgActive: "bg-rose-300",
    border: "border-rose-500",
    ring: "ring-rose-500",
    dot: "bg-rose-500",
    chip: "bg-rose-50 text-rose-800 border-rose-200",
    text: "text-rose-700",
  },
  symbolism: {
    label: "Symbolism & allusion",
    hint: "Symbols, motifs, allusions",
    bg: "bg-fuchsia-200/70",
    bgActive: "bg-fuchsia-300",
    border: "border-fuchsia-500",
    ring: "ring-fuchsia-500",
    dot: "bg-fuchsia-500",
    chip: "bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200",
    text: "text-fuchsia-700",
  },
  theme: {
    label: "Theme & context",
    hint: "Big ideas, historical or biographical context",
    bg: "bg-orange-200/70",
    bgActive: "bg-orange-300",
    border: "border-orange-500",
    ring: "ring-orange-500",
    dot: "bg-orange-500",
    chip: "bg-orange-50 text-orange-800 border-orange-200",
    text: "text-orange-700",
  },
  other: {
    label: "Other",
    hint: "Anything else worth noting",
    bg: "bg-slate-200/80",
    bgActive: "bg-slate-300",
    border: "border-slate-500",
    ring: "ring-slate-500",
    dot: "bg-slate-500",
    chip: "bg-slate-50 text-slate-700 border-slate-200",
    text: "text-slate-600",
  },
};

export const CATEGORY_IDS = Object.keys(CATEGORIES) as CategoryId[];

export function guessCategory(value: string): CategoryId {
  const v = value.toLowerCase().trim();
  if ((CATEGORY_IDS as string[]).includes(v)) return v as CategoryId;
  if (/imag|visual|sensory/.test(v)) return "imagery";
  if (/metaphor|simile|personif|hyperbol|oxymor|paradox|iron|apostroph|metonym|synecdoch|figur|conceit|juxtapos/.test(v))
    return "figurative";
  if (/allit|assonan|consonan|rhym|rhythm|onomat|sibil|sound|meter|metre|music|iamb|cacoph|euphon/.test(v)) return "sound";
  if (/enjamb|caesura|stanza|form|structur|volta|sonnet|punctuat|repetit|anaphor|refrain|syntax|inversion|line|couplet/.test(v))
    return "structure";
  if (/diction|tone|word|connot|register|language|mood|lexi|imperative/.test(v)) return "diction";
  if (/symbol|motif|allegor|allusion|archetyp/.test(v)) return "symbolism";
  if (/theme|context|idea|hubris|message/.test(v)) return "theme";
  return "other";
}
