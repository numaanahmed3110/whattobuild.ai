import type { Opportunity, OpportunityScores, Priority } from "@/lib/types";

const PRIORITY_STYLES: Record<Priority, string> = {
  high: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-amber-500/30",
  low: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 ring-zinc-500/30",
};

const FACTOR_LABELS: Record<keyof OpportunityScores, string> = {
  frequency: "Frequency",
  severity: "Severity",
  marketSize: "Market",
  solutionGap: "Gap",
  softwareFeasibility: "Feasibility",
  founderFit: "Founder fit",
};

export function OpportunityCard({ opportunity }: { opportunity: Opportunity }) {
  const { title, priority, score, scores, rationale, softwareDirections, problem } =
    opportunity;

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <header className="mb-3 flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold leading-snug">{title}</h3>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ${PRIORITY_STYLES[priority]}`}
        >
          {priority} · {score}
        </span>
      </header>

      <p className="mb-3 text-sm leading-relaxed text-fg/90">{rationale}</p>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {(Object.keys(FACTOR_LABELS) as (keyof OpportunityScores)[]).map((k) => (
          <span
            key={k}
            className="rounded-md bg-bg px-2 py-1 text-xs text-muted ring-1 ring-border"
          >
            {FACTOR_LABELS[k]} <span className="font-semibold text-fg">{scores[k]}</span>
          </span>
        ))}
      </div>

      {softwareDirections.length > 0 && (
        <div className="mb-3">
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Software directions
          </h4>
          <ul className="list-disc space-y-0.5 pl-5 text-sm text-fg/90">
            {softwareDirections.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="border-t border-border pt-3 text-xs text-muted">
        <span className="font-medium">From:</span> {problem.title}
      </p>
    </article>
  );
}
