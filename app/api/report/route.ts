import { generateText, Output } from "ai";
import { extractModel, isModelConfigured } from "@/lib/ai/client";
import { reportDraftSchema } from "@/lib/ai/schemas";
import { EXTRACT_SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { buildReportPrompt } from "@/lib/ai/prompts/report";
import { assembleReport } from "@/lib/engine/report";
import type { Session } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ReportBody {
  session: Session;
}

export async function POST(req: Request) {
  if (!isModelConfigured()) {
    return Response.json(
      { error: "LLM not configured. Set NVIDIA_API_KEY (and NVIDIA_MODEL_ID)." },
      { status: 503 },
    );
  }

  let body: ReportBody;
  try {
    body = (await req.json()) as ReportBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { session } = body;
  if (!session || !session.profile) {
    return Response.json({ error: "Body must include { session }." }, { status: 400 });
  }

  const { output } = await generateText({
    model: extractModel,
    output: Output.object({ schema: reportDraftSchema, name: "report" }),
    system: EXTRACT_SYSTEM_PROMPT,
    prompt: buildReportPrompt(session),
  });

  // Opportunities are already scored on the client/session — attach them as-is.
  const finalReport = assembleReport(output, session.opportunities);
  return Response.json({ finalReport });
}
