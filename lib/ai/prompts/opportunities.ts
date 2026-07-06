import type { Problem, Profile } from "@/lib/types";

function founderContext(p: Profile): string {
  const bits = [
    p.identity.occupation && `occupation: ${p.identity.occupation}`,
    p.founderFit.domainKnowledge && `domain knowledge: ${p.founderFit.domainKnowledge}`,
    p.founderFit.accessToUsers && `access to users: ${p.founderFit.accessToUsers}`,
    p.founderFit.passion && `passion: ${p.founderFit.passion}`,
    p.founderFit.experience && `experience: ${p.founderFit.experience}`,
    p.communities.length ? `communities: ${p.communities.join(", ")}` : null,
  ].filter(Boolean);
  return bits.length ? bits.join("\n") : "(limited founder context)";
}

export function buildOpportunitiesPrompt(problems: Problem[], profile: Profile): string {
  const problemList = problems
    .map(
      (p) =>
        `- id=${p.id} | ${p.title} — ${p.description} (severity ${p.severity}, frequency ${p.frequency}, marketSize ${p.marketSize})`,
    )
    .join("\n");

  return `Turn the discovered problems below into scored software opportunities.

FOUNDER CONTEXT (for the founderFit factor):
${founderContext(profile)}

PROBLEMS:
${problemList}

For EACH problem, produce one opportunity object with:
- problemId: copy the id EXACTLY from the problem it maps to.
- title: a crisp, specific software direction (avoid generic clichés).
- scores: rate 1-5 on frequency, severity, marketSize, solutionGap
  (HIGHER solutionGap = existing solutions are worse or absent),
  softwareFeasibility, and founderFit (can THIS person realistically pursue it).
- rationale: 1-2 sentences on why this matters and who it's for.
- softwareDirections: 2-4 concrete approaches.

Favor invisible, niche, coordination, and information-fragmentation problems.
Do not compute a total score — only provide the 1-5 factor ratings.

Return ONLY raw JSON (no markdown, no code fences) matching this exact shape:
{
  "opportunities": [
    {
      "problemId": string,
      "title": string,
      "scores": { "frequency": number, "severity": number, "marketSize": number, "solutionGap": number, "softwareFeasibility": number, "founderFit": number },
      "rationale": string,
      "softwareDirections": string[]
    }
  ]
}
All score values are integers 1-5. problemId must copy a problem id above exactly.`;
}
