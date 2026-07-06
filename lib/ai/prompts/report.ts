import type { Session } from "@/lib/types";

export function buildReportPrompt(session: Session): string {
  const { profile, problems } = session;

  const problemList = problems.length
    ? problems.map((p) => `- ${p.title}: ${p.description}`).join("\n")
    : "(no distinct problems captured)";

  const profileBits = [
    profile.identity.occupation && `Occupation: ${profile.identity.occupation}`,
    profile.identity.location && `Location: ${profile.identity.location}`,
    profile.responsibilities.length &&
      `Responsibilities: ${profile.responsibilities.join(", ")}`,
    profile.behaviors.workarounds.length &&
      `Workarounds: ${profile.behaviors.workarounds.join(", ")}`,
    profile.emotions.frustration.length &&
      `Frustrations: ${profile.emotions.frustration.join(", ")}`,
    profile.communities.length && `Communities: ${profile.communities.join(", ")}`,
  ]
    .filter(Boolean)
    .join("\n");

  return `Write the closing report for this problem-discovery session.

PROFILE:
${profileBits || "(sparse profile)"}

PROBLEMS DISCOVERED:
${problemList}

Produce:
- profileSummary: 2-3 sentence, second-person ("You...") portrait of this
  person and the world they operate in. Warm, specific, non-generic.
- problemClusters: group the problems into 2-4 named themes (e.g. "Coordination",
  "Information fragmentation", "Manual busywork"), each listing the problem
  titles that belong to it.
- validationSuggestions: 3-5 concrete next steps to validate the top
  opportunities using real-world evidence (people to talk to, things to observe,
  the last-time-it-happened questions to ask) — never "build an MVP" as step one.

Return ONLY raw JSON (no markdown, no code fences) matching this exact shape:
{
  "profileSummary": string,
  "problemClusters": [ { "cluster": string, "problems": string[] } ],
  "validationSuggestions": string[]
}`;
}
