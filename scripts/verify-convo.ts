// Demonstrates the shortened interview: run a realistic conversation and show
// how quickly it reaches report-readiness. Mirrors the client hook's per-turn
// logic. Run: npm run verify:convo
import { streamText } from "ai";
import { generateJson } from "@/lib/ai/json";
import { chatModel, extractModel } from "@/lib/ai/client";
import { extractionSchema } from "@/lib/ai/schemas";
import { SYSTEM_PROMPT, EXTRACT_SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { buildReplyPrompt, buildExtractPrompt } from "@/lib/ai/prompts/turn";
import { mergeProfileDelta } from "@/lib/engine/profile";
import { aggregateProblems } from "@/lib/engine/problems";
import { nextStage, readyForReport } from "@/lib/engine/conversation";
import { createSession, openingMessage } from "@/lib/session/factory";
import { genId } from "@/lib/id";
import type { Session } from "@/lib/types";

const USER_TURNS = [
  "I run a small tuition center. Mornings are all admin — collecting fees, chasing parents on WhatsApp about attendance, and juggling a paper timetable.",
  "The worst part is fee reminders — I check a paper register, then message each parent one by one. It eats an hour and I still miss some.",
  "When a teacher is absent I scramble to rearrange classes by calling parents. I keep everything in a notebook and a few WhatsApp broadcast lists.",
  "Other tuition owners I know have the exact same mess — fees, attendance, substitute juggling. Some use spreadsheets but nobody has one place for it.",
];

function canGenerateReport(s: Session): boolean {
  return s.problems.length >= 2 || (readyForReport(s.stage) && s.problems.length >= 1);
}

async function main() {
  const session = createSession();
  console.log(`opening: "${openingMessage().content.slice(0, 60)}…"\n`);

  for (let i = 0; i < USER_TURNS.length; i++) {
    const message = USER_TURNS[i];
    const base: Session = { ...session, messages: [...session.messages] };

    // 1) streamed reply
    const reply = await streamText({
      model: chatModel,
      system: SYSTEM_PROMPT,
      prompt: buildReplyPrompt(session, message),
    }).text;

    session.messages.push(
      { id: genId("msg"), role: "user", content: message },
      { id: genId("msg"), role: "assistant", content: reply },
    );

    // 2) background extraction → apply via engine
    const ex = await generateJson(extractionSchema, {
      model: extractModel,
      system: EXTRACT_SYSTEM_PROMPT,
      prompt: buildExtractPrompt(base, message, reply),
    });
    session.profile = mergeProfileDelta(session.profile, ex.profileDelta);
    session.problems = aggregateProblems(session.problems, ex.problemSignals);
    const st = nextStage(session.stage, session.profile, session.turnsInStage, ex.suggestedStage);
    session.turnsInStage = st === session.stage ? session.turnsInStage + 1 : 0;
    session.stage = st;

    console.log(
      `turn ${i + 1}: stage=${session.stage.padEnd(10)} problems=${session.problems.length} ` +
        `reportReady=${canGenerateReport(session) ? "YES ✅" : "no"}`,
    );
    console.log(`   Q: ${reply.split("\n").filter(Boolean).pop()?.slice(0, 120)}`);
  }

  console.log(
    `\nProblems captured (${session.problems.length}):`,
    session.problems.map((p) => p.title).join(" | "),
  );
}

main().catch((e) => {
  console.error("convo verify FAILED:", e?.message ?? e);
  process.exit(1);
});
