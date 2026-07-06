import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// NVIDIA's NIM endpoint is OpenAI-compatible, so we drive "Nemotron 3 Ultra"
// through the AI SDK's openai-compatible provider. Model id / base url / key
// are env-configured (see .env.local.example).
const DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1";
const DEFAULT_MODEL_ID = "nvidia/nemotron-3-ultra-550b-a55b";

export const MODEL_ID = process.env.NVIDIA_MODEL_ID ?? DEFAULT_MODEL_ID;

export function isModelConfigured(): boolean {
  return Boolean(process.env.NVIDIA_API_KEY);
}

// Nemotron is a reasoning model. Keeping thinking enabled (with a bounded
// reasoning budget) is the endpoint's fast, well-optimized path for the
// streamed prose reply. Structured extraction (guided JSON) is mechanical, so
// it runs with thinking off to minimise output tokens. Both NVIDIA-specific
// params are injected via the request-body hook.
const REASONING_BUDGET = Number(process.env.NVIDIA_REASONING_BUDGET ?? 1024);

function makeProvider(transform: (body: Record<string, unknown>) => Record<string, unknown>) {
  return createOpenAICompatible({
    name: "nvidia",
    baseURL: process.env.NVIDIA_BASE_URL ?? DEFAULT_BASE_URL,
    apiKey: process.env.NVIDIA_API_KEY ?? "",
    // Send our Zod schema natively (NVIDIA NIM guided-JSON) so the model
    // conforms to exact field names — without this it invents its own keys.
    supportsStructuredOutputs: true,
    transformRequestBody: transform,
  });
}

// Streamed conversational reply — thinking on, bounded budget.
export const chatModel = makeProvider((body) => ({
  ...body,
  chat_template_kwargs: { enable_thinking: true },
  reasoning_budget: REASONING_BUDGET,
}))(MODEL_ID);

// Structured extraction / scoring / report — guided JSON, thinking off.
export const extractModel = makeProvider((body) => ({
  ...body,
  chat_template_kwargs: { enable_thinking: false },
}))(MODEL_ID);
