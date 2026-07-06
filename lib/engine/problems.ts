import type { Problem, ProblemSignal } from "@/lib/types";
import { genId } from "@/lib/id";

const clamp15 = (n: number): number => Math.min(5, Math.max(1, Math.round(n)));

function normalizeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Fold this turn's problem signals into the accumulated problem list.
 * Signals with a title matching an existing problem update that problem
 * (keeping the strongest severity/frequency/marketSize and the longer
 * description); genuinely new titles are appended. Pure — returns a new array.
 */
export function aggregateProblems(
  existing: Problem[],
  signals: ProblemSignal[] | undefined,
): Problem[] {
  if (!signals || signals.length === 0) return existing;

  const byTitle = new Map<string, Problem>();
  for (const p of existing) byTitle.set(normalizeTitle(p.title), p);

  for (const signal of signals) {
    const title = signal.title?.trim();
    if (!title) continue;
    const key = normalizeTitle(title);
    const prior = byTitle.get(key);

    if (prior) {
      byTitle.set(key, {
        ...prior,
        description:
          signal.description && signal.description.length > prior.description.length
            ? signal.description.trim()
            : prior.description,
        severity: Math.max(prior.severity, clamp15(signal.severity)),
        frequency: Math.max(prior.frequency, clamp15(signal.frequency)),
        marketSize: Math.max(prior.marketSize, clamp15(signal.marketSize)),
      });
    } else {
      byTitle.set(key, {
        id: genId("prob"),
        title,
        description: signal.description?.trim() ?? "",
        severity: clamp15(signal.severity),
        frequency: clamp15(signal.frequency),
        marketSize: clamp15(signal.marketSize),
      });
    }
  }

  return [...byTitle.values()];
}
