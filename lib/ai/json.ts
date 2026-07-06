import { generateText, type LanguageModel } from "ai";
import type { ZodType } from "zod";

// NVIDIA's Mistral endpoint ignores native schema-constrained output and tends
// to wrap JSON in ```` ```json ```` fences, so we drive structured calls
// ourselves: plain text generation with the exact shape in the prompt, then
// fence-strip + Zod validate here. Model-agnostic and robust.

// Models often emit `null` for fields they don't know instead of omitting them,
// which trips `.optional()` (string | undefined, not null). Recursively drop
// null/undefined so "unknown" fields simply become absent.
function pruneNulls(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.filter((v) => v !== null && v !== undefined).map(pruneNulls);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === null || v === undefined) continue;
      out[k] = pruneNulls(v);
    }
    return out;
  }
  return value;
}

function stripToJson(text: string): string {
  let t = text.trim();
  // Prefer the contents of a fenced ```json ... ``` block if present.
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) t = fenced[1].trim();
  // Fall back to the outermost {...} span, tolerating any surrounding prose.
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first !== -1 && last > first) t = t.slice(first, last + 1);
  return t;
}

export interface GenerateJsonOptions {
  model: LanguageModel;
  system: string;
  prompt: string;
  /** Extra attempts if the model returns unparseable / non-conforming JSON. */
  retries?: number;
}

/**
 * Generate a JSON object of shape T. Returns the Zod-validated value, or throws
 * after exhausting retries. The caller decides whether a failure is fatal
 * (opportunities/report) or best-effort (extraction).
 */
export async function generateJson<T>(
  schema: ZodType<T>,
  { model, system, prompt, retries = 1 }: GenerateJsonOptions,
): Promise<T> {
  let lastError = "";
  for (let attempt = 0; attempt <= retries; attempt++) {
    const reminder =
      attempt === 0
        ? ""
        : `\n\nYour previous reply was invalid (${lastError}). Return ONLY the raw JSON object — no prose, no markdown, no code fences.`;

    const { text } = await generateText({ model, system, prompt: prompt + reminder });

    let parsed: unknown;
    try {
      parsed = pruneNulls(JSON.parse(stripToJson(text)));
    } catch {
      lastError = "not valid JSON";
      continue;
    }

    const result = schema.safeParse(parsed);
    if (result.success) return result.data;
    lastError = result.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
  }
  throw new Error(`Model did not return valid JSON (${lastError}).`);
}
