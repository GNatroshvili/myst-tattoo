import { CylinderGeometry, Mesh, Vector3, type Material } from "three";
import type { PiercingMark } from "@/lib/types";
import { buildBody, buildFeatures, type BodyModel, type BodyZone } from "./body";
import { featureMaterials } from "./skin";
import type { Stage } from "./stage";

export const GOLD = "#f7d54a";

/**
 * Stands a figure in the stage's pivot: its skin, drawn with the material
 * `skin` gives for each zone, and the rest of it (eyes, lashes, brows, hair).
 *
 * `parts` are the skin's meshes, zone by zone; `solid` is everything a tap
 * lands on and that hides what is behind it: the skin and the eyes.
 */
export function standFigure(stage: Stage, skin: (zone: BodyZone) => Material, model: BodyModel) {
  const { body, parts } = buildBody(skin, model);
  const { features, solid } = buildFeatures(model, featureMaterials(stage.draw));
  stage.pivot.add(body, features);
  return { parts, solid: [...parts, ...solid] };
}

/** Where a mark's ball is drawn: just off the skin, towards the side it is seen from. */
export function markPoint(mark: PiercingMark, size: number) {
  const seen = new Vector3(mark.nx, mark.ny, mark.nz);
  if (seen.lengthSq() < 1e-6) seen.set(0, 0, 1);
  return new Vector3(mark.x, mark.y, mark.z).addScaledVector(seen.normalize(), size * 0.5);
}

/** The jewelry between a piercing's two ends. */
export function buildBar(from: Vector3, to: Vector3, radius: number, material: Material) {
  const bar = new Mesh(new CylinderGeometry(radius, radius, from.distanceTo(to), 10), material);
  bar.position.copy(from).add(to).multiplyScalar(0.5);
  bar.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return bar;
}
