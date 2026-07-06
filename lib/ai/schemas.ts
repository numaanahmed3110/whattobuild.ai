import { z } from "zod";
import { STAGES, type Stage } from "@/lib/types";

// Zod mirrors of the domain contract in lib/types.ts. Used by the API routes
// as the `Output.object` schema for generateText, so the structured-output
// shape has exactly one definition.

const score = z.number().min(1).max(5);

const identitySchema = z
  .object({
    age: z.string().optional(),
    occupation: z.string().optional(),
    location: z.string().optional(),
    familyContext: z.string().optional(),
  })
  .optional();

const behaviorsSchema = z
  .object({
    routines: z.array(z.string()).optional(),
    repeatedTasks: z.array(z.string()).optional(),
    infoSources: z.array(z.string()).optional(),
    workarounds: z.array(z.string()).optional(),
  })
  .optional();

const emotionsSchema = z
  .object({
    stress: z.array(z.string()).optional(),
    anxiety: z.array(z.string()).optional(),
    excitement: z.array(z.string()).optional(),
    frustration: z.array(z.string()).optional(),
    motivation: z.array(z.string()).optional(),
  })
  .optional();

const goalsSchema = z
  .object({
    career: z.array(z.string()).optional(),
    financial: z.array(z.string()).optional(),
    personal: z.array(z.string()).optional(),
    social: z.array(z.string()).optional(),
  })
  .optional();

const founderFitSchema = z
  .object({
    domainKnowledge: z.string().optional(),
    accessToUsers: z.string().optional(),
    passion: z.string().optional(),
    experience: z.string().optional(),
  })
  .optional();

const confidenceSchema = z
  .object({
    identity: z.number().min(0).max(1).optional(),
    responsibilities: z.number().min(0).max(1).optional(),
    behaviors: z.number().min(0).max(1).optional(),
    emotions: z.number().min(0).max(1).optional(),
    goals: z.number().min(0).max(1).optional(),
    communities: z.number().min(0).max(1).optional(),
    problemClusters: z.number().min(0).max(1).optional(),
    founderFit: z.number().min(0).max(1).optional(),
  })
  .optional();

export const profileDeltaSchema = z.object({
  identity: identitySchema,
  responsibilities: z.array(z.string()).optional(),
  behaviors: behaviorsSchema,
  emotions: emotionsSchema,
  goals: goalsSchema,
  communities: z.array(z.string()).optional(),
  problemClusters: z.array(z.string()).optional(),
  founderFit: founderFitSchema,
  confidence: confidenceSchema,
});

export const problemSignalSchema = z.object({
  title: z.string(),
  description: z.string(),
  severity: score,
  frequency: score,
  marketSize: score,
});

// Background structured extraction for a completed exchange (docs/08 "Outputs").
// The prose reply is a separate streaming call (/api/chat); this call only
// distills the turn into profile updates, problem signals, and the next stage.
export const extractionSchema = z.object({
  profileDelta: profileDeltaSchema.describe(
    "Only the profile fields learned or refined in this exchange. Omit anything unchanged. Set confidence 0..1 per category for how well it is now understood.",
  ),
  problemSignals: z
    .array(problemSignalSchema)
    .describe(
      "Concrete problems implied by the user's answer, each rated 1-5 on severity, frequency, marketSize. Empty array if none surfaced.",
    ),
  suggestedStage: z
    .enum([...STAGES] as [Stage, ...Stage[]])
    .describe("Which interview stage the conversation should be in next."),
});

// /api/opportunities output — the model rates each problem; code does the math.
export const opportunityDraftSchema = z.object({
  problemId: z.string().describe("The id of the source problem being scored."),
  title: z.string().describe("A crisp opportunity title framed as a solvable direction."),
  scores: z.object({
    frequency: score,
    severity: score,
    marketSize: score,
    solutionGap: score.describe("Higher = existing solutions are worse or absent."),
    softwareFeasibility: score,
    founderFit: score,
  }),
  rationale: z.string(),
  softwareDirections: z.array(z.string()).describe("2-4 concrete software approaches."),
});

export const opportunitiesResponseSchema = z.object({
  opportunities: z.array(opportunityDraftSchema),
});

// /api/report output — narrative parts; opportunities are attached in code.
export const reportDraftSchema = z.object({
  profileSummary: z.string(),
  problemClusters: z.array(
    z.object({
      cluster: z.string(),
      problems: z.array(z.string()),
    }),
  ),
  validationSuggestions: z.array(z.string()),
});

export type ExtractionSchema = typeof extractionSchema;
