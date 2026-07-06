import type {
  Opportunity,
  OpportunityDraft,
  OpportunityScores,
  Priority,
  Problem,
} from "@/lib/types";
import { genId } from "@/lib/id";

// Priority bands over the raw 6-factor product (range 1..15625), plan A6.
// Tunable in one place — the docs define no thresholds.
export const PRIORITY_BANDS = { high: 2000, medium: 400 } as const;

const clamp15 = (n: number): number => Math.min(5, Math.max(1, Math.round(n)));

// The scoring formula (docs/07): a pure product of six 1..5 factors.
export function computeScore(scores: OpportunityScores): number {
  return (
    clamp15(scores.frequency) *
    clamp15(scores.severity) *
    clamp15(scores.marketSize) *
    clamp15(scores.solutionGap) *
    clamp15(scores.softwareFeasibility) *
    clamp15(scores.founderFit)
  );
}

export function priorityFor(score: number): Priority {
  if (score >= PRIORITY_BANDS.high) return "high";
  if (score >= PRIORITY_BANDS.medium) return "medium";
  return "low";
}

function normalizeScores(scores: OpportunityScores): OpportunityScores {
  return {
    frequency: clamp15(scores.frequency),
    severity: clamp15(scores.severity),
    marketSize: clamp15(scores.marketSize),
    solutionGap: clamp15(scores.solutionGap),
    softwareFeasibility: clamp15(scores.softwareFeasibility),
    founderFit: clamp15(scores.founderFit),
  };
}

/**
 * Turn the LLM's opportunity drafts into scored, ranked Opportunities.
 * Scoring math lives here (not in the LLM): the model rates the six factors,
 * code computes the product + priority band. Drafts whose problemId doesn't
 * resolve are dropped. Result is sorted by score, descending.
 */
export function buildOpportunities(
  drafts: OpportunityDraft[],
  problems: Problem[],
): Opportunity[] {
  const byId = new Map(problems.map((p) => [p.id, p]));

  const opportunities: Opportunity[] = [];
  for (const draft of drafts) {
    const problem = byId.get(draft.problemId);
    if (!problem) continue;
    const scores = normalizeScores(draft.scores);
    const score = computeScore(scores);
    opportunities.push({
      id: genId("opp"),
      title: draft.title.trim(),
      problem,
      scores,
      score,
      priority: priorityFor(score),
      rationale: draft.rationale.trim(),
      softwareDirections: draft.softwareDirections.map((s) => s.trim()).filter(Boolean),
    });
  }

  return opportunities.sort((a, b) => b.score - a.score);
}
