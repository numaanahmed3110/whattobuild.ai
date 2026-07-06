import { generateText, Output } from "ai";
import { extractModel, isModelConfigured } from "@/lib/ai/client";
import { extractionSchema } from "@/lib/ai/schemas";
import { EXTRACT_SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { buildExtractPrompt } from "@/lib/ai/prompts/turn";
import type { Session } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

interface ExtractBody {
  session: Session;
  message: string;
  reply: string;
}

// Background structured extraction for a completed exchange (guided JSON, no
// streaming). Called by the client after the reply has streamed in; its result
// updates the profile, problem list, and stage without blocking the chat.
export async function POST(req: Request) {
  if (!isModelConfigured()) {
    return Response.json(
      { error: "LLM not configured. Set NVIDIA_API_KEY (and NVIDIA_MODEL_ID)." },
      { status: 503 },
    );
  }

  let body: ExtractBody;
  try {
    body = (await req.json()) as ExtractBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { session, message, reply } = body;
  if (!session || typeof message !== "string") {
    return Response.json(
      { error: "Body must include { session, message, reply }." },
      { status: 400 },
    );
  }

  const { output } = await generateText({
    model: extractModel,
    output: Output.object({ schema: extractionSchema, name: "extraction" }),
    system: EXTRACT_SYSTEM_PROMPT,
    prompt: buildExtractPrompt(session, message, reply ?? ""),
  });

  return Response.json({ extraction: output });
}
