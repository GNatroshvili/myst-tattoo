import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  Sphere,
  SphereGeometry,
  SplineCurve,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { painZones, type PainZoneId } from "@/lib/pain-map";

/** A part of the body that can be picked on the figure: the pain map's zones. */
export type BodyZone = PainZoneId;

type Point = [x: number, y: number, z: number];

/**
 * Where the camera stands for the whole figure (1.8 tall, feet on the floor,
 * its arms a little out from its sides), and the narrowest box it fits in from
 * there.
 */
export const BODY_EYE = { height: 0.92, distance: 4.35, fov: 28, aspect: 0.58 };

/** How far the figure is turned to show a side of the body: the front, a three-quarter view, the back. */
export const BODY_YAW = { front: 0, side: -1.05, back: Math.PI } as const;

/**
 * The torso's outline, from the bottom up: half its width at each height.
 * Turned around the body's axis it gives the torso, which is then flattened
 * front to back (a body is wider than it is deep).
 */
const TORSO: [radius: number, height: number][] = [
  [0, 0.775],
  [0.1, 0.79],
  [0.165, 0.83],
  [0.185, 0.9],
  [0.165, 0.98],
  [0.148, 1.05],
  [0.155, 1.13],
  [0.178, 1.24],
  [0.195, 1.34],
  [0.192, 1.42],
  [0.16, 1.485],
  [0.09, 1.52],
  [0.052, 1.545],
];
const TORSO_DEPTH = 0.62;

/**
 * The torso's zones: three bands by height, each cut into arcs around the
 * body. Degrees are measured from the front (0), towards the figure's left.
 */
const TORSO_BANDS: { from: number; to: number; arcs: { zone: BodyZone; start: number; length: number }[] }[] = [
  { from: 0.775, to: 0.98, arcs: [{ zone: "hip", start: 0, length: 360 }] },
  {
    from: 0.98,
    to: 1.2,
    arcs: [
      { zone: "stomach", start: -55, length: 110 },
      { zone: "ribs", start: 55, length: 70 },
      { zone: "lowerBack", start: 125, length: 110 },
      { zone: "ribs", start: 235, length: 70 },
    ],
  },
  {
    from: 1.2,
    to: 1.545,
    arcs: [
      { zone: "chest", start: -55, length: 110 },
      { zone: "ribs", start: 55, length: 70 },
      { zone: "upperBack", start: 125, length: 110 },
      { zone: "ribs", start: 235, length: 70 },
    ],
  },
];

/** Half the torso's width at a height, read off its outline. */
function torsoOutline() {
  const points = new SplineCurve(TORSO.map(([radius, height]) => new Vector2(radius, height))).getPoints(160);
  return (height: number) => {
    for (let i = 1; i < points.length; i++) {
      const below = points[i - 1];
      const above = points[i];
      if (height > above.y) continue;
      const span = above.y - below.y;
      const t = span > 0 ? Math.min(1, Math.max(0, (height - below.y) / span)) : 0;
      return Math.max(0.0005, below.x + (above.x - below.x) * t);
    }
    return Math.max(0.0005, points[points.length - 1].x);
  };
}

/** The sculpted body, as `loadBody` reads it: one skin, and the triangles of each zone on it. */
export type BodyModel = {
  positions: Float32Array;
  normals: Float32Array;
  zones: { zone: BodyZone; corners: Uint16Array; sphere: Sphere }[];
};

/** The sculpted body's file: `npm run body` makes it (scripts/make-body.mjs, which also says how it is laid out). */
const BODY_FILE = "/models/body.bin";

function readBody(file: ArrayBuffer): BodyModel {
  const headerLength = new DataView(file).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, headerLength))) as {
    vertices: number;
    min: Point;
    max: Point;
    zones: { id: string; corners: number }[];
  };
  const padded = (bytes: number) => bytes + ((4 - (bytes % 4)) % 4);
  const count = header.vertices * 3;
  let offset = 4 + headerLength;
  const places = new Uint16Array(file, offset, count);
  offset += padded(count * 2);
  const facing = new Int8Array(file, offset, count);
  offset += padded(count);

  const positions = new Float32Array(count);
  const normals = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const axis = i % 3;
    positions[i] = header.min[axis] + (places[i] / 65535) * (header.max[axis] - header.min[axis]);
    normals[i] = facing[i] / 127;
  }

  const zones: BodyModel["zones"] = [];
  for (const { id, corners: length } of header.zones) {
    const corners = new Uint16Array(file, offset, length);
    offset += length * 2;
    if (!length || !painZones.some((zone) => zone.id === id)) continue;
    // the ball the zone fits in, so a ray or a design that misses it is not tried on its triangles
    const sphere = new Sphere().setFromPoints(Array.from(corners, (corner) => new Vector3().fromArray(positions, corner * 3)));
    zones.push({ zone: id as BodyZone, corners, sphere });
  }
  return { positions, normals, zones };
}

let loading: Promise<BodyModel> | null = null;

/**
 * Fetches the sculpted body, once for all the figures of a visit. It fails
 * where the file cannot be had: `buildBody` then makes a mannequin instead.
 */
