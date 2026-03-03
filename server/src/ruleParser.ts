import { defaultDimsByType, parseResponseSchema, type ParseResponse, type SceneDsl, type SceneObject } from "@sim/shared";

const toMeters = (input: string): number | null => {
  const m = input.match(/(\d+(?:\.\d+)?)\s*(m|meter|meters|cm)/i);
  if (!m) return null;
  const value = Number(m[1]);
  const unit = m[2].toLowerCase();
  return unit === "cm" ? value / 100 : value;
};

const hasWord = (prompt: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}\\b`, "i").test(prompt));

export const buildObject = (type: SceneObject["type"], id: string): SceneObject => ({
  id,
  type,
  dims: defaultDimsByType[type],
  pose: { x: 0, y: 0, z: defaultDimsByType[type].z / 2, yaw: 0 },
  tags: []
});

export const parseWithRules = (prompt: string): ParseResponse => {
  const lower = prompt.toLowerCase();
  const assumptions: string[] = [];
  const warnings: string[] = [];
  const unresolvedQuestions: string[] = [];

  const objects: SceneDsl["objects"] = [];
  const constraints: SceneDsl["constraints"] = [];

  const needBench = hasWord(lower, ["workbench", "bench", "table"]);
  const needFixture = hasWord(lower, ["fixture"]);
  const needWall = hasWord(lower, ["wall"]);

  if (needBench) objects.push(buildObject("workbench", "bench_1"));
  if (needFixture) objects.push(buildObject("fixture", "fixture_1"));
  if (needWall) objects.push(buildObject("wall", "wall_1"));

  for (const obj of objects) constraints.push({ type: "on_floor", objectId: obj.id });

  const distMatch = lower.match(/fixture.*?(\d+(?:\.\d+)?\s*(?:m|meter|meters|cm)).*long side/i);
  if (distMatch && needBench && needFixture) {
    const distance = toMeters(distMatch[1]) ?? 1;
    constraints.push({
      type: "distance_to_face",
      objectId: "fixture_1",
      targetId: "bench_1",
      face: "long_side",
      distance
    });
    constraints.push({ type: "parallel", objectId: "fixture_1", targetId: "bench_1" });
  }

  const wallBehindMatch = lower.match(/wall behind (?:the )?(?:bench|workbench|table).*?(\d+(?:\.\d+)?\s*(?:m|meter|meters|cm))\s*clearance/i);
  if (wallBehindMatch && needBench && needWall) {
    const distance = toMeters(wallBehindMatch[1]) ?? 0.2;
    constraints.push({
      type: "distance_to_face",
      objectId: "wall_1",
      targetId: "bench_1",
      face: "back",
      distance
    });
    assumptions.push("Interpreted 'behind bench' as distance from bench back face to wall front face.");
  }

  const aisleMatch = lower.match(/aisle clearance (?:is )?(?:at least|>=?)\s*(\d+(?:\.\d+)?\s*(?:m|meter|meters|cm))/i);
  const minAisleWidth = aisleMatch ? (toMeters(aisleMatch[1]) ?? 0.8) : 0.8;
  if (!aisleMatch) {
    assumptions.push("Used default minimum aisle width of 0.8m.");
  }

  if (!objects.length) {
    warnings.push("No recognized objects were found; created a default workbench for preview.");
    objects.push(buildObject("workbench", "bench_1"));
    constraints.push({ type: "on_floor", objectId: "bench_1" });
  }

  if (lower.includes("long side") && !needBench) {
    unresolvedQuestions.push("A 'long side' reference was given but no benchmark object (workbench) was found.");
  }

  return parseResponseSchema.parse({
    sceneDsl: {
      version: "1.0",
      units: "m",
      objects,
      constraints,
      analysisConfig: { minAisleWidth }
    },
    assumptions,
    warnings,
    unresolvedQuestions
  });
};
