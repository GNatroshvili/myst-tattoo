import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Sphere,
  SRGBColorSpace,
  Vector3,
  type Material,
} from "three";
import type { FigureSex } from "@/lib/figure-sex";
import { painZones, type PainZoneId } from "@/lib/pain-map";
import type { PiercingMark } from "@/lib/types";

/** A part of the body that can be picked on the figure: the pain map's zones. */
export type BodyZone = PainZoneId;

type Point = [x: number, y: number, z: number];

/** The man's height in metres. Marks and measures are given on his figure; the woman is 1.66. */
export const BODY_HEIGHT = 1.8;

/**
 * Where the camera stands for the whole of a figure `height` tall (feet on
 * the floor, its arms a little out from its sides), and the narrowest box it
 * fits in from there.
 */
export const bodyEye = (height = BODY_HEIGHT) => ({
  height: (0.92 * height) / BODY_HEIGHT,
  distance: (4.35 * height) / BODY_HEIGHT,
  fov: 28,
  aspect: 0.58,
});

/** How far the figure is turned to show a side of the body: the front, a three-quarter view, the back. */
export const BODY_YAW = { front: 0, side: -1.05, back: Math.PI } as const;

/** A mesh of a figure as its file keeps it; the numbers stay in the file's own memory where they can. */
type Shape = {
  positions: Float32Array;
  normals: Float32Array | Int8Array;
  colors?: Uint8Array;
  uvs?: Uint16Array;
  corners: Uint16Array | Uint32Array;
  sphere: Sphere;
};

/** A figure, as `loadBody` reads it: its skin, cut into the pain map's zones, and the rest of it. */
export type BodyModel = {
  sex: FigureSex;
  /** how tall it stands, in metres */
  height: number;
  /** places on it (metres): the eyes, the joints of its left side, the tip of the nose, the mouth, the chin */
  marks: Record<string, Point>;
  /** the skin: one set of vertices, and the triangles of each zone on it */
  positions: Float32Array;
  normals: Float32Array;
  colors: Uint8Array;
  zones: { zone: BodyZone; corners: Uint16Array | Uint32Array; sphere: Sphere }[];
  /** the eyes, the clear shell over each, the lashes, the brows and the hair, by name */
  features: ({ name: string } & Shape)[];
  /**
   * How many of the skin's first vertices the two figures share, one for one
   * (their skins are one mesh, shaped twice). A place on one figure is found
   * on the other through them (`carryMark`).
   */
  own: number;
};

/** The figures' files: `npm run figure` makes them (scripts/make-figure.mjs, which also says how they are laid out). */
const BODY_FILE = (sex: FigureSex) => `/models/figure-${sex}.bin`;

type Box = { min: Point; max: Point };
type FileMesh = Box &
  (
    | { name: string; kind: "strands"; strands: number; rings: number }
    | {
        name: string;
        kind?: undefined;
        vertices: number;
        corners: number;
        index: 16 | 32;
        has: string[];
        zones?: { id: string; corners: number }[];
        /** how many of the last vertices were made by the zones' borders */
        cuts?: number;
        /** how many of the first vertices are the base mesh's own, the same in both figures */
        own?: number;
      }
  );

const padded = (bytes: number) => bytes + ((4 - (bytes % 4)) % 4);

/** Places kept as 16-bit numbers across a box, in metres. */
function placesOf(file: ArrayBuffer, offset: number, count: number, { min, max }: Box) {
  const kept = new Uint16Array(file, offset, count * 3);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) {
    const axis = i % 3;
    positions[i] = min[axis] + (kept[i] / 65535) * (max[axis] - min[axis]);
  }
  return positions;
}

/** The ball some vertices fit in, so a ray or a design that misses it is not tried on their triangles. */
function sphereOf(positions: Float32Array, corners?: ArrayLike<number>) {
  const count = corners ? corners.length : positions.length / 3;
  const at = (i: number) => (corners ? corners[i] : i) * 3;
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  const point = new Vector3();
  for (let i = 0; i < count; i++) {
    point.fromArray(positions, at(i));
    min.min(point);
    max.max(point);
  }
  const center = min.add(max).multiplyScalar(0.5);
  let far = 0;
  for (let i = 0; i < count; i++) far = Math.max(far, center.distanceToSquared(point.fromArray(positions, at(i))));
  return new Sphere(center, Math.sqrt(far));
}

/**
 * A normal for every vertex of a smooth skin, from the triangles around it.
 * Each triangle counts by the angle it has at the vertex, so a triangle cut
 * in pieces counts as it did whole.
 *
 * `cuts` are the skin's last vertices, made where a zone's border crosses an
 * edge: which two vertices each lies between and how far along. Their normals
 * are the ones the skin had there before it was cut, so a border leaves no
 * line in the light.
 */