export function loadBody() {
  loading ??= fetch(BODY_FILE)
    .then((response) => {
      if (!response.ok) throw new Error(`${BODY_FILE}: ${response.status}`);
      return response.arrayBuffer();
    })
    .then(readBody);
  // a figure shown later tries again
  loading.catch(() => (loading = null));
  return loading;
}

/**
 * The figure. Every mesh carries the zone it belongs to (`userData.zone`) and
 * is drawn with the material `material` gives for that zone: one material per
 * zone lights a zone by changing one material, and one material for all gives
 * a plain body.
 *
 * With a `model` (see `loadBody`) it is the sculpted body: one skin, cut into
 * its zones. Without one it is an artist's mannequin, built here from simple
 * shapes, of the same height and with the same zones.
 *
 * `parts` are the meshes, for pointing at and for laying a design on.
 */
export function buildBody(material: (zone: BodyZone) => Material, model?: BodyModel) {
  const body = new Group();
  const parts: Mesh[] = [];

  if (model) {
    // the zones share the skin's vertices: each is the triangles of its own
    const position = new BufferAttribute(model.positions, 3);
    const normal = new BufferAttribute(model.normals, 3);
    for (const { zone, corners, sphere } of model.zones) {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", position);
      geometry.setAttribute("normal", normal);
      geometry.setIndex(new BufferAttribute(corners, 1));
      geometry.boundingSphere = sphere.clone();
      const mesh = new Mesh(geometry, material(zone));
      mesh.userData.zone = zone;
      body.add(mesh);
      parts.push(mesh);
    }
    return { body, parts };
  }

  const add = (zone: BodyZone, mesh: Mesh, parent: Group = body) => {
    mesh.userData.zone = zone;
    parent.add(mesh);
    parts.push(mesh);
    return mesh;
  };

  /** A ball: a joint, or stretched by `scale` a head, a hand, a foot. */
  const ball = (zone: BodyZone, [x, y, z]: Point, radius: number, scale: Point = [1, 1, 1]) => {
    const mesh = add(zone, new Mesh(new SphereGeometry(radius, 32, 24), material(zone)));
    mesh.position.set(x, y, z);
    mesh.scale.set(...scale);
  };

  /** A limb between two points, as thick as `topRadius` at one and `bottomRadius` at the other. */
  const limb = (zone: BodyZone, top: Point, bottom: Point, topRadius: number, bottomRadius: number) => {
    const from = new Vector3(...bottom);
    const to = new Vector3(...top);
    const mesh = add(
      zone,
      new Mesh(new CylinderGeometry(topRadius, bottomRadius, from.distanceTo(to), 28, 6, true), material(zone)),
    );
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
  };

  // torso
  const torso = new Group();
  torso.scale.set(1, 1, TORSO_DEPTH);
  body.add(torso);
  const radiusAt = torsoOutline();
  const STEPS = 22;
  for (const band of TORSO_BANDS) {
    const outline = Array.from({ length: STEPS + 1 }, (_, i) => {
      const height = band.from + ((band.to - band.from) * i) / STEPS;
      return new Vector2(radiusAt(height), height);
    });
    for (const arc of band.arcs) {
      const geometry = new LatheGeometry(
        outline,
        Math.ceil(arc.length / 6),
        (arc.start * Math.PI) / 180,
        (arc.length * Math.PI) / 180,
      );
      add(arc.zone, new Mesh(geometry, material(arc.zone)), torso);
    }
  }

  // head and neck
  limb("neck", [0, 1.635, 0.004], [0, 1.53, 0], 0.047, 0.054);
  ball("head", [0, 1.715, 0.012], 0.105, [0.86, 1.1, 0.96]);

  // arms and legs, once on each side
  for (const side of [1, -1]) {
    const at = ([x, y, z]: Point): Point => [x * side, y, z];

    ball("shoulder", at([0.222, 1.44, 0]), 0.068);
    limb("upperArm", at([0.232, 1.43, 0]), at([0.295, 1.15, 0]), 0.052, 0.043);
    ball("elbow", at([0.295, 1.15, 0]), 0.047);
    limb("forearm", at([0.295, 1.15, 0]), at([0.352, 0.885, 0.03]), 0.043, 0.03);
    ball("hand", at([0.366, 0.815, 0.036]), 0.046, [0.52, 1.4, 0.95]);

    limb("thigh", at([0.095, 0.86, 0]), at([0.105, 0.5, 0]), 0.086, 0.056);
    ball("knee", at([0.105, 0.5, 0]), 0.06);
    limb("shin", at([0.105, 0.5, 0]), at([0.11, 0.085, 0]), 0.053, 0.034);
    ball("foot", at([0.11, 0.032, 0.05]), 0.05, [0.85, 0.6, 2]);
  }

  return { body, parts };
}

/** A soft rose glow on the floor under a model, so it stands on something. */
export function buildGlow(radius = 0.72) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const paint = canvas.getContext("2d");
  if (paint) {
    const glow = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "rgba(192, 98, 143, 0.42)");
    glow.addColorStop(0.55, "rgba(156, 92, 122, 0.14)");
    glow.addColorStop(1, "rgba(156, 92, 122, 0)");
    paint.fillStyle = glow;
    paint.fillRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const floor = new Mesh(
    new CircleGeometry(radius, 48),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  return floor;
}
