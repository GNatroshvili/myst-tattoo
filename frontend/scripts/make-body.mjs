// Turns the base mesh in scripts/models/ into the body the site's 3D figures
// are built from (public/models/body.bin): `npm run body`.
//
// The source is "Male Base Mesh" by orange-juice-games (CC0, see
// scripts/models/README.md): a low-poly body with a skeleton. Here it is
//   1. stood in its rest pose, 1.8 tall, feet on the floor, facing +z;
//   2. rounded (Loop subdivision), so its outline is smooth;
//   3. cut into the pain map's zones (lib/pain-map.ts): by the bone each
//      piece of skin follows, and on the torso by height and by side.
//
// The file it writes, read by components/three/body.ts:
//   uint32 length of the header | the header (JSON, padded with spaces to 4 bytes)
//   uint16 x, y, z of every vertex (0..65535 across the header's `min`..`max`)
//   int8   x, y, z of every vertex's normal (padded to 4 bytes)
//   uint16 the triangles' corners, zone after zone in the header's order (padded to 4 bytes)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Matrix4, Quaternion, Vector3 } from "three";

const here = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(here, "models/male_base_mesh.glb");
const TARGET = join(here, "../public/models/body.bin");
/** How many times the mesh is subdivided: each time makes four triangles of one. */
const ROUNDS = 2;
const HEIGHT = 1.8;

// ----- read the model -----
const file = readFileSync(SOURCE);
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString("utf8"));
const bin = file.subarray(20 + jsonLength + 8);
const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const READERS = { 5121: ["readUInt8", 1], 5123: ["readUInt16LE", 2], 5125: ["readUInt32LE", 4], 5126: ["readFloatLE", 4] };
function read(index) {
  const accessor = gltf.accessors[index];
  const view = gltf.bufferViews[accessor.bufferView];
  const size = SIZES[accessor.type];
  const [reader, bytes] = READERS[accessor.componentType];
  const stride = view.byteStride ?? size * bytes;
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const out = new Float64Array(accessor.count * size);
  for (let i = 0; i < accessor.count; i++)
    for (let c = 0; c < size; c++) out[i * size + c] = bin[reader](start + i * stride + c * bytes);
  return out;
}
const primitive = gltf.meshes[0].primitives[0];
const restPositions = read(primitive.attributes.POSITION);
const joints = read(primitive.attributes.JOINTS_0);
const weights = read(primitive.attributes.WEIGHTS_0);
const corners = read(primitive.indices);
const skin = gltf.skins[0];
const inverseBind = read(skin.inverseBindMatrices);

// ----- stand it in its rest pose -----
const parents = new Map();
gltf.nodes.forEach((node, index) => node.children?.forEach((child) => parents.set(child, index)));
const local = (node) =>
  node.matrix
    ? new Matrix4().fromArray(node.matrix)
    : new Matrix4().compose(
        new Vector3(...(node.translation ?? [0, 0, 0])),
        new Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
        new Vector3(...(node.scale ?? [1, 1, 1])),
      );
const worlds = new Map();
const world = (index) => {
  if (!worlds.has(index)) {
    const own = local(gltf.nodes[index]);
    worlds.set(index, parents.has(index) ? world(parents.get(index)).clone().multiply(own) : own);
  }
  return worlds.get(index);
};
const bones = skin.joints.map((node, j) => ({
  name: gltf.nodes[node].name,
  node,
  matrix: world(node).clone().multiply(new Matrix4().fromArray(inverseBind, j * 16)),
  at: new Vector3().setFromMatrixPosition(world(node)),
}));

// vertices that share a place are one vertex (the model repeats them along the seams of its texture)
const welded = new Map();
const points = []; // Vector3
const follow = []; // per vertex: Float64Array, how far it follows each bone
const remap = [];
const moved = new Vector3();
for (let v = 0; v < restPositions.length / 3; v++) {
  const key = [0, 1, 2].map((c) => Math.round(restPositions[v * 3 + c] * 1e5)).join(",");
  if (!welded.has(key)) {
    const rest = new Vector3(restPositions[v * 3], restPositions[v * 3 + 1], restPositions[v * 3 + 2]);
    const point = new Vector3();
    const share = new Float64Array(bones.length);
    let total = 0;
    for (let k = 0; k < 4; k++) total += weights[v * 4 + k];
    for (let k = 0; k < 4; k++) {
      const weight = weights[v * 4 + k] / total;
      if (!weight) continue;
      const bone = joints[v * 4 + k];
      share[bone] += weight;
      point.addScaledVector(moved.copy(rest).applyMatrix4(bones[bone].matrix), weight);
    }
    welded.set(key, points.length);
    points.push(point);
    follow.push(share);
  }
  remap.push(welded.get(key));
}
let triangles = [];
for (let i = 0; i < corners.length; i += 3) {
  const [a, b, c] = [remap[corners[i]], remap[corners[i + 1]], remap[corners[i + 2]]];
  if (a !== b && b !== c && a !== c) triangles.push([a, b, c]);
}

