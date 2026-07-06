// Live test of the back half of the pipeline: opportunity scoring + report.
// Seeds a "completed interview" session, then runs the real /api/opportunities
// and /api/report logic against the model. Run: npm run verify:pipeline
import { generateText, Output } from "ai";
import { extractModel, isModelConfigured, MODEL_ID } from "@/lib/ai/client";
import { opportunitiesResponseSchema, reportDraftSchema } from "@/lib/ai/schemas";
import { EXTRACT_SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { buildOpportunitiesPrompt } from "@/lib/ai/prompts/opportunities";
import { buildReportPrompt } from "@/lib/ai/prompts/report";
import { buildOpportunities } from "@/lib/engine/opportunity";
import { assembleReport } from "@/lib/engine/report";
import { createSession } from "@/lib/session/factory";
import type { Problem } from "@/lib/types";

async function main() {
  console.log(`model: ${MODEL_ID}\n`);
  if (!isModelConfigured()) throw new Error("NVIDIA_API_KEY missing");

  // A session as if the interview had reached opportunity generation.
  const session = createSession();
  session.stage = "opportunity_generation";
  session.profile.identity = { occupation: "dental clinic owner", location: "Pune, India" };
  session.profile.behaviors.workarounds = [
    "manual morning confirmation calls",
    "paper appointment book",
  ];
  session.profile.emotions.frustration = ["wasted mornings", "empty chairs from no-shows"];
  session.profile.communities = ["local small-clinic owners"];
  session.profile.founderFit = {
    domainKnowledge: "runs the clinic daily",
    accessToUsers: "knows many local clinic owners",
  };
  const problems: Problem[] = [
    { id: "p1", title: "Manual appointment confirmation", description: "Owner spends ~1 hour every morning calling patients to confirm appointments.", severity: 3, frequency: 5, marketSize: 3 },
    { id: "p2", title: "High no-show rate despite confirmations", description: "Patients still no-show frequently even after the calls.", severity: 4, frequency: 4, marketSize: 3 },
    { id: "p3", title: "No way to backfill cancelled slots", description: "When someone cancels or no-shows, the slot just sits empty.", severity: 4, frequency: 3, marketSize: 3 },
  ];
  session.problems = problems;

  // --- /api/opportunities logic ---
  console.log("--- opportunities ---");
  let t = Date.now();
  const opp = await generateText({
    model: extractModel,
    output: Output.object({ schema: opportunitiesResponseSchema, name: "opportunities" }),
    system: EXTRACT_SYSTEM_PROMPT,
    prompt: buildOpportunitiesPrompt(problems, session.profile),
  });
  const opportunities = buildOpportunities(opp.output.opportunities, problems);
  session.opportunities = opportunities;
  console.log(`(${Date.now() - t}ms, ${opportunities.length} scored & ranked)`);
  for (const o of opportunities) {
    console.log(`  [${o.priority} · ${o.score}] ${o.title}`);
    console.log(`     ${o.rationale}`);
    console.log(`     directions: ${o.softwareDirections.join("; ")}`);
  }

  // --- /api/report logic ---
  console.log("\n--- report ---");
  t = Date.now();
  const rep = await generateText({
    model: extractModel,
    output: Output.object({ schema: reportDraftSchema, name: "report" }),
    system: EXTRACT_SYSTEM_PROMPT,
    prompt: buildReportPrompt(session),
  });
  const report = assembleReport(rep.output, opportunities);
  console.log(`(${Date.now() - t}ms)`);
  console.log("\nSummary:", report.profileSummary);
  console.log("\nClusters:");
  for (const c of report.problemClusters) console.log(`  • ${c.cluster}: ${c.problems.join(", ")}`);
  console.log("\nValidation steps:");
  report.validationSuggestions.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

  console.log("\n✓ full pipeline produced a report");
}

main().catch((e) => {
  console.error("\npipeline verify FAILED:", e?.message ?? e);
  process.exit(1);
});
