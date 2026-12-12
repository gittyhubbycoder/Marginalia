import type { Analysis, Annotation, Brief, ResolvedAnnotation } from "../types";
import { CATEGORY_IDS, guessCategory } from "./categories";
import type { ChatMessage } from "./openrouter";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/* ------------------------------------------------------------------ */
/* Quote anchoring                                                     */
/* ------------------------------------------------------------------ */

function normalise(text: string) {
  let s = "";
  const map: number[] = [];
  let prevSpace = false;
  for (let i = 0; i < text.length; i++) {
    let ch = text[i];
    if (/\s/.test(ch)) {
      if (prevSpace || s.length === 0) continue;
      ch = " ";
      prevSpace = true;
    } else {
      prevSpace = false;
      if (/[‘’‛′]/.test(ch)) ch = "'";
      else if (/[“”„″]/.test(ch)) ch = '"';
      else if (/[–—―‒]/.test(ch)) ch = "-";
      ch = ch.toLowerCase();
    }
    s += ch;
    map.push(i);
  }
  return { s, map };
}

function locate(hay: ReturnType<typeof normalise>, needleRaw: string, occurrence: number): [number, number] | null {
  const needle = normalise(needleRaw.replace(/\s*\/\s*/g, " ")).s.trim();
  if (!needle) return null;
  let idx = -1;
  let from = 0;
  let found = 0;
  let first = -1;
  while (true) {
    const i = hay.s.indexOf(needle, from);
    if (i === -1) break;
    found++;
    if (first === -1) first = i;
    idx = i;
    if (found >= occurrence) break;
    from = i + 1;
  }
  if (idx === -1) return null;
  if (found < occurrence) idx = first;
  const start = hay.map[idx];
  const end = hay.map[idx + needle.length - 1] + 1;
  return [start, end];
}

export function findQuote(poem: string, quote: string, occurrence = 1): [number, number] | null {
  const hay = normalise(poem);
  const direct = locate(hay, quote, occurrence);
  if (direct) return direct;
  // quotes with ellipses: anchor on the longest fragment
  const frags = quote
    .split(/…|\.{3}/)
    .map((f) => f.trim())
    .filter(Boolean);
  if (frags.length > 1) {
    const longest = frags.sort((a, b) => b.length - a.length)[0];
    return locate(hay, longest, occurrence);
  }
  // trim surrounding punctuation
  const trimmed = quote.replace(/^[\s"'“”‘’.,;:!?—–-]+|[\s"'“”‘’.,;:!?—–-]+$/g, "");
  if (trimmed && trimmed !== quote) return locate(hay, trimmed, occurrence);
  return null;
}

export function resolveAnnotations(poem: string, annotations: Annotation[]): ResolvedAnnotation[] {
  return annotations.map((a) => {
    if (a.start !== undefined && a.end !== undefined && poem.slice(a.start, a.end) === a.quote) {
      return { ...a, range: [a.start, a.end] as [number, number] };
    }
    return { ...a, range: findQuote(poem, a.quote, a.occurrence ?? 1) };
  });
}

/* ------------------------------------------------------------------ */
/* JSON parsing                                                        */
/* ------------------------------------------------------------------ */

function extractJson(raw: string): unknown {
  let text = raw.trim();
  text = text.replace(/^```(?:json|JSON)?\s*/i, "").replace(/```\s*$/i, "").trim();
  const firstObj = text.indexOf("{");
  const firstArr = text.indexOf("[");
  let start = firstObj;
  let endChar = "}";
  if (firstObj === -1 || (firstArr !== -1 && firstArr < firstObj)) {
    start = firstArr;
    endChar = "]";
  }
  if (start === -1) throw new Error("No JSON found. Paste the full JSON object returned by the AI.");
  const end = text.lastIndexOf(endChar);
  if (end <= start) throw new Error("The JSON looks cut off – the AI response may have been truncated.");
  const slice = text.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch (first) {
    try {
      return JSON.parse(slice.replace(/,\s*([}\]])/g, "$1"));
    } catch {
      throw new Error(`Couldn't parse the JSON: ${(first as Error).message}`);
    }
  }
}

const str = (v: unknown): string => {
  if (v == null) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join("\n");
  if (typeof v === "object") return Object.values(v as object).map(str).filter(Boolean).join("\n\n");
  return "";
};

