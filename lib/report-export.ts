import type { FinalReport } from "@/lib/types";

// Plain-text rendering of the report for the client-side download (plan Q3:
// session is disposable, but a user can export their own report as text).
export function reportToText(report: FinalReport): string {
  const lines: string[] = [];
  lines.push("whattobuild.ai — Problem & Opportunity Report");
  lines.push("=".repeat(48), "");

  lines.push("WHO YOU ARE", report.profileSummary, "");

  if (report.opportunities.length) {
    lines.push("OPPORTUNITIES WORTH EXPLORING", "");
    for (const o of report.opportunities) {
      lines.push(`• ${o.title}  [${o.priority.toUpperCase()} · score ${o.score}]`);
      lines.push(`  ${o.rationale}`);
      const s = o.scores;
      lines.push(
        `  factors — frequency ${s.frequency}, severity ${s.severity}, market ${s.marketSize}, gap ${s.solutionGap}, feasibility ${s.softwareFeasibility}, founder-fit ${s.founderFit}`,
      );
      if (o.softwareDirections.length) {
        lines.push(`  directions: ${o.softwareDirections.join("; ")}`);
      }
      lines.push(`  from problem: ${o.problem.title}`, "");
    }
  }

  if (report.problemClusters.length) {
    lines.push("PROBLEM CLUSTERS", "");
    for (const c of report.problemClusters) {
      lines.push(`• ${c.cluster}`);
      for (const p of c.problems) lines.push(`  - ${p}`);
      lines.push("");
    }
  }

  if (report.validationSuggestions.length) {
    lines.push("HOW TO VALIDATE NEXT", "");
    report.validationSuggestions.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
    lines.push("");
  }

  return lines.join("\n");
}
