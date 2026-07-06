// Smoke test for the deterministic engine logic (no LLM involved).
// Run with: npm run verify:engine
import assert from "node:assert/strict";

import { emptyProfile, mergeProfileDelta, overallConfidence } from "@/lib/engine/profile";
import { aggregateProblems } from "@/lib/engine/problems";
import {
  buildOpportunities,
  computeScore,
  priorityFor,
} from "@/lib/engine/opportunity";
import { nextStage } from "@/lib/engine/conversation";
import type { Problem, ProfileDelta } from "@/lib/types";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log("profile merge");
check("merges scalars, unions arrays, and raises confidence monotonically", () => {
  let p = emptyProfile();
  const d1: ProfileDelta = {
    identity: { occupation: "teacher" },
    behaviors: { workarounds: ["spreadsheet"] },
    confidence: { identity: 0.5, behaviors: 0.4 },
  };
  p = mergeProfileDelta(p, d1);
  assert.equal(p.identity.occupation, "teacher");
  assert.deepEqual(p.behaviors.workarounds, ["spreadsheet"]);
  assert.equal(p.confidence.identity, 0.5);

  const d2: ProfileDelta = {
    behaviors: { workarounds: ["Spreadsheet", "sticky notes"] }, // dup (case) + new
    confidence: { identity: 0.2, behaviors: 0.8 }, // identity should NOT drop
  };
  p = mergeProfileDelta(p, d2);
  assert.deepEqual(p.behaviors.workarounds, ["spreadsheet", "sticky notes"]);
  assert.equal(p.confidence.identity, 0.5, "confidence must be monotonic");
  assert.equal(p.confidence.behaviors, 0.8);
  assert.ok(overallConfidence(p) > 0);
});

console.log("problem aggregation");
check("dedupes by title and keeps the strongest ratings", () => {
  let problems = aggregateProblems([], [
    { title: "Manual invoicing", description: "short", severity: 2, frequency: 3, marketSize: 2 },
  ]);
  assert.equal(problems.length, 1);

  problems = aggregateProblems(problems, [
    { title: "manual invoicing", description: "a much longer description", severity: 4, frequency: 2, marketSize: 3 },
    { title: "Scheduling chaos", description: "new", severity: 5, frequency: 5, marketSize: 4 },
  ]);
  assert.equal(problems.length, 2, "case-insensitive dedupe");
  const invoicing = problems.find((p) => p.title.toLowerCase() === "manual invoicing")!;
  assert.equal(invoicing.severity, 4, "keeps max severity");
  assert.equal(invoicing.frequency, 3, "keeps max frequency");
  assert.equal(invoicing.description, "a much longer description", "keeps longer description");
});

console.log("opportunity scoring");
check("computes the 6-factor product and clamps to 1..5", () => {
  assert.equal(computeScore({ frequency: 5, severity: 5, marketSize: 5, solutionGap: 5, softwareFeasibility: 5, founderFit: 5 }), 15625);
  assert.equal(computeScore({ frequency: 1, severity: 1, marketSize: 1, solutionGap: 1, softwareFeasibility: 1, founderFit: 1 }), 1);
  // out-of-range values are clamped
  assert.equal(computeScore({ frequency: 9, severity: 0, marketSize: 3, solutionGap: 3, softwareFeasibility: 3, founderFit: 3 }), 5 * 1 * 3 * 3 * 3 * 3);
});

check("priority bands map score → high/medium/low", () => {
  assert.equal(priorityFor(15625), "high");
  assert.equal(priorityFor(2000), "high");
  assert.equal(priorityFor(1999), "medium");
  assert.equal(priorityFor(400), "medium");
  assert.equal(priorityFor(399), "low");
  assert.equal(priorityFor(1), "low");
});

check("buildOpportunities links drafts to problems, scores, and ranks desc", () => {
  const problems: Problem[] = [
    { id: "p1", title: "A", description: "", severity: 3, frequency: 3, marketSize: 3 },
    { id: "p2", title: "B", description: "", severity: 3, frequency: 3, marketSize: 3 },
  ];
  const opps = buildOpportunities(
    [
      { problemId: "p1", title: "Low", scores: { frequency: 2, severity: 2, marketSize: 2, solutionGap: 2, softwareFeasibility: 2, founderFit: 2 }, rationale: "r", softwareDirections: ["x"] },
      { problemId: "p2", title: "High", scores: { frequency: 5, severity: 5, marketSize: 5, solutionGap: 5, softwareFeasibility: 5, founderFit: 5 }, rationale: "r", softwareDirections: ["y"] },
      { problemId: "missing", title: "Dropped", scores: { frequency: 5, severity: 5, marketSize: 5, solutionGap: 5, softwareFeasibility: 5, founderFit: 5 }, rationale: "r", softwareDirections: [] },
    ],
    problems,
  );
  assert.equal(opps.length, 2, "draft with unknown problemId is dropped");
  assert.equal(opps[0].title, "High", "sorted by score desc");
  assert.equal(opps[0].score, 15625);
  assert.equal(opps[0].priority, "high");
});

console.log("stage machine");
check("stays until confidence or max-turns, then advances (no skips/backwards)", () => {
  const p = emptyProfile();
  // grounding targets identity/responsibilities/behaviors; nothing known → stay
  assert.equal(nextStage("grounding", p, 0), "grounding");
  // hit the max-turns cap (2) → force advance one phase
  assert.equal(nextStage("grounding", p, 1), "friction");
  // confidence satisfied → advance
  p.confidence.identity = 0.7;
  p.confidence.responsibilities = 0.6;
  p.confidence.behaviors = 0.6;
  assert.equal(nextStage("grounding", p, 0), "friction");
  // model suggestion can jump at most 2 ahead of current (grounding→focus clamps to community)
  assert.equal(nextStage("grounding", p, 0, "focus"), "community");
  // never goes backwards (forced advance from community → focus, not grounding)
  assert.equal(nextStage("community", p, 1, "grounding"), "focus");
  // terminal stage is sticky
  assert.equal(nextStage("report", p, 9), "report");
});

console.log(`\nAll ${passed} engine checks passed.`);
