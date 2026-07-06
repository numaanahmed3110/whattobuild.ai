import type { FinalReport, Opportunity, ReportDraft } from "@/lib/types";

/**
 * Assemble the final report from the LLM's narrative draft (profile summary,
 * clusters, validation suggestions) and the already-scored opportunities.
 * Opportunities are the authoritative, code-scored list — not re-derived here.
 */
export function assembleReport(
  draft: ReportDraft,
  opportunities: Opportunity[],
): FinalReport {
  return {
    profileSummary: draft.profileSummary.trim(),
    problemClusters: draft.problemClusters
      .map((c) => ({
        cluster: c.cluster.trim(),
        problems: c.problems.map((p) => p.trim()).filter(Boolean),
      }))
      .filter((c) => c.cluster && c.problems.length > 0),
    opportunities,
    validationSuggestions: draft.validationSuggestions
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
