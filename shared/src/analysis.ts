import { toBoundingBox } from "./compiler";
import type { Face, SceneDsl, SceneObject } from "./schema";

export type PairDistance = { a: string; b: string; distance: number };
export type DistanceToFaceResult = {
  objectId: string;
  targetId: string;
  face: Face;
  distance: number;
};

export type CollisionResult = { a: string; b: string; overlaps: boolean };

export type AnalysisReport = {
  pairDistances: PairDistance[];
  distanceToFace: DistanceToFaceResult[];
  collisions: CollisionResult[];
  aisleChecks: Array<{ objectId: string; clearance: number; minRequired: number; ok: boolean }>;
};

const axisGap = (aMin: number, aMax: number, bMin: number, bMax: number) => {
  if (aMax < bMin) return bMin - aMax;
  if (bMax < aMin) return aMin - bMax;
  return 0;
};

const aabbDistance = (a: SceneObject, b: SceneObject) => {
  const ba = toBoundingBox(a);
  const bb = toBoundingBox(b);
  const dx = axisGap(ba.min.x, ba.max.x, bb.min.x, bb.max.x);
  const dy = axisGap(ba.min.y, ba.max.y, bb.min.y, bb.max.y);
  const dz = axisGap(ba.min.z, ba.max.z, bb.min.z, bb.max.z);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
};

const distanceToFace = (obj: SceneObject, target: SceneObject, face: Face) => {
  const bObj = toBoundingBox(obj);
  const bTarget = toBoundingBox(target);

  if (face === "long_side") {
    const isXLong = target.dims.x >= target.dims.y;
    if (isXLong) {
      return Math.max(0, bObj.min.y - bTarget.max.y, bTarget.min.y - bObj.max.y);
    }
    return Math.max(0, bObj.min.x - bTarget.max.x, bTarget.min.x - bObj.max.x);
  }

  if (face === "front") return Math.max(0, bObj.min.y - bTarget.max.y);
  if (face === "back") return Math.max(0, bTarget.min.y - bObj.max.y);
  if (face === "right") return Math.max(0, bObj.min.x - bTarget.max.x);
  return Math.max(0, bTarget.min.x - bObj.max.x);
};

const overlaps = (a: SceneObject, b: SceneObject) => {
  const ba = toBoundingBox(a);
  const bb = toBoundingBox(b);
  return !(
    ba.max.x < bb.min.x ||
    ba.min.x > bb.max.x ||
    ba.max.y < bb.min.y ||
    ba.min.y > bb.max.y ||
    ba.max.z < bb.min.z ||
    ba.min.z > bb.max.z
  );
};

export const analyzeScene = (scene: SceneDsl): AnalysisReport => {
  const pairDistances: PairDistance[] = [];
  const collisions: CollisionResult[] = [];
  const distanceToFaceResults: DistanceToFaceResult[] = [];
  const aisleChecks: AnalysisReport["aisleChecks"] = [];

  for (let i = 0; i < scene.objects.length; i++) {
    for (let j = i + 1; j < scene.objects.length; j++) {
      const a = scene.objects[i];
      const b = scene.objects[j];
      pairDistances.push({ a: a.id, b: b.id, distance: aabbDistance(a, b) });
      collisions.push({ a: a.id, b: b.id, overlaps: overlaps(a, b) });
    }
  }

  for (const c of scene.constraints) {
    if (c.type === "distance_to_face") {
      const object = scene.objects.find((o) => o.id === c.objectId);
      const target = scene.objects.find((o) => o.id === c.targetId);
      if (object && target) {
        distanceToFaceResults.push({
          objectId: c.objectId,
          targetId: c.targetId,
          face: c.face,
          distance: distanceToFace(object, target, c.face)
        });
      }
    }
  }

  const minAisle = scene.analysisConfig.minAisleWidth;
  for (const obj of scene.objects) {
    if (obj.type === "wall") continue;
    const walls = scene.objects.filter((x) => x.type === "wall");
    for (const wall of walls) {
      const clearance = aabbDistance(obj, wall);
      aisleChecks.push({ objectId: obj.id, clearance, minRequired: minAisle, ok: clearance >= minAisle });
    }
  }

  return {
    pairDistances,
    distanceToFace: distanceToFaceResults,
    collisions,
    aisleChecks
  };
};
