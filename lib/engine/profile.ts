import type {
  ConfidenceMap,
  Profile,
  ProfileCategory,
  ProfileDelta,
} from "@/lib/types";
import { PROFILE_CATEGORIES } from "@/lib/types";

export function emptyConfidence(): ConfidenceMap {
  return PROFILE_CATEGORIES.reduce((acc, c) => {
    acc[c] = 0;
    return acc;
  }, {} as ConfidenceMap);
}

export function emptyProfile(): Profile {
  return {
    identity: {},
    responsibilities: [],
    behaviors: { routines: [], repeatedTasks: [], infoSources: [], workarounds: [] },
    emotions: { stress: [], anxiety: [], excitement: [], frustration: [], motivation: [] },
    goals: { career: [], financial: [], personal: [], social: [] },
    communities: [],
    problemClusters: [],
    founderFit: {},
    confidence: emptyConfidence(),
  };
}

// Union two string lists, trimming and dropping case-insensitive duplicates.
function unionStrings(base: string[], incoming?: string[]): string[] {
  if (!incoming || incoming.length === 0) return base;
  const seen = new Set(base.map((s) => s.trim().toLowerCase()));
  const out = [...base];
  for (const raw of incoming) {
    const value = raw?.trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(value);
    }
  }
  return out;
}

// Overwrite scalar fields only when the incoming value is non-empty.
function mergeScalars<T extends Record<string, string | undefined>>(
  base: T,
  incoming?: Partial<T>,
): T {
  if (!incoming) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(incoming)) {
    if (typeof v === "string" && v.trim()) {
      (out as Record<string, string>)[k] = v.trim();
    }
  }
  return out;
}

// Merge each named string-array bucket of a category (behaviors/emotions/goals).
function mergeBuckets<T extends Record<string, string[]>>(
  base: T,
  incoming?: Partial<Record<keyof T, string[]>>,
): T {
  if (!incoming) return base;
  const out = { ...base };
  for (const key of Object.keys(base) as (keyof T)[]) {
    out[key] = unionStrings(base[key], incoming[key]) as T[keyof T];
  }
  return out;
}

// Confidence is monotonic: it never drops (guards against the model
// under-reporting on a turn that happened to reveal little).
function mergeConfidence(
  base: ConfidenceMap,
  incoming?: Partial<ConfidenceMap>,
): ConfidenceMap {
  if (!incoming) return base;
  const out = { ...base };
  for (const c of PROFILE_CATEGORIES) {
    const next = incoming[c];
    if (typeof next === "number" && Number.isFinite(next)) {
      out[c] = Math.min(1, Math.max(out[c], next));
    }
  }
  return out;
}

/**
 * Merge a per-turn ProfileDelta into the accumulated Profile.
 * Pure: returns a new Profile, never mutates the input.
 */
export function mergeProfileDelta(profile: Profile, delta?: ProfileDelta): Profile {
  if (!delta) return profile;
  return {
    identity: mergeScalars(profile.identity, delta.identity),
    responsibilities: unionStrings(profile.responsibilities, delta.responsibilities),
    behaviors: mergeBuckets(profile.behaviors, delta.behaviors),
    emotions: mergeBuckets(profile.emotions, delta.emotions),
    goals: mergeBuckets(profile.goals, delta.goals),
    communities: unionStrings(profile.communities, delta.communities),
    problemClusters: unionStrings(profile.problemClusters, delta.problemClusters),
    founderFit: mergeScalars(profile.founderFit, delta.founderFit),
    confidence: mergeConfidence(profile.confidence, delta.confidence),
  };
}

// Overall progress (0..1): mean confidence across the eight categories.
export function overallConfidence(profile: Profile): number {
  const values = PROFILE_CATEGORIES.map((c) => profile.confidence[c] ?? 0);
  return values.reduce((a, b) => a + b, 0) / values.length;
}

// Categories that have any collected content (for the live profile panel).
export function coveredCategories(profile: Profile): ProfileCategory[] {
  return PROFILE_CATEGORIES.filter((c) => (profile.confidence[c] ?? 0) > 0);
}