// ----- 1.8 tall, feet on the floor, in the middle, facing +z -----
{
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const point of points) {
    min.min(point);
    max.max(point);
  }
  const scale = HEIGHT / (max.y - min.y);
  // the toes point the way the body faces: it is turned until that is +z
  const ahead = new Vector3();
  for (const side of ["L", "R"])
    ahead.add(bones.find((bone) => bone.name === `toe.${side}`).at).sub(bones.find((bone) => bone.name === `foot.${side}`).at);
  const turn = -Math.atan2(ahead.x, ahead.z);
  const up = new Vector3(0, 1, 0);
  // it turns about its spine
  const spine = bones.find((bone) => bone.name === "spine").at;
  const middle = new Vector3(spine.x, min.y, spine.z);
  const settle = (point) => point.sub(middle).multiplyScalar(scale).applyAxisAngle(up, turn);
  points.forEach(settle);
  bones.forEach((bone) => settle(bone.at));
}

// ----- round it: Loop subdivision -----
function subdivide() {
  const edgeKey = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);
  const edges = new Map(); // key -> { a, b, across: [], point }
  const ring = points.map(() => new Set());
  for (const [a, b, c] of triangles) {
    for (const [p, q, r] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]) {
      const key = edgeKey(p, q);
      if (!edges.has(key)) edges.set(key, { a: p, b: q, across: [] });
      edges.get(key).across.push(r);
      ring[p].add(q);
      ring[q].add(p);
    }
  }
  const open = points.map(() => []); // the neighbours of a vertex along an open edge
  for (const edge of edges.values()) {
    if (edge.across.length === 2) continue;
    open[edge.a].push(edge.b);
    open[edge.b].push(edge.a);
  }

  const nextPoints = points.map((point, v) => {
    if (open[v].length === 2)
      return point.clone().multiplyScalar(0.75).addScaledVector(points[open[v][0]], 0.125).addScaledVector(points[open[v][1]], 0.125);
    if (open[v].length) return point.clone();
    const n = ring[v].size;
    const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    const next = point.clone().multiplyScalar(1 - n * beta);
    for (const other of ring[v]) next.addScaledVector(points[other], beta);
    return next;
  });
  const nextFollow = follow.slice();
  for (const edge of edges.values()) {
    const point = points[edge.a].clone().add(points[edge.b]);
    if (edge.across.length === 2)
      point.multiplyScalar(0.375).addScaledVector(points[edge.across[0]], 0.125).addScaledVector(points[edge.across[1]], 0.125);
    else point.multiplyScalar(0.5);
    edge.point = nextPoints.length;
    nextPoints.push(point);
    nextFollow.push(follow[edge.a].map((share, bone) => (share + follow[edge.b][bone]) / 2));
  }
  const mid = (a, b) => edges.get(edgeKey(a, b)).point;
  const nextTriangles = [];
  for (const [a, b, c] of triangles) {
    const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)];
    nextTriangles.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  points.length = 0;
  points.push(...nextPoints);
  follow.length = 0;
  follow.push(...nextFollow);
  triangles = nextTriangles;
}
for (let round = 0; round < ROUNDS; round++) subdivide();

// ----- normals: smooth all over -----
const normals = points.map(() => new Vector3());
{
  const [ab, ac, face] = [new Vector3(), new Vector3(), new Vector3()];
  for (const [a, b, c] of triangles) {
    face.crossVectors(ab.subVectors(points[b], points[a]), ac.subVectors(points[c], points[a]));
    normals[a].add(face);
    normals[b].add(face);
    normals[c].add(face);
  }
  normals.forEach((normal) => normal.normalize());
}

// ----- the zones -----
/** The part of the skeleton a bone belongs to. */
const groupOf = (name) => {
  if (/^spine\.00[45]$/.test(name)) return "head";
  if (/^(forearm|hand|thumb|f_)/.test(name)) return "forearm"; // with the hand
  if (name.startsWith("upper_arm")) return "upperArm";
  if (/^(thigh|shin|foot|toe|heel)/.test(name)) return "leg";
  return "torso"; // the spine, the pelvis, the collar bones
};
const groups = bones.map((bone) => groupOf(bone.name));
const bone = (name) => bones.find((known) => known.name === name).at;
const sides = ["L", "R"].map((side) => ({
  shoulder: bone("upper_arm." + side),
  elbow: bone("forearm." + side),
  wrist: bone("hand." + side),
  hip: bone("thigh." + side),
  knee: bone("shin." + side),
  ankle: bone("foot." + side),
}));
/** How far along the line from one joint to the next a point lies: 0 at the first, 1 at the second. */
const along = (point, from, to) => {
  const line = to.clone().sub(from);
  return point.clone().sub(from).dot(line) / line.lengthSq();
};

