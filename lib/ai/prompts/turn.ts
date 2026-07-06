import type { Profile, Session, Stage } from "@/lib/types";
import { STAGE_LABELS } from "@/lib/types";

// What each stage is trying to draw out (docs/06). Guides the model's next
// question; the deterministic stage machine (engine/conversation.ts) decides
// when to actually advance.
const STAGE_INTENT: Record<Stage, string> = {
  introduction: "Understand who they are, what they do, and why they came. Keep it light.",
  identity_mapping: "Fill in identity: occupation, rough age, location, family/life context.",
  routine_mapping: "Map daily activities, responsibilities, and repetitive work.",
  frustration_discovery: "Surface delays, stress, inefficiencies, and confusion in their day.",
  workaround_discovery:
    "Find the workarounds — spreadsheets, notes, reminders, manual processes they rely on.",
  community_discovery:
    "Explore problems around them: family, friends, coworkers, local/business community.",
  problem_analysis:
    "Reflect the strongest recurring problems back and probe frequency, severity, and failed fixes.",
  opportunity_generation:
    "Explore whether software could realistically help, and whether THIS person could pursue it (founder fit).",
  report: "Wrap up warmly; the report is being generated.",
};

function list(label: string, items: string[]): string | null {
  const clean = items.filter(Boolean);
  return clean.length ? `${label}: ${clean.join(", ")}` : null;
}

// Compact snapshot of what we already know, so the model doesn't re-ask.
function profileSnapshot(p: Profile): string {
  const lines: (string | null)[] = [
    p.identity.occupation ? `occupation: ${p.identity.occupation}` : null,
    p.identity.location ? `location: ${p.identity.location}` : null,
    p.identity.age ? `age: ${p.identity.age}` : null,
    p.identity.familyContext ? `family: ${p.identity.familyContext}` : null,
    list("responsibilities", p.responsibilities),
    list("routines", p.behaviors.routines),
    list("repeated tasks", p.behaviors.repeatedTasks),
    list("workarounds", p.behaviors.workarounds),
    list("frustrations", p.emotions.frustration),
    list("stress", p.emotions.stress),
    list("communities", p.communities),
    list("problem clusters", p.problemClusters),
  ];
  const known = lines.filter(Boolean);
  return known.length ? known.join("\n") : "(nothing yet)";
}

function transcript(session: Session, limit = 12): string {
  return session.messages
    .slice(-limit)
    .map((m) => `${m.role === "user" ? "User" : "You"}: ${m.content}`)
    .join("\n");
}

// Prompt for the streamed conversational reply (plain text).
export function buildReplyPrompt(session: Session, message: string): string {
  const stage = session.stage;
  return `CURRENT STAGE: ${STAGE_LABELS[stage]} (${stage})
STAGE INTENT: ${STAGE_INTENT[stage]}

WHAT YOU ALREADY KNOW (do not re-ask these):
${profileSnapshot(session.profile)}

RECENT CONVERSATION:
${transcript(session)}

The user just replied:
"${message}"

Reply now in plain text. Briefly reflect what you heard, then ask ONE concrete
question that advances the current stage's intent, grounded in their last answer.`;
}

// Prompt for the background structured-extraction call. Sees the full exchange
// (including the reply we just gave) so stage/profile inference is well-grounded.
export function buildExtractPrompt(
  session: Session,
  message: string,
  assistantReply: string,
): string {
  const stage = session.stage;
  return `CURRENT STAGE: ${STAGE_LABELS[stage]} (${stage})
STAGE INTENT: ${STAGE_INTENT[stage]}

WHAT IS ALREADY KNOWN:
${profileSnapshot(session.profile)}

RECENT CONVERSATION:
${transcript(session)}

LATEST EXCHANGE:
User: "${message}"
Interviewer: "${assistantReply}"

Extract the structured object. Suggest the next stage only when the current
stage's intent feels satisfied; otherwise keep the same stage.`;
}