function normalsOf(positions: Float32Array, corners: ArrayLike<number>, cuts?: { between: Uint32Array; along: Float32Array }) {
  const normals = new Float32Array(positions.length);
  const [a, b, c, face] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const [ab, bc, ca] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < corners.length; i += 3) {
    const [ia, ib, ic] = [corners[i] * 3, corners[i + 1] * 3, corners[i + 2] * 3];
    ab.subVectors(b.fromArray(positions, ib), a.fromArray(positions, ia));
    bc.subVectors(c.fromArray(positions, ic), b);
    ca.subVectors(a, c);
    if (face.crossVectors(ab, bc).lengthSq() === 0) continue;
    face.normalize();
    // the angle at each corner: between the two sides that leave it
    const angles = [Math.PI - ab.angleTo(ca), Math.PI - bc.angleTo(ab), Math.PI - ca.angleTo(bc)];
    [ia, ib, ic].forEach((at, corner) => {
      normals[at] += face.x * angles[corner];
      normals[at + 1] += face.y * angles[corner];
      normals[at + 2] += face.z * angles[corner];
    });
  }
  const even = (at: number) => {
    const length = Math.hypot(normals[at], normals[at + 1], normals[at + 2]) || 1;
    normals[at] /= length;
    normals[at + 1] /= length;
    normals[at + 2] /= length;
  };
  for (let at = 0; at < normals.length; at += 3) even(at);
  if (cuts) {
    const first = positions.length / 3 - cuts.along.length;
    for (let i = 0; i < cuts.along.length; i++) {
      const [from, to, at] = [cuts.between[i * 2] * 3, cuts.between[i * 2 + 1] * 3, (first + i) * 3];
      for (let axis = 0; axis < 3; axis++) normals[at + axis] = normals[from + axis] + (normals[to + axis] - normals[from + axis]) * cuts.along[i];
      even(at);
    }
  }
  return normals;
}

/**
 * Strands (lashes, brows, hair) as a mesh: the file keeps each strand's
 * middle line, and here a thin tube of three sides is put round it, drawn to
 * a point at its end.
 */
function tubes({ strands, rings }: { strands: number; rings: number }, path: Float32Array, radii: Uint16Array, shades: Uint8Array): Shape {
  const each = (rings - 1) * 3 + 1;
  const positions = new Float32Array(strands * each * 3);
  const normals = new Int8Array(strands * each * 3);
  const colors = new Uint8Array(strands * each * 3);
  const corners = new Uint32Array(strands * ((rings - 2) * 6 + 3) * 3);
  const [here, ahead, behind] = [new Vector3(), new Vector3(), new Vector3()];
  const [along, side, other, out] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let corner = 0;
  for (let s = 0; s < strands; s++) {
    const first = s * each;
    const radius = radii[s] / 1e6;
    for (let i = 0; i < rings; i++) {
      here.fromArray(path, (s * rings + i) * 3);
      ahead.fromArray(path, (s * rings + Math.min(rings - 1, i + 1)) * 3);
      behind.fromArray(path, (s * rings + Math.max(0, i - 1)) * 3);
      along.subVectors(ahead, behind).normalize();
      if (i === 0) side.set(Math.abs(along.y) < 0.9 ? 0 : 1, Math.abs(along.y) < 0.9 ? 1 : 0, 0).cross(along).normalize();
      else side.addScaledVector(along, -side.dot(along)).normalize();
      other.crossVectors(along, side);
      // darker at the root, where hairs shade each other
      const shade = shades[s] * (0.62 + 0.38 * Math.min(1, (i / (rings - 1)) * 2.5));
      if (i === rings - 1) {
        const v = (first + (rings - 1) * 3) * 3;
        here.toArray(positions, v);
        normals.set([along.x * 127, along.y * 127, along.z * 127], v);
        colors.fill(shade, v, v + 3);
        break;
      }
      const width = radius * (1 - 0.72 * (i / (rings - 1)) ** 1.4);
      for (let k = 0; k < 3; k++) {
        const turn = (k / 3) * Math.PI * 2;
        out.copy(side).multiplyScalar(Math.cos(turn)).addScaledVector(other, Math.sin(turn));
        const v = (first + i * 3 + k) * 3;
        positions[v] = here.x + out.x * width;
        positions[v + 1] = here.y + out.y * width;
        positions[v + 2] = here.z + out.z * width;
        normals.set([out.x * 127, out.y * 127, out.z * 127], v);
        colors.fill(shade, v, v + 3);
      }
    }
    for (let i = 0; i < rings - 2; i++)
      for (let k = 0; k < 3; k++) {
        const [a, b] = [first + i * 3 + k, first + i * 3 + ((k + 1) % 3)];
        corners.set([a, b, a + 3, b, b + 3, a + 3], corner);
        corner += 6;
      }
    const tip = first + (rings - 1) * 3;
    const last = first + (rings - 2) * 3;
    for (let k = 0; k < 3; k++) {
      corners.set([last + k, last + ((k + 1) % 3), tip], corner);
      corner += 3;
    }
  }
  return { positions, normals, colors, corners, sphere: sphereOf(positions) };
}