// the heights the body is cut at, read off the skeleton
const crotch = sides[0].hip.y;
const collar = sides[0].shoulder.y;
const HIP = crotch - 0.005; // the legs end here
const WAIST = crotch + (collar - crotch) * 0.2; // below it: the hips
const CHEST = crotch + (collar - crotch) * 0.6; // above it: the chest and the upper back
const ARMPIT = collar - 0.075; // the ribs end here
const ANKLE = sides[0].ankle.y + 0.04; // below it: the foot
const NECK = collar + 0.05; // the neck starts here
/** Where the neck ends and the head starts: under the chin in front, higher at the back of the skull. */
const chin = (z) => collar + 0.122 + Math.max(0, 0.05 - z) * 0.3;

/**
 * Half the torso's width and depth at a height, and where its middle is from
 * front to back: they tell its front from its sides and its back. Measured on
 * the skin that follows the spine, every two centimetres, and evened out.
 */
const STEP = 0.02;
const girth = [];
{
  const spans = [];
  for (const [a, b, c] of triangles) {
    const share = follow[a].map((weight, index) => weight + follow[b][index] + follow[c][index]);
    if (share.reduce((sum, weight, index) => sum + (groups[index] === "torso" ? weight : 0), 0) < 2.4) continue;
    for (const v of [a, b, c]) {
      const row = Math.round(points[v].y / STEP);
      const span = (spans[row] ??= { x: 0, front: -Infinity, back: Infinity });
      span.x = Math.max(span.x, Math.abs(points[v].x));
      span.front = Math.max(span.front, points[v].z);
      span.back = Math.min(span.back, points[v].z);
    }
  }
  const rows = Object.keys(spans).map(Number);
  const [low, high] = [Math.min(...rows), Math.max(...rows)];
  const at = (row) => spans[Math.min(high, Math.max(low, row))];
  for (let row = low; row <= high; row++) {
    const near = [-2, -1, 0, 1, 2].map((d) => at(row + d)).filter(Boolean);
    const mean = (pick) => near.reduce((sum, span) => sum + pick(span), 0) / near.length;
    girth[row] = {
      width: Math.min(mean((span) => span.x), 0.19),
      depth: mean((span) => (span.front - span.back) / 2),
      middle: mean((span) => (span.front + span.back) / 2),
    };
  }
  girth.low = low;
  girth.high = high;
}
const girthAt = (y) => {
  const row = Math.min(girth.high, Math.max(girth.low, y / STEP));
  const [below, above] = [girth[Math.floor(row)], girth[Math.ceil(row)]];
  const t = row - Math.floor(row);
  const mix = (key) => below[key] + (above[key] - below[key]) * t;
  return { width: mix("width"), depth: mix("depth"), middle: mix("middle") };
};

/** The zone a point of the skin is in: by the part of the skeleton it follows, then by where it is. */
const zoneOf = (point, share) => {
  const side = sides[point.x > 0 === sides[0].shoulder.x > 0 ? 0 : 1];
  const sums = {};
  share.forEach((weight, index) => (sums[groups[index]] = (sums[groups[index]] ?? 0) + weight));
  const group = Object.keys(sums).reduce((best, key) => (sums[key] > sums[best] ? key : best));
  if (group === "forearm") {
    const t = along(point, side.elbow, side.wrist);
    return t < 0.15 ? "elbow" : t < 0.97 ? "forearm" : "hand";
  }
  if (group === "upperArm") {
    const t = along(point, side.shoulder, side.elbow);
    return t < 0.3 ? "shoulder" : t > 0.85 ? "elbow" : "upperArm";
  }
  if (group === "leg") {
    if (point.y < ANKLE) return "foot";
    if (point.y > HIP) return "hip";
    if (point.y > side.knee.y) return along(point, side.hip, side.knee) > 0.87 ? "knee" : "thigh";
    return along(point, side.knee, side.ankle) < 0.13 ? "knee" : "shin";
  }
  if (group === "head" || (point.y > NECK && Math.abs(point.x) < 0.1)) return point.y > chin(point.z) ? "head" : "neck";
  // the torso: the cap of the shoulder first, then by height and by side
  if (point.distanceTo(side.shoulder) < 0.1 && Math.abs(point.x) > Math.abs(side.shoulder.x) - 0.04) return "shoulder";
  if (point.y < WAIST) return "hip";
  const { width, depth, middle } = girthAt(point.y);
  const angle = Math.abs(Math.atan2(point.x / width, (point.z - middle) / depth)) * (180 / Math.PI);
  const upper = point.y > CHEST;
  if (point.y > ARMPIT) return angle < 90 ? "chest" : "upperBack";
  if (angle < 58) return upper ? "chest" : "stomach";
  if (angle > 122) return upper ? "upperBack" : "lowerBack";
  return "ribs";
};

