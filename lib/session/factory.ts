import type { Message, Session } from "@/lib/types";
import { genId } from "@/lib/id";
import { emptyProfile } from "@/lib/engine/profile";

// The very first assistant turn — fixed so the app opens instantly without
// waiting on the model, and so the opening always follows the docs/06
// Introduction intent (who they are, what they do, why they came).
export const OPENING_MESSAGE =
  "Hi — I'm here to help you find real problems worth building software for. " +
  "Not by brainstorming ideas, but by understanding your world. " +
  "To start: what do you spend most of your time doing day to day?";

export function openingMessage(): Message {
  return { id: genId("msg"), role: "assistant", content: OPENING_MESSAGE };
}

export function createSession(): Session {
  return {
    id: genId("sess"),
    createdAt: Date.now(),
    stage: "introduction",
    turnsInStage: 0,
    messages: [openingMessage()],
    profile: emptyProfile(),
    problems: [],
    opportunities: [],
  };
}
