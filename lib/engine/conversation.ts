import type { Profile, ProfileCategory, Stage } from "@/lib/types";
import { STAGES } from "@/lib/types";

// Confidence a phase's target categories must reach before we advance.
export const CONFIDENCE_THRESHOLD = 0.5;
// Floor/ceiling on turns per phase. Cap kept low (2) so the interview stays
// brisk — a phase advances as soon as its categories are covered, and never
// lingers past two exchanges (docs/06 defines no transition rules).
export const MIN_TURNS_PER_STAGE = 1;
export const MAX_TURNS_PER_STAGE = 2;

// Which profile categories each phase is trying to fill (docs/05 ↔ docs/06 map).
// Phases fold several docs/06 areas together to keep the conversation short.
const STAGE_TARGETS: Record<Stage, ProfileCategory[]> = {
  grounding: ["identity", "responsibilities", "behaviors"],
  friction: ["emotions", "behaviors"],
  community: ["communities"],
  focus: ["problemClusters", "founderFit"],
  report: [],
};

export function stageIndex(stage: Stage): number {
  return STAGES.indexOf(stage);
}

export function isTerminalStage(stage: Stage): boolean {
  return stage === "report";
}

function targetsSatisfied(stage: Stage, profile: Profile): boolean {
  const targets = STAGE_TARGETS[stage];
  if (targets.length === 0) return true;
  return targets.every((c) => (profile.confidence[c] ?? 0) >= CONFIDENCE_THRESHOLD);
}

/**
 * Decide the stage for the *next* turn given the current stage, the updated
 * profile, how many turns we've spent here, and the model's suggestion.
 *
 * Rules (plan A5):
 *  - Never go backwards, never skip more than one stage ahead of the model's hint.
 *  - Advance once target-category confidence clears the threshold (respecting a
 *    minimum dwell), or force-advance when the max-turns cap is hit.
 */
export function nextStage(
  current: Stage,
  profile: Profile,
  turnsInStage: number,
  suggested?: Stage,
): Stage {
  if (isTerminalStage(current)) return current;

  const currentIdx = stageIndex(current);
  const forward = (n: number): Stage => STAGES[Math.min(currentIdx + n, STAGES.length - 1)];

  const readyByConfidence =
    turnsInStage + 1 >= MIN_TURNS_PER_STAGE && targetsSatisfied(current, profile);
  const forcedByCap = turnsInStage + 1 >= MAX_TURNS_PER_STAGE;

  if (!readyByConfidence && !forcedByCap) {
    return current;
  }

  // Ready to move. Honor the model's suggestion, but clamp it so it can only
  // move forward and by at most one stage beyond the natural next one.
  const naturalNext = forward(1);
  if (suggested) {
    const suggestedIdx = stageIndex(suggested);
    if (suggestedIdx > currentIdx) {
      return STAGES[Math.min(suggestedIdx, currentIdx + 2)];
    }
  }
  return naturalNext;
}

// True once the interview has reached the focus phase. Note the UI also unlocks
// the report on problem count alone (see useConversation), so a user with dense
// answers can generate early without waiting to reach this phase.
export function readyForReport(current: Stage): boolean {
  return stageIndex(current) >= stageIndex("focus");
}