function readBody(file: ArrayBuffer): BodyModel {
  const headerLength = new DataView(file).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, headerLength))) as {
    sex: FigureSex;
    height: number;
    marks: Record<string, Point>;
    meshes: FileMesh[];
  };
  let offset = 4 + headerLength;
  /** The next block of the file: `count` numbers of `bytes` each. */
  const take = (count: number, bytes: number) => {
    const at = offset;
    offset += padded(count * bytes);
    return at;
  };

  let skin: Pick<BodyModel, "positions" | "normals" | "colors" | "zones" | "own"> | null = null;
  const features: BodyModel["features"] = [];
  for (const mesh of header.meshes) {
    if (mesh.kind === "strands") {
      const points = mesh.strands * mesh.rings;
      const path = placesOf(file, take(points * 3, 2), points, mesh);
      const radii = new Uint16Array(file, take(mesh.strands, 2), mesh.strands);
      const shades = new Uint8Array(file, take(mesh.strands, 1), mesh.strands);
      features.push({ name: mesh.name, ...tubes(mesh, path, radii, shades) });
      continue;
    }
    const count = mesh.vertices;
    const positions = placesOf(file, take(count * 3, 2), count, mesh);
    const facing = mesh.has.includes("normal") ? new Int8Array(file, take(count * 3, 1), count * 3) : null;
    const colors = mesh.has.includes("color") ? new Uint8Array(file, take(count * 3, 1), count * 3) : undefined;
    const uvs = mesh.has.includes("uv") ? new Uint16Array(file, take(count * 2, 2), count * 2) : undefined;
    const corners =
      mesh.index === 32
        ? new Uint32Array(file, take(mesh.corners, 4), mesh.corners)
        : new Uint16Array(file, take(mesh.corners, 2), mesh.corners);
    const cuts = mesh.cuts
      ? { between: new Uint32Array(file, take(mesh.cuts * 2, 4), mesh.cuts * 2), along: new Float32Array(file, take(mesh.cuts, 4), mesh.cuts) }
      : undefined;
    if (!mesh.zones) {
      features.push({ name: mesh.name, positions, normals: facing ?? normalsOf(positions, corners), colors, uvs, corners, sphere: sphereOf(positions) });
      continue;
    }
    // the skin: its zones' triangles follow each other in the file
    const zones: BodyModel["zones"] = [];
    let start = 0;
    for (const { id, corners: length } of mesh.zones) {
      const own = corners.subarray(start, start + length);
      start += length;
      if (!length || !painZones.some((zone) => zone.id === id)) continue;
      zones.push({ zone: id as BodyZone, corners: own, sphere: sphereOf(positions, own) });
    }
    skin = { positions, normals: normalsOf(positions, corners, cuts), colors: colors ?? new Uint8Array(count * 3).fill(255), zones, own: mesh.own ?? 0 };
  }
  if (!skin) throw new Error("the figure's file has no skin");
  return { sex: header.sex, height: header.height, marks: header.marks, ...skin, features };
}

const loading = new Map<FigureSex, Promise<BodyModel>>();

/**
 * Fetches a figure, once for all the stages of a visit that show it. It fails
 * where the file cannot be had; a figure shown later tries again.
 */
export function loadBody(sex: FigureSex) {
  let load = loading.get(sex);
  if (!load) {
    load = fetch(BODY_FILE(sex))
      .then((response) => {
        if (!response.ok) throw new Error(`${BODY_FILE(sex)}: ${response.status}`);
        return response.arrayBuffer();
      })
      .then(readBody);
    loading.set(sex, load);
    load.catch(() => loading.delete(sex));
  }
  return load;
}

/**
 * The figure's skin. It is one skin, cut into the pain map's zones: every
 * mesh carries the zone it is (`userData.zone`) and is drawn with the material
 * `material` gives for that zone (components/three/skin.ts makes one). One
 * material per zone lights a zone by changing one material, and one material
 * for all gives a plain body.
 *
 * `parts` are the meshes, for pointing at and for laying a design on.
 */