// every triangle goes to the zone of its corners; one that lies across a border
// is cut along it, so the borders run straight instead of along the triangles' edges
const ORDER = [
  "head", "neck", "shoulder", "chest", "ribs", "stomach", "upperBack", "lowerBack", "hip",
  "upperArm", "elbow", "forearm", "hand", "thigh", "knee", "shin", "foot",
]; // prettier-ignore
const byZone = new Map(ORDER.map((zone) => [zone, []]));
{
  const zones = points.map((point, v) => zoneOf(point, follow[v]));
  const cuts = new Map();
  /** The vertex where the border crosses the edge between two vertices of different zones. */
  const cut = (p, q) => {
    const [a, b] = p < q ? [p, q] : [q, p];
    const key = a * 1e6 + b;
    if (cuts.has(key)) return cuts.get(key);
    const mix = (t) => [points[a].clone().lerp(points[b], t), follow[a].map((weight, index) => weight + (follow[b][index] - weight) * t)];
    let [near, far] = [0, 1];
    for (let i = 0; i < 16; i++) {
      const t = (near + far) / 2;
      if (zoneOf(...mix(t)) === zones[a]) near = t;
      else far = t;
    }
    const t = Math.min(0.96, Math.max(0.04, (near + far) / 2));
    const [point, share] = mix(t);
    const index = points.length;
    points.push(point);
    follow.push(share);
    normals.push(normals[a].clone().lerp(normals[b], t).normalize());
    cuts.set(key, index);
    return index;
  };
  for (const triangle of triangles) {
    const [za, zb, zc] = triangle.map((v) => zones[v]);
    if (za === zb && zb === zc) {
      byZone.get(za).push(triangle);
      continue;
    }
    // the corner that stands alone comes first
    const turn = zb === zc ? 0 : za === zc ? 1 : za === zb ? 2 : -1;
    if (turn < 0) {
      byZone.get(za).push(triangle); // three zones meet in it: left whole
      continue;
    }
    const [a, b, c] = [triangle[turn], triangle[(turn + 1) % 3], triangle[(turn + 2) % 3]];
    const [ab, ac] = [cut(a, b), cut(a, c)];
    byZone.get(zones[a]).push([a, ab, ac]);
    byZone.get(zones[b]).push([ab, b, c], [ab, c, ac]);
  }
}

// ----- write it -----
if (points.length > 65535) throw new Error("too many vertices for 16-bit corners: lower ROUNDS");
const min = new Vector3(Infinity, Infinity, Infinity);
const max = new Vector3(-Infinity, -Infinity, -Infinity);
for (const point of points) {
  min.min(point);
  max.max(point);
}
const round = (value) => Math.round(value * 1e5) / 1e5;
let header = JSON.stringify({
  vertices: points.length,
  min: min.toArray().map(round),
  max: max.toArray().map(round),
  zones: ORDER.map((id) => ({ id, corners: byZone.get(id).length * 3 })),
});
header += " ".repeat((4 - (Buffer.byteLength(header) % 4)) % 4);
const pad = (bytes) => bytes + ((4 - (bytes % 4)) % 4);
const places = Buffer.alloc(pad(points.length * 6));
const facing = Buffer.alloc(pad(points.length * 3));
points.forEach((point, v) => {
  ["x", "y", "z"].forEach((axis, c) => {
    places.writeUInt16LE(Math.round(((point[axis] - min[axis]) / (max[axis] - min[axis])) * 65535), v * 6 + c * 2);
    facing.writeInt8(Math.round(normals[v][axis] * 127), v * 3 + c);
  });
});
const all = ORDER.flatMap((id) => byZone.get(id)).flat();
const index = Buffer.alloc(pad(all.length * 2));
all.forEach((corner, i) => index.writeUInt16LE(corner, i * 2));
const length = Buffer.alloc(4);
length.writeUInt32LE(Buffer.byteLength(header));
mkdirSync(dirname(TARGET), { recursive: true });
writeFileSync(TARGET, Buffer.concat([length, Buffer.from(header), places, facing, index]));

console.log(`${points.length} vertices, ${all.length / 3} triangles, ${Math.round((4 + Buffer.byteLength(header) + places.length + facing.length + index.length) / 1024)} KB`);
console.log("size", min.toArray().map(round), max.toArray().map(round));
console.log("hip", round(HIP), "waist", round(WAIST), "chest", round(CHEST), "armpit", round(ARMPIT), "collar", round(collar), "ankle", round(ANKLE));
console.log(ORDER.map((id) => `${id} ${byZone.get(id).length}`).join(", "));
