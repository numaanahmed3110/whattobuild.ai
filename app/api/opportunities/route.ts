import { generateText, Output } from "ai";
import { extractModel, isModelConfigured } from "@/lib/ai/client";
import { opportunitiesResponseSchema } from "@/lib/ai/schemas";
import { EXTRACT_SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { buildOpportunitiesPrompt } from "@/lib/ai/prompts/opportunities";
import { buildOpportunities } from "@/lib/engine/opportunity";
import type { Problem, Profile } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface OpportunitiesBody {
  problems: Problem[];
  profile: Profile;
}

export async function POST(req: Request) {
  if (!isModelConfigured()) {
    return Response.json(
      { error: "LLM not configured. Set NVIDIA_API_KEY (and NVIDIA_MODEL_ID)." },
      { status: 503 },
    );
  }

  let body: OpportunitiesBody;
  try {
    body = (await req.json()) as OpportunitiesBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { problems, profile } = body;
  if (!Array.isArray(problems) || !profile) {
    return Response.json(
      { error: "Body must include { problems, profile }." },
      { status: 400 },
    );
  }
  if (problems.length === 0) {
    return Response.json({ opportunities: [] });
  }

  const { output } = await generateText({
    model: extractModel,
    output: Output.object({ schema: opportunitiesResponseSchema, name: "opportunities" }),
    system: EXTRACT_SYSTEM_PROMPT,
    prompt: buildOpportunitiesPrompt(problems, profile),
  });

  // Scoring math is done in code (engine), not trusted to the model.
  const opportunities = buildOpportunities(output.opportunities, problems);
  return Response.json({ opportunities });
}
