import dotenv from "dotenv";

dotenv.config();

const hasKey = Boolean(process.env.OPENAI_API_KEY);

export const config = {
  port: Number(process.env.PORT ?? 4000),
  openaiApiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL ?? "gpt-5.2",
  llmTimeoutMs: Number(process.env.LLM_TIMEOUT_MS ?? 15000),
  llmCache: (process.env.LLM_CACHE ?? "true").toLowerCase() !== "false",
  useLlmParser: (process.env.USE_LLM_PARSER ?? String(hasKey)).toLowerCase() === "true"
};
