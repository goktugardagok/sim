import express from "express";
import cors from "cors";
import { analyzeScene, compileSceneDsl, parseResponseSchema } from "@sim/shared";
import { config } from "./config";
import { parseWithLlm } from "./llmParser";
import { parseWithRules } from "./ruleParser";

const app = express();
app.use(cors({ origin: ["http://localhost:5173"], credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, parser: config.useLlmParser ? "hybrid" : "rules-only" });
});

app.post("/api/parse", async (req, res) => {
  const prompt = String(req.body?.prompt ?? "").trim();
  if (!prompt) {
    return res.status(400).json({ error: "prompt is required" });
  }

  let parsed;
  let parserMode: "llm" | "rules" = "rules";

  if (config.useLlmParser) {
    try {
      parsed = await parseWithLlm(prompt);
      parserMode = "llm";
    } catch {
      parsed = parseWithRules(prompt);
      parsed.warnings.push("LLM parser unavailable/invalid; used deterministic rule-based fallback.");
    }
  } else {
    parsed = parseWithRules(prompt);
  }

  const valid = parseResponseSchema.parse(parsed);
  const compiledScene = compileSceneDsl(valid.sceneDsl);
  const analysis = analyzeScene(compiledScene);

  return res.json({
    parserMode,
    sceneDsl: compiledScene,
    assumptions: valid.assumptions,
    warnings: valid.warnings,
    unresolvedQuestions: valid.unresolvedQuestions,
    analysis
  });
});

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running at http://localhost:${config.port}`);
});
