import { CylinderGeometry, Mesh, Vector3, type Material } from "three";
import type { PiercingMark } from "@/lib/types";
import { buildBody, type BodyModel } from "./body";
import { buildFace } from "./face";
import type { Stage } from "./stage";

/**
 * The figure of the piercing map, on the site and in the admin panel where
 * its marks are placed: the body of the other figures, with a face and ears.
 */

export const GOLD = "#f7d54a";

/**
 * Stands the body and its face in the stage's pivot, and answers the meshes
 * they are made of: what a tap lands on, and what hides a mark behind it.
 * `model` is the sculpted body once it has come; without it, a mannequin.
 */
export function standFigure(stage: Stage, skin: Material, model?: BodyModel): Mesh[] {
  // the face is fitted to the head while the figure stands unturned
  const yaw = stage.pivot.rotation.y;
  stage.pivot.rotation.y = 0;
  const { body, parts } = buildBody(() => skin, model);
  stage.pivot.add(body);
  stage.scene.updateMatrixWorld(true);
  const features = buildFace(parts, skin);
  stage.pivot.add(features);
  stage.pivot.rotation.y = yaw;
  stage.scene.updateMatrixWorld(true);
  const solid = [...parts];
  features.traverse((part) => {
    if (part instanceof Mesh) solid.push(part);
  });
  return solid;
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