export function buildBody(material: (zone: BodyZone) => Material, model: BodyModel) {
  const body = new Group();
  const parts: Mesh[] = [];
  // the zones share the skin's vertices: each is the triangles of its own
  const position = new BufferAttribute(model.positions, 3);
  const normal = new BufferAttribute(model.normals, 3);
  const color = new BufferAttribute(model.colors, 3, true);
  for (const { zone, corners, sphere } of model.zones) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("color", color);
    geometry.setIndex(new BufferAttribute(corners, 1));
    geometry.boundingSphere = sphere.clone();
    const mesh = new Mesh(geometry, material(zone));
    mesh.userData.zone = zone;
    mesh.castShadow = mesh.receiveShadow = true;
    body.add(mesh);
    parts.push(mesh);
  }
  return { body, parts };
}

/**
 * The rest of the figure: its eyes, lashes, brows and hair, each drawn with
 * the material of its name (components/three/skin.ts, `featureMaterials`).
 * It goes beside the skin, in what the skin is in.
 *
 * `solid` are the ones a tap lands on like on the skin: the eyes. The hair is
 * passed through, to the scalp under it.
 */
export function buildFeatures(model: BodyModel, materials: Record<string, Material>) {
  const features = new Group();
  const solid: Mesh[] = [];
  for (const { name, positions, normals, colors, uvs, corners, sphere } of model.features) {
    const material = materials[name];
    if (!material) continue;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3, normals instanceof Int8Array));
    if (colors) geometry.setAttribute("color", new BufferAttribute(colors, 3, true));
    if (uvs) geometry.setAttribute("uv", new BufferAttribute(uvs, 2, true));
    geometry.setIndex(new BufferAttribute(corners, 1));
    geometry.boundingSphere = sphere.clone();
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = name !== "corneas";
    mesh.castShadow = name === "knot";
    // the clear shells are drawn after what is seen through them
    if (name === "corneas") mesh.renderOrder = 2;
    if (name === "eyes") {
      mesh.userData.zone = "head" satisfies BodyZone;
      solid.push(mesh);
    }
    features.add(mesh);
  }
  return { features, solid };
}

/**
 * A mark set on one figure (lib/types.ts, `PiercingMark`), on the other: it
 * keeps its place by the nearest of the vertices the two skins share, and is
 * still seen from the same side. The admin panel uses it, so a piercing
 * marked on the man is marked on the woman too, and the other way round.
 */
export function carryMark(mark: PiercingMark, from: BodyModel, to: BodyModel): PiercingMark {
  const { positions } = from;
  let nearest = 0;
  let least = Infinity;
  for (let v = 0; v < Math.min(from.own, to.own) * 3; v += 3) {
    const far = (positions[v] - mark.x) ** 2 + (positions[v + 1] - mark.y) ** 2 + (positions[v + 2] - mark.z) ** 2;
    if (far < least) {
      least = far;
      nearest = v;
    }
  }
  const scale = to.height / from.height;
  const round = (value: number) => Math.round(value * 1e5) / 1e5;
  return {
    ...mark,
    x: round(to.positions[nearest] + (mark.x - positions[nearest]) * scale),
    y: round(to.positions[nearest + 1] + (mark.y - positions[nearest + 1]) * scale),
    z: round(to.positions[nearest + 2] + (mark.z - positions[nearest + 2]) * scale),
  };
}

/** What the figure stands on: a soft rose glow on the floor, and the dark under its feet. */
export function buildGlow(radius = 0.72) {
  const disc = (size: number, stops: [at: number, colour: string][]) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const paint = canvas.getContext("2d");
    if (paint) {
      const glow = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [at, colour] of stops) glow.addColorStop(at, colour);
      paint.fillStyle = glow;
      paint.fillRect(0, 0, 128, 128);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const mesh = new Mesh(
      new CircleGeometry(size, 48),
      new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  const floor = new Group();
  floor.add(
    disc(radius, [
      [0, "rgba(192, 98, 143, 0.42)"],
      [0.55, "rgba(156, 92, 122, 0.14)"],
      [1, "rgba(156, 92, 122, 0)"],
    ]),
  );
  const dark = disc(radius * 0.46, [
    [0, "rgba(0, 0, 0, 0.6)"],
    [0.5, "rgba(0, 0, 0, 0.28)"],
    [1, "rgba(0, 0, 0, 0)"],
  ]);
  dark.position.set(0, 0.001, 0.03);
  dark.scale.set(1, 0.72, 1);
  floor.add(dark);
  return floor;
}
