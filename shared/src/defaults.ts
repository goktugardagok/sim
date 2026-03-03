import type { ObjectType } from "./schema";

export const defaultDimsByType: Record<ObjectType, { x: number; y: number; z: number }> = {
  workbench: { x: 2.0, y: 0.9, z: 0.85 },
  fixture: { x: 0.6, y: 0.6, z: 1.2 },
  wall: { x: 3.0, y: 0.1, z: 2.5 }
};

export const FLOOR_Z = 0;