const pick = (o: any, ...keys: string[]) => {
  for (const k of keys) if (o && o[k] != null && o[k] !== "") return o[k];
  return undefined;
};

export function normaliseAnnotation(raw: any, opts?: { preserveMeta?: boolean }): Annotation | null {
  if (!raw || typeof raw !== "object") return null;
  const quote = str(pick(raw, "quote", "text", "passage", "excerpt", "phrase"));
  if (!quote) return null;
  const technique = str(pick(raw, "technique", "device", "name", "type")) || "Note";
  const catRaw = str(raw.category);
  const category = catRaw && (CATEGORY_IDS as string[]).includes(catRaw.toLowerCase())
    ? (catRaw.toLowerCase() as Annotation["category"])
    : guessCategory(`${catRaw} ${technique}`);
  const occ = Number(raw.occurrence);
  const preserve = !!opts?.preserveMeta;
  const id = preserve && typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : uid();
  const source: Annotation["source"] =
    preserve && (raw.source === "tool" || raw.source === "import") ? raw.source : "import";
  const start =
    preserve && Number.isInteger(raw.start) && raw.start >= 0 ? (raw.start as number) : undefined;
  const end =
    preserve && start !== undefined && Number.isInteger(raw.end) && raw.end >= start
      ? (raw.end as number)
      : undefined;
  return {
    id,
    quote,
    technique,
    category,
    explanation: str(pick(raw, "explanation", "analysis", "comment", "note", "description")),
    effect: str(pick(raw, "effect", "impact", "significance")) || undefined,
    occurrence: Number.isFinite(occ) && occ > 0 ? Math.floor(occ) : undefined,
    ...(start !== undefined && end !== undefined ? { start, end } : {}),
    source,
  };
}

function list<T>(v: unknown, map: (x: any) => T | null): T[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = v.map(map).filter((x): x is T => x !== null);
  return out.length ? out : undefined;
}

export function normaliseAnalysisObject(
  obj: any,
  opts?: { allowEmpty?: boolean; preserveMeta?: boolean },
): Analysis {
  if (!obj || typeof obj !== "object") throw new Error("Expected a JSON object.");

  const annRaw = pick(obj, "annotations", "highlights", "notes");
  const seenIds = new Set<string>();
  const annotations = (Array.isArray(annRaw) ? annRaw : [])
    .map((x) => normaliseAnnotation(x, { preserveMeta: opts?.preserveMeta }))
    .filter((a): a is Annotation => !!a)
    .map((a) => {
      if (!seenIds.has(a.id)) {
        seenIds.add(a.id);
        return a;
      }
      const fresh = uid();
      seenIds.add(fresh);
      return { ...a, id: fresh };
    });

  const known = ["summary", "overview", "themes", "keyIdeas", "interestingQuotes", "annotations", "highlights"];
  if (!opts?.allowEmpty && !annotations.length && !known.some((k) => obj[k] != null)) {
    throw new Error("This JSON doesn't look like a poem analysis (no annotations or summary found).");
  }

  let overview: Record<string, string> | undefined;
  if (obj.overview && typeof obj.overview === "object") {
    overview = {};
    for (const [k, v] of Object.entries(obj.overview)) {
      const s = str(v);
      if (s) overview[k] = s;
    }
    if (!Object.keys(overview).length) overview = undefined;
  }

  return {
    title: str(obj.title) || undefined,
    author: str(obj.author) || undefined,
    summary: str(obj.summary) || undefined,
    overview,
    themes: list(obj.themes, (x) =>
      typeof x === "string"
        ? { theme: x, explanation: "" }
        : x && (pick(x, "theme", "name", "title"))
          ? { theme: str(pick(x, "theme", "name", "title")), explanation: str(pick(x, "explanation", "description", "details")) }
          : null,
    ),
    keyIdeas: list(obj.keyIdeas ?? obj.key_ideas, (x) =>
      typeof x === "string"
        ? { idea: x, explanation: "" }
        : x && pick(x, "idea", "title", "name")
          ? { idea: str(pick(x, "idea", "title", "name")), explanation: str(pick(x, "explanation", "description", "details")) }
          : null,
    ),
    interestingQuotes: list(obj.interestingQuotes ?? obj.quotes ?? obj.interesting_quotes, (x) =>
      typeof x === "string"
        ? { quote: x, why: "" }
        : x && pick(x, "quote", "text")
          ? { quote: str(pick(x, "quote", "text")), why: str(pick(x, "why", "explanation", "significance", "reason")) }
          : null,
    ),
    structure: list(obj.structure ?? obj.stanzaBreakdown, (x) =>
      x && typeof x === "object"
        ? {
            label: str(pick(x, "label", "stanza", "name", "title")) || "Section",
            lines: str(pick(x, "lines", "range")) || undefined,
            summary: str(pick(x, "summary", "explanation", "description")),
          }
        : null,
    ),
    questions: list(obj.questions ?? obj.discussionQuestions, (x) => (str(x) ? str(x) : null)),
    glossary: list(obj.glossary, (x) =>
      x && pick(x, "term", "word")
        ? { term: str(pick(x, "term", "word")), meaning: str(pick(x, "meaning", "definition", "explanation")) }
        : null,
    ),
    annotations,
  };
}

