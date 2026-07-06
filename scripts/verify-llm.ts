// Live end-to-end test of the two-call turn (needs .env.local with a real key).
// 1) streamed prose reply  2) background structured extraction.
// Run with: npm run verify:llm
import { streamText, generateText, Output } from "ai";
import { chatModel, extractModel, MODEL_ID, isModelConfigured } from "@/lib/ai/client";
import { extractionSchema } from "@/lib/ai/schemas";
import { SYSTEM_PROMPT, EXTRACT_SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { buildReplyPrompt, buildExtractPrompt } from "@/lib/ai/prompts/turn";
import { createSession } from "@/lib/session/factory";

async function main() {
  console.log(`model: ${MODEL_ID}\nconfigured: ${isModelConfigured()}\n`);
  if (!isModelConfigured()) throw new Error("NVIDIA_API_KEY missing");

  const session = createSession();
  const userMessage =
    "I run a small dental clinic. Every morning I spend an hour on the phone confirming appointments, and patients still no-show constantly.";

  // 1) Streamed reply (the fast path).
  console.log("--- reply (streamed) ---");
  const started = Date.now();
  let firstAt = 0;
  const reply = streamText({
    model: chatModel,
    system: SYSTEM_PROMPT,
    prompt: buildReplyPrompt(session, userMessage),
  });
  let text = "";
  for await (const delta of reply.textStream) {
    if (!firstAt) firstAt = Date.now();
    text += delta;
    process.stdout.write(delta);
  }
  console.log(
    `\n[reply] TTFT ${firstAt ? firstAt - started : "n/a"}ms | total ${Date.now() - started}ms`,
  );

  // 2) Background structured extraction.
  console.log("\n--- extraction (guided JSON) ---");
  const exStart = Date.now();
  const { output } = await generateText({
    model: extractModel,
    output: Output.object({ schema: extractionSchema, name: "extraction" }),
    system: EXTRACT_SYSTEM_PROMPT,
    prompt: buildExtractPrompt(session, userMessage, text),
  });
  console.log(`[extract] ${Date.now() - exStart}ms`);
  console.log("suggestedStage:", output.suggestedStage);
  console.log("profileDelta:", JSON.stringify(output.profileDelta));
  console.log("problemSignals:", JSON.stringify(output.problemSignals, null, 2));
}

main().catch((e) => {
  console.error("\nLLM verify FAILED:", e?.message ?? e);
  process.exit(1);
});
