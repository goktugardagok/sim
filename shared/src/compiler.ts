import { FLOOR_Z } from "./defaults";
import type { Face, SceneDsl, SceneObject } from "./schema";

export type BoundingBox = {
  id: string;
  min: { x: number; y: number; z: number };
  max: { x: number; y: number; z: number };
};

const longAxis = (obj: SceneObject) => (obj.dims.x >= obj.dims.y ? "x" : "y");

const getFaceAxis = (face: Face, target: SceneObject): "x" | "y" => {
  if (face === "left" || face === "right") return "x";
  if (face === "front" || face === "back") return "y";
  return longAxis(target);
};

const faceDirection = (face: Face): 1 | -1 => {
  if (face === "front" || face === "right") return 1;
  if (face === "left" || face === "back") return -1;
  return 1;
};

const centerFromFaceDistance = (
  targetCenter: number,
  targetDim: number,
  objectDim: number,
  distance: number,
  dir: 1 | -1
) => targetCenter + dir * (targetDim / 2 + distance + objectDim / 2);

export const compileSceneDsl = (scene: SceneDsl): SceneDsl => {
  const objectMap = new Map(scene.objects.map((obj) => [obj.id, { ...obj, pose: { ...obj.pose } }]));

  for (const constraint of scene.constraints) {
    if (constraint.type === "on_floor") {
      const obj = objectMap.get(constraint.objectId);
      if (!obj) continue;
      obj.pose.z = FLOOR_Z + obj.dims.z / 2;
      continue;
    }

    if (constraint.type === "parallel") {
      const obj = objectMap.get(constraint.objectId);
      const target = objectMap.get(constraint.targetId);
      if (!obj || !target) continue;
      obj.pose.yaw = target.pose.yaw;
      continue;
    }

    const obj = objectMap.get(constraint.objectId);
    const target = objectMap.get(constraint.targetId);
    if (!obj || !target) continue;

    const axis = getFaceAxis(constraint.face, target);
    const dir = faceDirection(constraint.face);

    if (constraint.face === "long_side") {
      const long = longAxis(target);
      const awayAxis = long === "x" ? "y" : "x";
      const direction: 1 | -1 = 1;
      obj.pose[awayAxis] = centerFromFaceDistance(
        target.pose[awayAxis],
        target.dims[awayAxis],
        obj.dims[awayAxis],
        constraint.distance,
        direction
      );
      obj.pose[long] = target.pose[long];
    } else {
      obj.pose[axis] = centerFromFaceDistance(
        target.pose[axis],
        target.dims[axis],
        obj.dims[axis],
        constraint.distance,
        dir
      );
    }
  }

  return {
    ...scene,
    objects: Array.from(objectMap.values())
  };
};

export const toBoundingBox = (obj: SceneObject): BoundingBox => ({
  id: obj.id,
  min: {
    x: obj.pose.x - obj.dims.x / 2,
    y: obj.pose.y - obj.dims.y / 2,
    z: obj.pose.z - obj.dims.z / 2
  },
  max: {
    x: obj.pose.x + obj.dims.x / 2,
    y: obj.pose.y + obj.dims.y / 2,
    z: obj.pose.z + obj.dims.z / 2
  }
});