export function parseAnalysis(raw: string): Analysis {
  const json: any = extractJson(raw);
  const obj: any = Array.isArray(json) ? { annotations: json } : json;
  return normaliseAnalysisObject(obj);
}

export function parseSelectionResponse(raw: string): Annotation[] {
  const json: any = extractJson(raw);
  const arr = Array.isArray(json) ? json : (pick(json, "annotations", "highlights", "notes") ?? [json]);
  return (Array.isArray(arr) ? arr : [])
    .map((x) => normaliseAnnotation(x))
    .filter((a): a is Annotation => !!a)
    .map((a) => ({ ...a, source: "tool" as const }));
}

/* ------------------------------------------------------------------ */
/* Prompt builders                                                     */
/* ------------------------------------------------------------------ */

export const DENSITY_OPTIONS = [
  { value: 8, label: "Light", hint: "~8 notes" },
  { value: 15, label: "Balanced", hint: "~15 notes" },
  { value: 25, label: "Thorough", hint: "~25 notes" },
  { value: 40, label: "Exhaustive", hint: "~40 notes" },
];

export const LEVELS = ["General reader", "GCSE / high school", "A-level / AP", "University / academic"];

export const TECHNIQUES = [
  "Imagery", "Metaphor", "Simile", "Personification", "Alliteration", "Assonance", "Sibilance",
  "Rhyme & rhythm", "Enjambment", "Caesura", "Symbolism", "Irony", "Tone & diction", "Repetition",
  "Juxtaposition", "Volta / turn", "Form & structure", "Allusion",
];

export const EXTRAS: { id: keyof Brief["extras"]; label: string; hint: string }[] = [
  { id: "summary", label: "Summary", hint: "Plain-English summary" },
  { id: "overview", label: "Overview", hint: "Form, speaker, tone, mood, rhyme, meter, context" },
  { id: "themes", label: "Themes", hint: "Major themes explained" },
  { id: "keyIdeas", label: "Key ideas", hint: "Central arguments & ideas" },
  { id: "quotes", label: "Interesting quotes", hint: "Most striking lines and why" },
  { id: "structure", label: "Structure", hint: "Stanza-by-stanza breakdown" },
  { id: "questions", label: "Discussion questions", hint: "For essays or seminars" },
  { id: "glossary", label: "Glossary", hint: "Hard words & references" },
];

const CATEGORY_LIST = CATEGORY_IDS.join(" | ");

