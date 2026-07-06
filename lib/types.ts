// Canonical domain contract for whattobuild.ai.
// The docs (docs/05, docs/07, docs/11) give field names only; the concrete
// types + shapes live here and are the single source of truth. Zod schemas in
// lib/ai/schemas.ts mirror these for structured LLM output.

// ---------------------------------------------------------------------------
// Conversation stages (docs/06 state machine)
// ---------------------------------------------------------------------------

// Compact 4-phase interview (each phase folds in several of the docs/06
// discovery areas) so a useful report is reachable in ~4-6 exchanges instead
// of a stage-per-turn slog. The structured profile is the memory, so fewer,
// higher-yield questions retain the same information.
export const STAGES = [
  "grounding", // who they are + daily routine + repeated work
  "friction", // frustrations, delays, workarounds, manual tools
  "community", // problems in the people/community around them
  "focus", // reflect strongest problems, probe severity/feasibility + founder fit
  "report",
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  grounding: "Grounding",
  friction: "Friction",
  community: "Around you",
  focus: "Focus",
  report: "Report",
};

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export type Role = "user" | "assistant";

export interface Message {
  id: string;
  role: Role;
  content: string;
}

// ---------------------------------------------------------------------------
// Psychological profile (docs/05) — 8 categories
// ---------------------------------------------------------------------------

export const PROFILE_CATEGORIES = [
  "identity",
  "responsibilities",
  "behaviors",
  "emotions",
  "goals",
  "communities",
  "problemClusters",
  "founderFit",
] as const;

export type ProfileCategory = (typeof PROFILE_CATEGORIES)[number];

// Note: these are `type` aliases (not interfaces) on purpose — object type
// aliases carry an implicit index signature, so they stay assignable to the
// Record<string, …> parameters of the generic merge helpers in engine/profile.
export type Identity = {
  age?: string;
  occupation?: string;
  location?: string;
  familyContext?: string;
};

export type Behaviors = {
  routines: string[];
  repeatedTasks: string[];
  infoSources: string[];
  workarounds: string[];
};

export type Emotions = {
  stress: string[];
  anxiety: string[];
  excitement: string[];
  frustration: string[];
  motivation: string[];
};

export type Goals = {
  career: string[];
  financial: string[];
  personal: string[];
  social: string[];
};

export type FounderFit = {
  domainKnowledge?: string;
  accessToUsers?: string;
  passion?: string;
  experience?: string;
};

// Confidence per category, 0..1 (docs/05 "Update Confidence").
export type ConfidenceMap = Record<ProfileCategory, number>;

export interface Profile {
  identity: Identity;
  responsibilities: string[];
  behaviors: Behaviors;
  emotions: Emotions;
  goals: Goals;
  communities: string[];
  problemClusters: string[]; // observed cluster labels (information, coordination, ...)
  founderFit: FounderFit;
  confidence: ConfidenceMap;
}

// ---------------------------------------------------------------------------
// Problems (docs/11) — extracted signals aggregated across turns
// ---------------------------------------------------------------------------

export interface Problem {
  id: string;
  title: string;
  description: string;
  severity: number; // 1..5
  frequency: number; // 1..5
  marketSize: number; // 1..5
}

// A single-turn extracted signal before it is aggregated/deduped into a Problem.
export interface ProblemSignal {
  title: string;
  description: string;
  severity: number;
  frequency: number;
  marketSize: number;
}

// ---------------------------------------------------------------------------
// Opportunities (docs/07 scoring, docs/11 model)
// ---------------------------------------------------------------------------

export type Priority = "high" | "medium" | "low";

export interface OpportunityScores {
  frequency: number; // 1..5 — how often it occurs
  severity: number; // 1..5 — emotional & operational impact
  marketSize: number; // 1..5 — how many people face it
  solutionGap: number; // 1..5 — higher = worse/absent existing solutions
  softwareFeasibility: number; // 1..5 — can software improve it
  founderFit: number; // 1..5 — can this user realistically pursue it
}

export interface Opportunity {
  id: string;
  title: string;
  problem: Problem; // the source problem, embedded
  scores: OpportunityScores;
  score: number; // product of the six factors (1..15625)
  priority: Priority;
  rationale: string;
  softwareDirections: string[];
}

// ---------------------------------------------------------------------------
// Final report (docs/03 reporting requirements)
// ---------------------------------------------------------------------------

export interface ProblemClusterGroup {
  cluster: string;
  problems: string[];
}

export interface FinalReport {
  profileSummary: string;
  problemClusters: ProblemClusterGroup[];
  opportunities: Opportunity[];
  validationSuggestions: string[];
}

// ---------------------------------------------------------------------------
// Session — the whole client-held state object (POSTed to stateless routes)
// ---------------------------------------------------------------------------

export interface Session {
  id: string;
  createdAt: number;
  stage: Stage;
  turnsInStage: number;
  messages: Message[];
  profile: Profile;
  problems: Problem[];
  opportunities: Opportunity[];
  report?: FinalReport;
}

// ---------------------------------------------------------------------------
// Per-turn LLM output (docs/08 "Outputs"): one structured object per turn.
// ---------------------------------------------------------------------------

// A partial, additive update to the profile produced each turn.
export interface ProfileDelta {
  identity?: Identity;
  responsibilities?: string[];
  behaviors?: Partial<Behaviors>;
  emotions?: Partial<Emotions>;
  goals?: Partial<Goals>;
  communities?: string[];
  problemClusters?: string[];
  founderFit?: FounderFit;
  confidence?: Partial<ConfidenceMap>;
}

// Background extraction result for a completed exchange (the prose reply is
// streamed separately, so it is not part of this structured object).
export interface ExtractionResult {
  profileDelta: ProfileDelta;
  problemSignals: ProblemSignal[];
  suggestedStage: Stage;
}

// Payloads for the on-demand endpoints.
export interface OpportunityDraft {
  problemId: string;
  title: string;
  scores: OpportunityScores;
  rationale: string;
  softwareDirections: string[];
}

export interface ReportDraft {
  profileSummary: string;
  problemClusters: ProblemClusterGroup[];
  validationSuggestions: string[];
}
