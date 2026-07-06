import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// NVIDIA's NIM endpoint is OpenAI-compatible. Default model is Mistral Small 4
// (119B) — far faster than the 550B Nemotron it replaces, which keeps turns
// responsive and stops the free-tier concurrency limit from piling up.
// Model id / base url / key are env-configured (see .env.local.example).
const DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1";
const DEFAULT_MODEL_ID = "mistralai/mistral-small-4-119b-2603";

export const MODEL_ID = process.env.NVIDIA_MODEL_ID ?? DEFAULT_MODEL_ID;

export function isModelConfigured(): boolean {
  return Boolean(process.env.NVIDIA_API_KEY);
}

// Mistral Small 4 accepts reasoning_effort of only "none" or "high" on NVIDIA
// NIM. Default to "none" so replies stay fast (the model follows instructions
// well without chain-of-thought). Set NVIDIA_REASONING_EFFORT=high for deeper
// reasoning at the cost of latency.
const REASONING_EFFORT = process.env.NVIDIA_REASONING_EFFORT ?? "none";

const nvidia = createOpenAICompatible({
  name: "nvidia",
  baseURL: process.env.NVIDIA_BASE_URL ?? DEFAULT_BASE_URL,
  apiKey: process.env.NVIDIA_API_KEY ?? "",
  // NVIDIA's Mistral endpoint ignores native json_schema guided output (returns
  // fenced prose JSON with invented field names), so we leave this false — the
  // AI SDK then injects the exact schema into the prompt and requests
  // json_object mode, which Mistral honors.
  supportsStructuredOutputs: false,
  transformRequestBody: (body) => ({ ...body, reasoning_effort: REASONING_EFFORT }),
});

// Streamed conversational reply (speed-critical path).
export const chatModel = nvidia(MODEL_ID);

// Structured extraction / scoring / report (guided JSON).
export const extractModel = nvidia(MODEL_ID);
