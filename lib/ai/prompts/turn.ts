import type { Profile, Session, Stage } from "@/lib/types";
import { STAGE_LABELS } from "@/lib/types";

// What each phase is trying to draw out (folds several docs/06 areas together).
// Guides the model's next question; the stage machine (engine/conversation.ts)
// decides when to actually advance. Each phase should be covered in ~1 strong,
// high-yield question, not a long back-and-forth.
const STAGE_INTENT: Record<Stage, string> = {
  grounding:
    "In ONE rich, open question get the big picture: who they are, what they do, and the shape of their day — occupation, context, daily routine, and the work they repeat most.",
  friction:
    "Draw out what's painful and how they cope: delays, stress, confusion, AND the workarounds they lean on (spreadsheets, notes, reminders, manual steps). Ask about a specific recent time it happened.",
  community:
    "Widen out: recurring problems they notice in the people around them — family, coworkers, customers, their local or professional community.",
  focus:
    "Reflect the 2-3 strongest recurring problems back to them, confirm frequency/severity and what they've already tried, and gauge whether THIS person could realistically build for it (founder fit). Then let them know they can generate their report whenever they're ready.",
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

Reply now in plain text. Briefly reflect what you heard, then ask ONE concrete,
high-yield question that advances this phase's intent, grounded in their last
answer. Be efficient — this is a busy person on mobile who should reach a useful
report in about five exchanges. Don't linger once a phase's intent is met; a
single open question that invites a story is better than several small ones.`;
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

Suggest the next stage only when the current stage's intent feels satisfied;
otherwise keep the same stage.

Return ONLY raw JSON (no markdown, no code fences) matching this exact shape.
Omit any profileDelta field you did not learn this exchange:
{
  "profileDelta": {
    "identity": { "age": string, "occupation": string, "location": string, "familyContext": string },
    "responsibilities": string[],
    "behaviors": { "routines": string[], "repeatedTasks": string[], "infoSources": string[], "workarounds": string[] },
    "emotions": { "stress": string[], "anxiety": string[], "excitement": string[], "frustration": string[], "motivation": string[] },
    "goals": { "career": string[], "financial": string[], "personal": string[], "social": string[] },
    "communities": string[],
    "problemClusters": string[],
    "founderFit": { "domainKnowledge": string, "accessToUsers": string, "passion": string, "experience": string },
    "confidence": { "identity": number, "responsibilities": number, "behaviors": number, "emotions": number, "goals": number, "communities": number, "problemClusters": number, "founderFit": number }
  },
  "problemSignals": [ { "title": string, "description": string, "severity": number, "frequency": number, "marketSize": number } ],
  "suggestedStage": "grounding" | "friction" | "community" | "focus" | "report"
}
confidence values are 0..1; severity/frequency/marketSize are integers 1-5. problemSignals is [] if none surfaced.`;
}
