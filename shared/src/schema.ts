import { z } from "zod";

export const objectTypeSchema = z.enum(["workbench", "fixture", "wall"]);
export const faceSchema = z.enum(["front", "back", "left", "right", "long_side"]);

export const dimsSchema = z.object({
  x: z.number().positive(),
  y: z.number().positive(),
  z: z.number().positive()
});

export const poseSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
  yaw: z.number().default(0)
});

export const sceneObjectSchema = z.object({
  id: z.string().min(1),
  type: objectTypeSchema,
  dims: dimsSchema,
  pose: poseSchema,
  tags: z.array(z.string()).optional()
});

export const distanceToFaceConstraintSchema = z.object({
  type: z.literal("distance_to_face"),
  objectId: z.string().min(1),
  targetId: z.string().min(1),
  face: faceSchema,
  distance: z.number().nonnegative()
});

export const parallelConstraintSchema = z.object({
  type: z.literal("parallel"),
  objectId: z.string().min(1),
  targetId: z.string().min(1)
});

export const onFloorConstraintSchema = z.object({
  type: z.literal("on_floor"),
  objectId: z.string().min(1)
});

export const constraintSchema = z.discriminatedUnion("type", [
  distanceToFaceConstraintSchema,
  parallelConstraintSchema,
  onFloorConstraintSchema
]);

export const sceneDslSchema = z.object({
  version: z.literal("1.0"),
  units: z.literal("m"),
  objects: z.array(sceneObjectSchema),
  constraints: z.array(constraintSchema).default([]),
  analysisConfig: z
    .object({
      minAisleWidth: z.number().positive().default(0.8)
    })
    .default({ minAisleWidth: 0.8 })
});

export const parseResponseSchema = z.object({
  sceneDsl: sceneDslSchema,
  assumptions: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  unresolvedQuestions: z.array(z.string()).default([])
});

export type ObjectType = z.infer<typeof objectTypeSchema>;
export type Face = z.infer<typeof faceSchema>;
export type SceneObject = z.infer<typeof sceneObjectSchema>;
export type Constraint = z.infer<typeof constraintSchema>;
export type SceneDsl = z.infer<typeof sceneDslSchema>;
export type ParseResponse = z.infer<typeof parseResponseSchema>;
