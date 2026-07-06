import { streamText } from "ai";
import { chatModel, isModelConfigured } from "@/lib/ai/client";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { buildReplyPrompt } from "@/lib/ai/prompts/turn";
import type { Session } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ChatBody {
  session: Session;
  message: string;
}

// Streams the assistant's plain-text reply (the fast path the user waits on).
// Structured profile/problem extraction happens separately in /api/extract so
// the slow, non-streaming guided-JSON work stays off the conversation's
// critical path.
export async function POST(req: Request) {
  if (!isModelConfigured()) {
    return Response.json(
      { error: "LLM not configured. Set NVIDIA_API_KEY (and NVIDIA_MODEL_ID)." },
      { status: 503 },
    );
  }

  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { session, message } = body;
  if (!session || typeof message !== "string" || !message.trim()) {
    return Response.json(
      { error: "Body must include { session, message }." },
      { status: 400 },
    );
  }

  const result = streamText({
    model: chatModel,
    system: SYSTEM_PROMPT,
    prompt: buildReplyPrompt(session, message.trim()),
  });

  return result.toTextStreamResponse();
}
