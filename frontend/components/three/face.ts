import { Group, Mesh, MeshStandardMaterial, Raycaster, SphereGeometry, TorusGeometry, Vector3, type Material } from "three";

type Point = [x: number, y: number, z: number];

/**
 * The head's own measure, on the figure of components/three/body.ts: the
 * middle of the head, and how many metres one unit is. In it the crown is at
 * about 1, the chin at -1, an ear at 0.75 and the tip of the nose at 0.9; the
 * face looks along +z and the left ear is on +x.
 */
const MIDDLE = new Vector3(0, 1.69, -0.016);
export const HEAD_UNIT = 0.1;

/** A place given in the head's measure, on the figure. */
export const onHead = (x: number, y: number, z: number) =>
  new Vector3(x, y, z).multiplyScalar(HEAD_UNIT).add(MIDDLE);

/**
 * A face for the figure, whose own head is bare: a nose, lips, closed eyes,
 * brows and ears, built from simple shapes and set against the head's skin.
 * The skin is found by aiming a line at it (`face`, `flank`), so the features
 * sit on whatever head `parts` has.
 *
 * `parts` are the body's meshes, which must stand unturned while this runs.
 * The group it returns goes beside the body, in what the body is in.
 */
export function buildFace(parts: Mesh[], skin: Material) {
  const features = new Group();
  features.position.copy(MIDDLE);
  features.scale.setScalar(HEAD_UNIT);
  const shade = new MeshStandardMaterial({ color: "#5d4c4a", roughness: 0.8 });
  const lip = new MeshStandardMaterial({ color: "#b56f7f", roughness: 0.55 });

  const ball = (material: Material, [x, y, z]: Point, radius: number, scale: Point = [1, 1, 1]) => {
    const mesh = new Mesh(new SphereGeometry(radius, 32, 22), material);
    mesh.position.set(x, y, z);
    mesh.scale.set(...scale);
    features.add(mesh);
    return mesh;
  };

  const ray = new Raycaster();
  /** how far forward the bare face is at a place */
  const face = (x: number, y: number) => {
    ray.set(onHead(x, y, 0).setZ(1), new Vector3(0, 0, -1));
    const hit = ray.intersectObjects(parts, false)[0];
    return hit ? (hit.point.z - MIDDLE.z) / HEAD_UNIT : 0.9;
  };
  /** how far out the bare side of the head is at a place */
  const flank = (y: number, z: number) => {
    ray.set(onHead(0, y, z).setX(1), new Vector3(-1, 0, 0));
    const hit = ray.intersectObjects(parts, false)[0];
    return hit ? (hit.point.x - MIDDLE.x) / HEAD_UNIT : 0.75;
  };

  // nose: the bridge, the tip and the two wings
  ball(skin, [0, -0.2, face(0, -0.2) - 0.03], 0.16, [0.7, 1.45, 0.95]);
  ball(skin, [0, -0.37, face(0, -0.37) + 0.06], 0.11);
  for (const side of [1, -1]) ball(skin, [0.085 * side, -0.41, face(0.085, -0.41) + 0.02], 0.07);

  // lips, closed eyes and brows
  ball(lip, [0, -0.63, face(0, -0.63) - 0.01], 0.07, [3.2, 0.8, 0.6]);
  for (const side of [1, -1]) {
    ball(shade, [0.31 * side, 0.11, face(0.31, 0.11) - 0.005], 0.045, [4.2, 0.5, 0.6]).rotation.z = -0.12 * side;
    ball(shade, [0.3 * side, -0.06, face(0.3, -0.06) - 0.01], 0.05, [2.9, 0.34, 0.5]);
  }

  // ears: the left one is built, the right one is its mirror image
  const out = flank(-0.14, -0.05);
  for (const side of [1, -1]) {
    const ear = new Group();
    ear.scale.x = side;
    features.add(ear);
    const lump = (at: Point, radius: number, scale: Point) => {
      const mesh = ball(skin, at, radius, scale);
      ear.add(mesh);
    };
    // the rim and the fold inside it lie in the ear's own plane, a little open to the front;
    // in it an angle of 0 points to the back of the head and a quarter turn points up
    const plane = new Group();
    plane.position.set(out, -0.14, -0.05);
    plane.rotation.y = Math.PI / 2 - 0.3;
    plane.scale.set(1, 1.4, 1);
    ear.add(plane);
    const arc = (radius: number, tube: number, from: number, length: number, [x, y, z]: Point) => {
      const bend = new Mesh(new TorusGeometry(radius, tube, 14, 44, length), skin);
      bend.position.set(x, y, z);
      bend.rotation.z = from;
      plane.add(bend);
      // its two open ends are closed with a ball each
      for (const angle of [from, from + length]) {
        const end = new Mesh(new SphereGeometry(tube, 14, 10), skin);
        end.position.set(x + radius * Math.cos(angle), y + radius * Math.sin(angle), z);
        plane.add(end);
      }
    };
    // the rim: from the lobe round the back and over the top, to where the ear meets the head in front
    arc(0.17, 0.045, -1.75, 4.25, [0, 0, 0]);
    // the fold inside the rim: up the back of the bowl and forward under the top of the rim
    arc(0.1, 0.026, -0.95, 2.75, [0.015, -0.01, 0.03]);
    // the bowl, the two flaps over the canal (in front, and above the lobe) and the lobe
    lump([out - 0.01, -0.14, -0.05], 0.16, [0.3, 1.35, 1]);
    lump([out + 0.015, -0.17, 0.125], 0.055, [0.7, 1.1, 0.8]);
    lump([out + 0.03, -0.3, -0.08], 0.042, [0.7, 0.9, 1.1]);
    lump([out, -0.4, -0.02], 0.09, [0.6, 1, 1.05]);
  }

  return features;
}