export function buildPrompt(b: Brief): string {
  const schema: Record<string, unknown> = {
    title: "poem title",
    author: "poet (or 'Unknown')",
  };
  if (b.extras.summary) schema.summary = "A clear 3-5 sentence summary of what happens / is said in the poem.";
  if (b.extras.overview)
    schema.overview = {
      form: "e.g. Petrarchan sonnet, free verse",
      speaker: "who is speaking, to whom",
      tone: "tone of the speaker",
      mood: "mood created for the reader",
      rhymeScheme: "e.g. ABABCDCDEFEFGG",
      meter: "e.g. iambic pentameter, with variations",
      context: "relevant historical / biographical context",
    };
  if (b.extras.themes) schema.themes = [{ theme: "short theme name", explanation: "1-3 sentences with evidence" }];
  if (b.extras.keyIdeas) schema.keyIdeas = [{ idea: "short statement of a key idea", explanation: "1-3 sentences" }];
  if (b.extras.quotes)
    schema.interestingQuotes = [{ quote: "exact words from the poem", why: "why this line is striking or important" }];
  if (b.extras.structure)
    schema.structure = [{ label: "e.g. Stanza 1 / Octave", lines: "e.g. 1-4", summary: "what happens and how it connects" }];
  if (b.extras.questions) schema.questions = ["thought-provoking discussion or essay question"];
  if (b.extras.glossary) schema.glossary = [{ term: "word or reference", meaning: "meaning in context" }];
  schema.annotations = [
    {
      quote: "EXACT words copied from the poem",
      occurrence: 1,
      technique: "specific technique name, e.g. Metaphor, Enjambment, Sibilance",
      category: `one of: ${CATEGORY_LIST}`,
      explanation: "what the technique is and how it is used in this passage",
      effect: "the effect on the reader and how it supports meaning",
    },
  ];

  const lines: string[] = [];
  lines.push(
    "You are an expert literary critic and teacher. Analyse the poem below and reply with ONLY one valid JSON object – no markdown code fences, no text before or after it.",
    "",
    "## THE POEM",
  );
  if (b.title.trim()) lines.push(`Title: ${b.title.trim()}`);
  if (b.author.trim()) lines.push(`Author: ${b.author.trim()}`);
  lines.push('"""', b.poem.replace(/\r\n/g, "\n").trim(), '"""', "", "## MY BRIEF");
  lines.push(`- Audience / level: ${b.level}`);
  lines.push(`- Aim for roughly ${b.density} annotations, spread across the whole poem and ordered as they appear.`);
  if (b.techniques.length) lines.push(`- Pay particular attention to these techniques: ${b.techniques.join(", ")}.`);
  if (b.focus.trim()) lines.push(`- What I want annotated / extra instructions: ${b.focus.trim()}`);
  lines.push(
    "",
    "## RULES FOR THE \"annotations\" ARRAY",
    '1. "quote" MUST be copied EXACTLY from the poem above – same words, spelling and punctuation. Never paraphrase. If the quote spans a line break, write a single space instead of the break.',
    "2. Keep quotes short and precise (usually 1-12 words) so the highlight is targeted. Do not use ellipses.",
    '3. If the same words occur more than once, set "occurrence" (1 = first time, 2 = second…). Otherwise omit it.',
    `4. "category" must be exactly one of: ${CATEGORY_LIST}.`,
    '5. "technique" is the specific, correct name of the device. Only name techniques that are genuinely present.',
    '6. "explanation" says what the technique is doing here; "effect" says what it does to the reader / meaning.',
    "7. Quotes may overlap if two techniques share words, but prefer distinct passages.",
    "",
    "## JSON FORMAT (follow exactly; arrays may contain as many items as needed)",
    JSON.stringify(schema, null, 2),
    "",
    "Return only the JSON object.",
  );
  return lines.join("\n");
}

export function buildSelectionMessages(opts: {
  poem: string;
  title?: string;
  author?: string;
  selection: string;
  instruction: string;
  level: string;
}): ChatMessage[] {
  const schema = {
    annotations: [
      {
        quote: "EXACT words copied from the selected passage (a sub-phrase of it, or all of it)",
        technique: "specific technique name",
        category: `one of: ${CATEGORY_LIST}`,
        explanation: "what the technique is and how it works here",
        effect: "the effect on the reader / contribution to meaning",
      },
    ],
  };
  return [
    {
      role: "system",
      content:
        "You are an expert literary critic and teacher annotating a poem. You reply with ONLY a valid JSON object, no markdown fences and no extra commentary.",
    },
    {
      role: "user",
      content: [
        `Poem${opts.title ? ` – "${opts.title}"` : ""}${opts.author ? ` by ${opts.author}` : ""}:`,
        '"""',
        opts.poem.trim(),
        '"""',
        "",
        "The reader highlighted this passage and wants it annotated:",
        `>>> ${opts.selection}`,
        "",
        `Audience level: ${opts.level}.`,
        opts.instruction.trim() ? `Extra instructions: ${opts.instruction.trim()}` : "",
        "",
        "Identify the 1-3 most significant techniques, ideas or effects in the highlighted passage. Each \"quote\" must be copied EXACTLY from the highlighted passage (use the whole passage if one note covers it all). Only name techniques that are genuinely present.",
        "",
        "Respond in this JSON format:",
        JSON.stringify(schema, null, 2),
      ]
        .filter((l) => l !== "")
        .join("\n"),
    },
  ];
}
