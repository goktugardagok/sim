import OpenAI from "openai";
import { parseResponseSchema, type ParseResponse } from "@sim/shared";
import { config } from "./config";

const cache = new Map<string, ParseResponse>();

const responseJsonSchema = {
  name: "SceneParseResponse",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      sceneDsl: {
        type: "object",
        additionalProperties: false,
        properties: {
          version: { type: "string", enum: ["1.0"] },
          units: { type: "string", enum: ["m"] },
          objects: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                id: { type: "string" },
                type: { type: "string", enum: ["workbench", "fixture", "wall"] },
                dims: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    x: { type: "number", exclusiveMinimum: 0 },
                    y: { type: "number", exclusiveMinimum: 0 },
                    z: { type: "number", exclusiveMinimum: 0 }
                  },
                  required: ["x", "y", "z"]
                },
                pose: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    x: { type: "number" },
                    y: { type: "number" },
                    z: { type: "number" },
                    yaw: { type: "number" }
                  },
                  required: ["x", "y", "z", "yaw"]
                },
                tags: { type: "array", items: { type: "string" } }
              },
              required: ["id", "type", "dims", "pose", "tags"]
            }
          },
          constraints: {
            type: "array",
            items: {
              anyOf: [
                {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    type: { type: "string", enum: ["distance_to_face"] },
                    objectId: { type: "string" },
                    targetId: { type: "string" },
                    face: { type: "string", enum: ["front", "back", "left", "right", "long_side"] },
                    distance: { type: "number", minimum: 0 }
                  },
                  required: ["type", "objectId", "targetId", "face", "distance"]
                },
                {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    type: { type: "string", enum: ["parallel"] },
                    objectId: { type: "string" },
                    targetId: { type: "string" }
                  },
                  required: ["type", "objectId", "targetId"]
                },
                {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    type: { type: "string", enum: ["on_floor"] },
                    objectId: { type: "string" }
                  },
                  required: ["type", "objectId"]
                }
              ]
            }
          },
          analysisConfig: {
            type: "object",
            additionalProperties: false,
            properties: {
              minAisleWidth: { type: "number", exclusiveMinimum: 0 }
            },
            required: ["minAisleWidth"]
          }
        },
        required: ["version", "units", "objects", "constraints", "analysisConfig"]
      },
      assumptions: { type: "array", items: { type: "string" } },
      warnings: { type: "array", items: { type: "string" } },
      unresolvedQuestions: { type: "array", items: { type: "string" } }
    },
    required: ["sceneDsl", "assumptions", "warnings", "unresolvedQuestions"]
  }
} as const;

const client = config.openaiApiKey ? new OpenAI({ apiKey: config.openaiApiKey }) : null;

const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  return await Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`LLM timed out after ${timeoutMs}ms`)), timeoutMs))
  ]);
};

const callModel = async (prompt: string) => {
  if (!client) {
    throw new Error("OpenAI client is not configured.");
  }

  const response = await client.responses.create({
    model: config.openaiModel,
    input: [
      {
        role: "system",
        content:
          "You are a parser that returns only JSON adhering to the schema. Never invent unsupported object types or constraints. Put all defaults and inferences into assumptions."
      },
      { role: "user", content: prompt }
    ],
    text: {
      format: {
        type: "json_schema",
        name: responseJsonSchema.name,
        strict: true,
        schema: responseJsonSchema.schema
      }
    }
  });

  const text = response.output_text;
  return parseResponseSchema.parse(JSON.parse(text));
};

export const parseWithLlm = async (prompt: string): Promise<ParseResponse> => {
  if (config.llmCache && cache.has(prompt)) {
    return cache.get(prompt)!;
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const parsed = await withTimeout(callModel(prompt), config.llmTimeoutMs);
      if (config.llmCache) {
        cache.set(prompt, parsed);
      }
      return parsed;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
};
