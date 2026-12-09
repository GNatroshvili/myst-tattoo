// Builds the realistic figures, a man and a woman, from the MakeHuman base mesh
// in scripts/models/makehuman/ (CC0, see the README there): `npm run figure`.
//
// For each of the two the base mesh is
//   1. shaped: the targets of its sex are added to the neutral base;
//   2. posed: MakeHuman's rest pose has the arms out and the elbows bent, the
//      legs apart; the arms are brought down and the legs together, the skin
//      following its bones (the rig and its weights are MakeHuman's own);
//   3. stood: metres, feet on the floor, facing +z, the man 1.8 tall and the
//      woman in proportion;
//   4. rounded: one round of Catmull-Clark subdivision;
//   5. given eyes (MakeHuman's, fitted to the head), lashes, brows and the hair
//      of its head (strands grown here: the man's cut short, the woman's drawn
//      back into a knot), and its skin's shading: the lips' colour and the
//      shadow in its creases, kept in the vertices' colours.
// Between the legs and at the chest's tips the skin is smoothed over, as on a
// shop's mannequin. Last, the skin is cut into the pain map's zones
// (lib/pain-map.ts), so the site can light one.
//
// The files go to public/models/ (figure-male.bin, figure-female.bin and the
// eyes' picture, eye.webp); components/three/body.ts reads them. Each is
//   uint32 length of the header | the header (JSON, padded with spaces to 4 bytes)
//   then mesh after mesh in the header's order, every block padded to 4 bytes:
//     uint16 x, y, z of every vertex (0..65535 across the mesh's `min`..`max`)
//     int8   x, y, z of every vertex's normal   (where the mesh has "normal")
//     uint8  r, g, b of every vertex's colour   (where the mesh has "color")
//     uint16 u, v of every vertex               (where the mesh has "uv")
//     the triangles' corners, uint16 or uint32 (the mesh's `index`)
//   the skin is the first mesh. Its triangles are kept zone after zone (its
//   `zones` say how many corners each has), and its normals are not kept: they
//   follow from its shape. After its corners come its `cuts`, the vertices the
//   zones' borders made (its last ones):
//     uint32 the two vertices each lies between
//     float32 how far it is from the first to the second
//   Its first `own` vertices are the base mesh's own, the same ones in the
//   same order in both figures: a place on one figure is found on the other
//   through them (a piercing's mark, in the admin panel).
//   a mesh of the kind "strands" (lashes, brows, the hair of the head) is kept
//   as its strands' middle lines, which the reader makes thin tubes of:
//     uint16 x, y, z of every point (`rings` points to a strand)
//     uint16 every strand's radius, in thousandths of a millimetre
//     uint8  every strand's shade (what its colour is multiplied by, 0..255)
//
// `--quick` makes a rough shading fast, `--only male` (or female) one figure.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Matrix4, Quaternion, Vector3 } from "three";

const here = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(here, "models/makehuman");
const TARGET = join(here, "../public/models");
const read = (name) => readFileSync(join(SOURCE, name), "utf8");

const QUICK = process.argv.includes("--quick");
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;

/** The man's height in metres; the woman keeps her proportion to him. */
const HEIGHT = 1.8;

/** What is added to the neutral base for each sex: MakeHuman targets and how much of each. */
const SHAPES = {
  male: [
    ["caucasian-male-young", 1],
    ["male-young-averagemuscle-averageweight-idealproportions", 0.5],
  ],
  female: [
    ["caucasian-female-young", 1],
    ["female-young-averagemuscle-averageweight-idealproportions", 0.5],
    ["female-young-averagemuscle-averageweight-averagecup-maxfirmness", 0.6],
  ],
};

/** The pose: degrees from straight down, seen from the front. */
const POSE = {
  /** how far the upper arm stands out from the body */
  arm: 15,
  /** how far the elbow stays bent */
  elbow: 13,
  /** how far the thigh and the shin lean outwards */
  thigh: 1.6,
  shin: 1.2,
};

// ----- read the sources -----

/** An .obj file: its points, its texture points, and its faces group by group (each corner a point and a texture point). */
function readObj(text) {
  const points = [];
  const uvs = [];
  const groups = new Map();
  let group = [];
  groups.set("", group);
  for (const line of text.split("\n")) {
    if (line.startsWith("v ")) points.push(new Vector3(...line.slice(2).trim().split(/\s+/).map(Number)));
    else if (line.startsWith("vt ")) uvs.push(line.slice(3).trim().split(/\s+/).map(Number));
    else if (line.startsWith("g ")) {
      const name = line.slice(2).trim();
      if (!groups.has(name)) groups.set(name, []);
      group = groups.get(name);
    } else if (line.startsWith("f "))
      group.push(
        line
          .slice(2)
          .trim()
          .split(/\s+/)
          .map((corner) => corner.split("/").map((n) => Number(n) - 1)),
      );
  }
  return { points, uvs, groups };
}

/** A target: how far it moves each vertex it moves. */
const readTarget = (name) =>
  read(`${name}.target`)
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line) => line.trim().split(/\s+/).map(Number));

const base = readObj(read("base.obj"));
const skeleton = JSON.parse(read("default.mhskel"));
const boneWeights = JSON.parse(read("default_weights.mhw")).weights;
const BODY = base.groups.get("body").map((face) => face.map(([v]) => v));
const BODY_VERTICES = 1 + Math.max(...BODY.flat());

/** Bones, parents before children. */
const BONES = [];
{
  const add = (name) => {
    if (BONES.includes(name)) return;
    const parent = skeleton.bones[name].parent;
    if (parent) add(parent);
    BONES.push(name);
  };
  Object.keys(skeleton.bones).forEach(add);
}

// ----- 1. shape -----

function shape(sex) {
  const points = base.points.map((point) => point.clone());
  for (const [name, amount] of SHAPES[sex])
    for (const [v, x, y, z] of readTarget(name)) {
      points[v].x += x * amount;
      points[v].y += y * amount;
      points[v].z += z * amount;
    }
  return points;
}

// ----- 2. pose -----

/** Where a joint of the rig is: the middle of the helper vertices it is tied to. */
const jointAt = (points, name) => {
  const ids = skeleton.joints[name];
  const at = new Vector3();
  for (const v of ids) at.addScaledVector(points[v], 1 / ids.length);
  return at;
};
const headOf = (points, bone) => jointAt(points, skeleton.bones[bone].head);

const radians = (degrees) => (degrees * Math.PI) / 180;
/** How far a line leans outwards from straight down, seen from the front (radians). */
const lean = (from, to) => Math.atan2(Math.abs(to.x - from.x), from.y - to.y);

/**
 * Brings the arms down and the legs together. Each turn is about a joint, in
 * the rest pose's own space; a bone carries the turns of its parents, and a
 * vertex goes with the bones it is weighted to.
 * Answers where the rig's joints stand afterwards.
 */
function pose(points) {
  const turns = new Map(); // bone -> { about: Vector3, by: Quaternion }
  const Z = new Vector3(0, 0, 1);
  for (const side of ["L", "R"]) {
    const sign = side === "L" ? 1 : -1; // the left side is +x
    const shoulder = headOf(points, `upperarm01.${side}`);
    const elbow = headOf(points, `lowerarm01.${side}`);
    const wrist = headOf(points, `wrist.${side}`);
    turns.set(`upperarm01.${side}`, {
      about: shoulder,
      by: new Quaternion().setFromAxisAngle(Z, -sign * (lean(shoulder, elbow) - radians(POSE.arm))),
    });
    const upper = elbow.clone().sub(shoulder).normalize();
    const fore = wrist.clone().sub(elbow).normalize();
    const bent = upper.angleTo(fore);
    turns.set(`lowerarm01.${side}`, {
      about: elbow,
      by: new Quaternion().setFromAxisAngle(upper.clone().cross(fore).normalize(), -(bent - radians(POSE.elbow))),
    });

    const hip = headOf(points, `upperleg01.${side}`);
    const knee = headOf(points, `lowerleg01.${side}`);
    const ankle = headOf(points, `foot.${side}`);
    const atHip = lean(hip, knee) - radians(POSE.thigh);
    const atKnee = lean(knee, ankle) - atHip - radians(POSE.shin);
    turns.set(`upperleg01.${side}`, { about: hip, by: new Quaternion().setFromAxisAngle(Z, -sign * atHip) });
    turns.set(`lowerleg01.${side}`, { about: knee, by: new Quaternion().setFromAxisAngle(Z, -sign * atKnee) });
    // the soles stay flat on the floor
    turns.set(`foot.${side}`, { about: ankle, by: new Quaternion().setFromAxisAngle(Z, sign * (atHip + atKnee)) });
  }

  const moves = new Map(); // bone -> Matrix4
  const one = new Vector3(1, 1, 1);
  for (const bone of BONES) {
    const parent = moves.get(skeleton.bones[bone].parent) ?? new Matrix4();
    const turn = turns.get(bone);
    if (!turn) {
      moves.set(bone, parent);
      continue;
    }
    const own = new Matrix4()
      .makeTranslation(turn.about.x, turn.about.y, turn.about.z)
      .multiply(new Matrix4().compose(new Vector3(), turn.by, one))
      .multiply(new Matrix4().makeTranslation(-turn.about.x, -turn.about.y, -turn.about.z));
    moves.set(bone, parent.clone().multiply(own));
  }

  const joints = new Map();
  for (const bone of BONES) joints.set(bone, headOf(points, bone).applyMatrix4(moves.get(bone)));

  const sums = points.map(() => new Vector3());
  const shares = new Float64Array(points.length);
  const moved = new Vector3();
  for (const [bone, list] of Object.entries(boneWeights)) {
    const move = moves.get(bone);
    for (const [v, weight] of list) {
      sums[v].addScaledVector(moved.copy(points[v]).applyMatrix4(move), weight);
      shares[v] += weight;
    }
  }
  points.forEach((point, v) => {
    if (shares[v] > 1) point.copy(sums[v].multiplyScalar(1 / shares[v]));
    else point.multiplyScalar(1 - shares[v]).add(sums[v]);
  });
  return joints;
}

// ----- 4. round: Catmull-Clark -----

/**
 * One round of Catmull-Clark subdivision of a closed mesh of quads. `values`
 * are numbers kept per vertex (masks), which are carried along.
 */
function subdivide(points, quads, values = []) {
  const count = points.length;
  const edgeKey = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);
  const edges = new Map(); // key -> { a, b, faces: [], index }
  const facePoints = quads.map((quad) => {
    const middle = new Vector3();
    for (const v of quad) middle.addScaledVector(points[v], 0.25);
    return middle;
  });
  const faceSum = points.map(() => new Vector3());
  const edgeSum = points.map(() => new Vector3());
  const valence = new Uint16Array(count);
  quads.forEach((quad, f) => {
    quad.forEach((a, i) => {
      const b = quad[(i + 1) % 4];
      const key = edgeKey(a, b);
      if (!edges.has(key)) edges.set(key, { a, b, faces: [] });
      edges.get(key).faces.push(f);
      faceSum[a].add(facePoints[f]);
      valence[a]++;
    });
  });
  const next = [];
  const nextValues = values.map(() => []);
  // the old vertices, moved
  for (const edge of edges.values()) {
    const middle = points[edge.a].clone().add(points[edge.b]).multiplyScalar(0.5);
    edgeSum[edge.a].add(middle);
    edgeSum[edge.b].add(middle);
  }
  for (let v = 0; v < count; v++) {
    const n = valence[v];
    if (!n) {
      next.push(points[v].clone());
    } else {
      next.push(
        faceSum[v]
          .multiplyScalar(1 / n)
          .addScaledVector(edgeSum[v], 2 / n)
          .addScaledVector(points[v], n - 3)
          .multiplyScalar(1 / n),
      );
    }
    values.forEach((list, k) => nextValues[k].push(list[v]));
  }
  // a vertex in the middle of every edge
  for (const edge of edges.values()) {
    if (edge.faces.length !== 2) throw new Error("the mesh is not closed");
    edge.index = next.length;
    next.push(
      points[edge.a]
        .clone()
        .add(points[edge.b])
        .add(facePoints[edge.faces[0]])
        .add(facePoints[edge.faces[1]])
        .multiplyScalar(0.25),
    );
    values.forEach((list, k) => nextValues[k].push((list[edge.a] + list[edge.b]) / 2));
  }
  // a vertex in the middle of every face
  const faceIndex = quads.map((quad, f) => {
    next.push(facePoints[f]);
    values.forEach((list, k) => nextValues[k].push((list[quad[0]] + list[quad[1]] + list[quad[2]] + list[quad[3]]) / 4));
    return next.length - 1;
  });
  const mid = (a, b) => edges.get(edgeKey(a, b)).index;
  const nextQuads = [];
  quads.forEach(([a, b, c, d], f) => {
    const [ab, bc, cd, da] = [mid(a, b), mid(b, c), mid(c, d), mid(d, a)];
    const m = faceIndex[f];
    nextQuads.push([a, ab, m, da], [b, bc, m, ab], [c, cd, m, bc], [d, da, m, cd]);
  });
  return { points: next, quads: nextQuads, values: nextValues };
}

/** Two triangles of every quad, cut along its shorter diagonal. */
const triangulate = (points, quads) =>
  quads.flatMap(([a, b, c, d]) =>
    points[a].distanceToSquared(points[c]) <= points[b].distanceToSquared(points[d])
      ? [
          [a, b, c],
          [a, c, d],
        ]
      : [
          [a, b, d],
          [b, c, d],
        ],
  );

/** A normal for every vertex: smooth all over. */
function normalsOf(points, triangles) {
  const normals = points.map(() => new Vector3());
  const [ab, ac, face] = [new Vector3(), new Vector3(), new Vector3()];
  for (const [a, b, c] of triangles) {
    face.crossVectors(ab.subVectors(points[b], points[a]), ac.subVectors(points[c], points[a]));
    normals[a].add(face);
    normals[b].add(face);
    normals[c].add(face);
  }
  normals.forEach((normal) => normal.normalize());
  return normals;
}

// ----- the skin's own shapes: what is smoothed over, and where the lips are -----

/** The vertices each vertex of the body shares an edge with. */
const NEAR = (() => {
  const near = Array.from({ length: BODY_VERTICES }, () => new Set());
  for (const quad of BODY)
    quad.forEach((a, i) => {
      const b = quad[(i + 1) % 4];
      near[a].add(b);
      near[b].add(a);
    });
  return near.map((set) => [...set]);
})();

const smoothstep = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * Smooths the skin over between the legs, front and under, as on a shop's
 * mannequin: the vertices there are drawn to the middle of their neighbours
 * until what stood out or in is gone. `size` is the figure's height against
 * the man's.
 */
function neutral(points, size) {
  let under = 0; // the lowest vertex of the body's middle line: between the legs
  for (let v = 0; v < BODY_VERTICES; v++) if (Math.abs(points[v].x) < 1e-6 && points[v].y < points[under].y) under = v;
  const { y: floor, z: middle } = points[under];
  const share = new Float64Array(BODY_VERTICES);
  const mine = [];
  for (let v = 0; v < BODY_VERTICES; v++) {
    const { x, y, z } = points[v];
    if (y - floor > 0.2 * size || y - floor < -0.02) continue;
    share[v] =
      (1 - smoothstep(0.03 * size, 0.058 * size, Math.abs(x))) *
      (1 - smoothstep(0.1 * size, 0.14 * size, y - floor)) *
      smoothstep(middle - 0.035 * size, middle - 0.008 * size, z);
    if (share[v] > 0) mine.push(v);
  }
  const next = mine.map(() => new Vector3());
  for (let round = 0; round < 80; round++) {
    mine.forEach((v, i) => {
      next[i].set(0, 0, 0);
      for (const other of NEAR[v]) next[i].addScaledVector(points[other], 1 / NEAR[v].length);
    });
    mine.forEach((v, i) => points[v].lerp(next[i], 0.6 * share[v]));
  }
}

/** The vertex at the tip of each breast (the mesh is one for both sexes, so the woman's shape finds them for both). */
const TIPS = (() => {
  const points = shape("female");
  let tip = -1;
  for (let v = 0; v < BODY_VERTICES; v++) {
    const { x, y, z } = points[v];
    if (x > 0.3 && x < 2.2 && y > 3 && y < 5 && (tip < 0 || z > points[tip].z)) tip = v;
  }
  let twin = 0;
  const mirrored = points[tip].clone().setX(-points[tip].x);
  for (let v = 0; v < BODY_VERTICES; v++) if (points[v].distanceToSquared(mirrored) < points[twin].distanceToSquared(mirrored)) twin = v;
  return [tip, twin];
})();

/**
 * Rounds the chest over at its tips, as on a shop's mannequin: the skin within
 * `reach` of each tip is blurred, every vertex going to the middle of the skin
 * within a centimetre or so of it. A vertex counts for as much skin as lies
 * around it, so the many small faces at the tip weigh no more than the few
 * large ones further out, and the blur is the same whatever the mesh.
 */
function soften(points, size) {
  const reach = 0.05 * size;
  const blur = 0.012 * size;
  for (const tip of TIPS) {
    const centre = points[tip].clone();
    const near = new Set([tip]);
    for (const v of near) for (const other of NEAR[v]) if (points[other].distanceTo(centre) < reach + 3 * blur) near.add(other);
    const all = [...near];
    const was = all.map((v) => points[v].clone());
    const skin = all.map((v, i) => (NEAR[v].reduce((sum, other) => sum + points[other].distanceTo(was[i]), 0) / NEAR[v].length) ** 2);
    all.forEach((v, i) => {
      const far = was[i].distanceTo(centre);
      if (far >= reach) return;
      const middle = new Vector3();
      let total = 0;
      was.forEach((other, j) => {
        const weight = skin[j] * Math.exp(-other.distanceToSquared(was[i]) / (2 * blur * blur));
        middle.addScaledVector(other, weight);
        total += weight;
      });
      points[v].lerp(middle.divideScalar(total), 1 - smoothstep(0.024 * size, reach, far));
    });
  }
}

/**
 * How much of the lips' colour each vertex of the body has (0..1). The lips
 * are rings of vertices around the mouth: each ring is followed from where it
 * crosses the face's middle line, the upper lip's from the slit up to its
 * border and the lower lip's from the slit down to its.
 */
const LIPS = (() => {
  const facesAt = Array.from({ length: BODY_VERTICES }, () => []);
  BODY.forEach((quad, f) => quad.forEach((v) => facesAt[v].push(f)));
  /** The vertex across `at` from `from`: the edge loop goes straight on through it. */
  const across = (from, at) => {
    if (NEAR[at].length !== 4) return -1;
    const beside = new Set();
    for (const f of facesAt[at]) if (BODY[f].includes(from)) for (const v of BODY[f]) beside.add(v);
    return NEAR[at].find((v) => v !== from && !beside.has(v)) ?? -1;
  };
  const mask = new Float32Array(BODY_VERTICES);
  const ring = (start, amount) => {
    mask[start] = Math.max(mask[start], amount);
    for (const first of NEAR[start]) {
      if (Math.abs(base.points[first].x) < 1e-4) continue; // up or down the middle line, not around the mouth
      let [from, at] = [start, first];
      for (let step = 0; step < 40 && at >= 0 && Math.abs(base.points[at].x) > 1e-4; step++) {
        mask[at] = Math.max(mask[at], amount);
        [from, at] = [at, across(from, at)];
      }
      if (at >= 0) mask[at] = Math.max(mask[at], amount);
    }
  };
  // the rings by the vertex each has on the middle line, from the slit outwards; the last of each lip is its border
  const UPPER = [474, 468, 509, 467];
  const LOWER = [493, 494, 513, 495, 496, 492];
  for (const lip of [UPPER, LOWER]) lip.forEach((start, i) => ring(start, i === lip.length - 1 ? 0.5 : 1));
  // inside the mouth the colour goes on
  for (const start of [520, 523]) ring(start, 1);
  return mask;
})();

// ----- the zones -----

/** The pain map's zones (lib/pain-map.ts), in the order the file keeps them. */
const ZONES = [
  "head", "neck", "shoulder", "chest", "ribs", "stomach", "upperBack", "lowerBack", "hip",
  "upperArm", "elbow", "forearm", "hand", "thigh", "knee", "shin", "foot",
]; // prettier-ignore

/** The parts of the rig a piece of skin can follow. */
const PARTS = ["head", "neck", "arm", "fore", "leg", "torso"];
const partOf = (bone) => {
  if (bone.startsWith("neck")) return "neck";
  if (/^(head|jaw|eye|levator|oculi|orbicularis|oris|risorius|special|temporalis|tongue)/.test(bone)) return "head";
  if (/^(lowerarm|wrist|finger|metacarpal)/.test(bone)) return "fore"; // with the hand
  if (bone.startsWith("upperarm")) return "arm";
  if (/^(upperleg|lowerleg|foot|toe)/.test(bone)) return "leg";
  return "torso"; // the spine, the pelvis, the collar bones and the shoulder blades, the chest
};
/** How far each vertex of the body follows each part: one list per part. */
const FOLLOW = (() => {
  const follow = PARTS.map(() => new Float64Array(BODY_VERTICES));
  for (const [bone, list] of Object.entries(boneWeights)) {
    const part = follow[PARTS.indexOf(partOf(bone))];
    for (const [v, weight] of list) if (v < BODY_VERTICES) part[v] += weight;
  }
  for (let v = 0; v < BODY_VERTICES; v++) {
    const total = follow.reduce((sum, part) => sum + part[v], 0);
    if (total > 0) follow.forEach((part) => (part[v] /= total));
    else follow[PARTS.indexOf("torso")][v] = 1;
  }
  return follow.map((part) => Array.from(part));
})();

/**
 * Cuts the skin into the pain map's zones: by the part of the rig each piece
 * of skin follows, and then by where it is (along a limb, and on the torso by
 * height and by side). `follow` is how far each vertex follows each part.
 *
 * A triangle that lies across a border is cut along it, so the borders run
 * straight instead of along the triangles' edges; the vertices the cuts make
 * are added to the skin, after the ones it has. Answers each zone's triangles.
 */
function zonesOf(skin, follow, joints, size) {
  const sides = ["L", "R"].map((side) => ({
    shoulder: joints.get(`upperarm01.${side}`),
    elbow: joints.get(`lowerarm01.${side}`),
    wrist: joints.get(`wrist.${side}`),
    hip: joints.get(`upperleg01.${side}`),
    knee: joints.get(`lowerleg01.${side}`),
    ankle: joints.get(`foot.${side}`),
  }));
  /** How far along the line from one joint to the next a point lies: 0 at the first, 1 at the second. */
  const along = (point, from, to) => {
    const line = to.clone().sub(from);
    return point.clone().sub(from).dot(line) / line.lengthSq();
  };
  const TORSO = PARTS.indexOf("torso");

  // the heights the body is cut at, read off the rig
  const crotch = sides[0].hip.y;
  const collar = sides[0].shoulder.y;
  const HIP = crotch - 0.03 * size; // the legs end here
  const WAIST = crotch + (collar - crotch) * 0.2; // below it: the hips
  const CHEST = crotch + (collar - crotch) * 0.58; // above it: the chest and the upper back
  const ARMPIT = collar - 0.085 * size; // the ribs end here
  const ANKLE = sides[0].ankle.y + 0.035 * size; // below it: the foot

  // half the torso's width and depth at a height, and where its middle is from
  // front to back: they tell its front from its sides and its back. Measured on
  // the skin that follows the torso, every two centimetres, and evened out.
  const STEP = 0.02;
  const girth = [];
  {
    const spans = [];
    for (const [a, b, c] of skin.triangles) {
      if (follow[TORSO][a] + follow[TORSO][b] + follow[TORSO][c] < 2.4) continue;
      for (const v of [a, b, c]) {
        const row = Math.round(skin.points[v].y / STEP);
        const span = (spans[row] ??= { x: 0, front: -Infinity, back: Infinity });
        span.x = Math.max(span.x, Math.abs(skin.points[v].x));
        span.front = Math.max(span.front, skin.points[v].z);
        span.back = Math.min(span.back, skin.points[v].z);
      }
    }
    const rows = Object.keys(spans).map(Number);
    girth.low = Math.min(...rows);
    girth.high = Math.max(...rows);
    const at = (row) => spans[Math.min(girth.high, Math.max(girth.low, row))];
    for (let row = girth.low; row <= girth.high; row++) {
      const near = [-2, -1, 0, 1, 2].map((d) => at(row + d)).filter(Boolean);
      const mean = (pick) => near.reduce((sum, span) => sum + pick(span), 0) / near.length;
      girth[row] = {
        width: Math.min(mean((span) => span.x), 0.19 * size),
        depth: mean((span) => (span.front - span.back) / 2),
        middle: mean((span) => (span.front + span.back) / 2),
      };
    }
  }
  const girthAt = (y) => {
    const row = Math.min(girth.high, Math.max(girth.low, y / STEP));
    const [below, above] = [girth[Math.floor(row)], girth[Math.ceil(row)]];
    const t = row - Math.floor(row);
    const mix = (key) => below[key] + (above[key] - below[key]) * t;
    return { width: mix("width"), depth: mix("depth"), middle: mix("middle") };
  };

  // The line along the top of the shoulders, between the neck and the arm: the
  // chest ends there and the back begins. It is the highest of the torso's skin.
  const ridge = { y: 0, z: 0 };
  {
    const tops = new Map();
    for (const [v, point] of skin.points.entries()) {
      const out = Math.abs(point.x);
      if (follow[TORSO][v] < 0.5 || out < 0.06 * size || out > Math.abs(sides[0].shoulder.x) - 0.04 * size) continue;
      const column = Math.round(out / 0.01);
      if (!tops.has(column) || point.y > tops.get(column).y) tops.set(column, point);
    }
    for (const top of tops.values()) {
      ridge.y += top.y / tops.size;
      ridge.z += top.z / tops.size;
    }
  }
  /** Where the torso's front ends and its back begins, at a height: its middle, and towards the top of the shoulders their ridge. */
  const divide = (y, middle) => middle + (ridge.z - middle) * smoothstep(ARMPIT, ridge.y - 0.03 * size, y);

  /** The zone a point of the skin is in; `share` is how far it follows each part. */
  const zoneOf = (point, share) => {
    const side = sides[point.x > 0 ? 0 : 1];
    const part = PARTS[share.indexOf(Math.max(...share))];
    if (part === "head") return "head";
    if (part === "neck") return "neck";
    if (part === "fore") {
      const t = along(point, side.elbow, side.wrist);
      return t < 0.14 ? "elbow" : t < 0.98 ? "forearm" : "hand";
    }
    if (part === "arm") {
      const t = along(point, side.shoulder, side.elbow);
      return t < 0.3 ? "shoulder" : t > 0.86 ? "elbow" : "upperArm";
    }
    if (part === "leg") {
      if (point.y < ANKLE) return "foot";
      if (point.y > HIP) return "hip";
      if (point.y > side.knee.y) return along(point, side.hip, side.knee) > 0.87 ? "knee" : "thigh";
      return along(point, side.knee, side.ankle) < 0.13 ? "knee" : "shin";
    }
    // the torso: the cap of the shoulder first, then by height and by side
    if (point.distanceTo(side.shoulder) < 0.1 * size && Math.abs(point.x) > Math.abs(side.shoulder.x) - 0.04 * size) return "shoulder";
    if (point.y < WAIST) return "hip";
    const { width, depth, middle } = girthAt(point.y);
    const angle = Math.abs(Math.atan2(point.x / width, (point.z - middle) / depth)) * (180 / Math.PI);
    const upper = point.y > CHEST;
    if (point.y > ARMPIT) return point.z > divide(point.y, middle) ? "chest" : "upperBack";
    if (angle < 58) return upper ? "chest" : "stomach";
    if (angle > 122) return upper ? "upperBack" : "lowerBack";
    return "ribs";
  };

  const shareOf = (v) => follow.map((part) => part[v]);
  const zones = skin.points.map((point, v) => zoneOf(point, shareOf(v)));
  /** For each vertex a cut makes: the two it lies between, and how far from the first to the second. */
  skin.cuts = [];
  const byZone = new Map(ZONES.map((zone) => [zone, []]));
  const cuts = new Map();
  /** The vertex where the border crosses the edge between two vertices of different zones. */
  const cut = (p, q) => {
    const [a, b] = p < q ? [p, q] : [q, p];
    const key = a * 1e6 + b;
    if (cuts.has(key)) return cuts.get(key);
    const [fromShare, toShare] = [shareOf(a), shareOf(b)];
    const mix = (t) => [skin.points[a].clone().lerp(skin.points[b], t), fromShare.map((share, part) => share + (toShare[part] - share) * t)];
    let [near, far] = [0, 1];
    for (let i = 0; i < 16; i++) {
      const t = (near + far) / 2;
      if (zoneOf(...mix(t)) === zones[a]) near = t;
      else far = t;
    }
    const t = Math.min(0.96, Math.max(0.04, (near + far) / 2));
    const [point, share] = mix(t);
    const index = skin.points.length;
    skin.points.push(point);
    skin.normals.push(skin.normals[a].clone().lerp(skin.normals[b], t).normalize());
    skin.colors.push(skin.colors[a].map((value, c) => value + (skin.colors[b][c] - value) * t));
    follow.forEach((part, k) => part.push(share[k]));
    skin.cuts.push([a, b, t]);
    cuts.set(key, index);
    return index;
  };
  for (const triangle of skin.triangles) {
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
  return ZONES.map((id) => ({ id, triangles: byZone.get(id) }));
}

// ----- rays against the skin -----

/** A small generator of the same "random" numbers every run. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sorts a mesh's triangles into a grid of cells, and answers a function that
 * sends a ray through it: the nearest triangle it meets within `reach`, as
 * { t, triangle, u, v } (the place in the triangle), or null.
 */
function caster(points, triangles, cell = 0.008) {
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const point of points) {
    min.min(point);
    max.max(point);
  }
  min.addScalar(-cell);
  max.addScalar(cell);
  const nx = Math.ceil((max.x - min.x) / cell);
  const ny = Math.ceil((max.y - min.y) / cell);
  const nz = Math.ceil((max.z - min.z) / cell);
  const corners = new Float64Array(triangles.length * 9);
  triangles.forEach(([a, b, c], i) => {
    points[a].toArray(corners, i * 9);
    points[b].toArray(corners, i * 9 + 3);
    points[c].toArray(corners, i * 9 + 6);
  });
  const cellOf = (value, low, count) => Math.min(count - 1, Math.max(0, Math.floor((value - low) / cell)));
  const spans = new Int32Array(triangles.length * 6);
  const counts = new Uint32Array(nx * ny * nz + 1);
  for (let i = 0; i < triangles.length; i++) {
    const o = i * 9;
    const lows = [0, 1, 2].map((c) => Math.min(corners[o + c], corners[o + 3 + c], corners[o + 6 + c]));
    const highs = [0, 1, 2].map((c) => Math.max(corners[o + c], corners[o + 3 + c], corners[o + 6 + c]));
    const span = [cellOf(lows[0], min.x, nx), cellOf(highs[0], min.x, nx), cellOf(lows[1], min.y, ny), cellOf(highs[1], min.y, ny), cellOf(lows[2], min.z, nz), cellOf(highs[2], min.z, nz)]; // prettier-ignore
    spans.set(span, i * 6);
    for (let x = span[0]; x <= span[1]; x++) for (let y = span[2]; y <= span[3]; y++) for (let z = span[4]; z <= span[5]; z++) counts[(x * ny + y) * nz + z + 1]++; // prettier-ignore
  }
  for (let i = 1; i < counts.length; i++) counts[i] += counts[i - 1];
  const starts = counts;
  const filled = new Uint32Array(nx * ny * nz);
  const items = new Uint32Array(starts[starts.length - 1]);
  for (let i = 0; i < triangles.length; i++) {
    const s = i * 6;
    for (let x = spans[s]; x <= spans[s + 1]; x++)
      for (let y = spans[s + 2]; y <= spans[s + 3]; y++)
        for (let z = spans[s + 4]; z <= spans[s + 5]; z++) {
          const at = (x * ny + y) * nz + z;
          items[starts[at] + filled[at]++] = i;
        }
  }

  return (ox, oy, oz, dx, dy, dz, reach) => {
    let ix = Math.floor((ox - min.x) / cell);
    let iy = Math.floor((oy - min.y) / cell);
    let iz = Math.floor((oz - min.z) / cell);
    if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) {
      // from outside the grid: step up to it
      let enter = 0;
      let leave = reach;
      for (const [o, d, low, high] of [[ox, dx, min.x, max.x], [oy, dy, min.y, max.y], [oz, dz, min.z, max.z]]) { // prettier-ignore
        if (Math.abs(d) < 1e-12) {
          if (o < low || o > high) return null;
          continue;
        }
        const [t0, t1] = [(low - o) / d, (high - o) / d];
        enter = Math.max(enter, Math.min(t0, t1));
        leave = Math.min(leave, Math.max(t0, t1));
      }
      if (enter > leave) return null;
      const t = enter + 1e-7;
      ix = cellOf(ox + dx * t, min.x, nx);
      iy = cellOf(oy + dy * t, min.y, ny);
      iz = cellOf(oz + dz * t, min.z, nz);
    }
    const stepX = dx > 0 ? 1 : -1;
    const stepY = dy > 0 ? 1 : -1;
    const stepZ = dz > 0 ? 1 : -1;
    const deltaX = dx !== 0 ? Math.abs(cell / dx) : Infinity;
    const deltaY = dy !== 0 ? Math.abs(cell / dy) : Infinity;
    const deltaZ = dz !== 0 ? Math.abs(cell / dz) : Infinity;
    let nextX = dx !== 0 ? (min.x + (ix + (dx > 0 ? 1 : 0)) * cell - ox) / dx : Infinity;
    let nextY = dy !== 0 ? (min.y + (iy + (dy > 0 ? 1 : 0)) * cell - oy) / dy : Infinity;
    let nextZ = dz !== 0 ? (min.z + (iz + (dz > 0 ? 1 : 0)) * cell - oz) / dz : Infinity;
    let best = null;
    for (;;) {
      const at = (ix * ny + iy) * nz + iz;
      const leave = Math.min(nextX, nextY, nextZ);
      for (let k = starts[at]; k < starts[at + 1]; k++) {
        const o = items[k] * 9;
        // Möller–Trumbore
        const e1x = corners[o + 3] - corners[o], e1y = corners[o + 4] - corners[o + 1], e1z = corners[o + 5] - corners[o + 2]; // prettier-ignore
        const e2x = corners[o + 6] - corners[o], e2y = corners[o + 7] - corners[o + 1], e2z = corners[o + 8] - corners[o + 2]; // prettier-ignore
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x; // prettier-ignore
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-14 && det < 1e-14) continue;
        const inv = 1 / det;
        const tx = ox - corners[o], ty = oy - corners[o + 1], tz = oz - corners[o + 2]; // prettier-ignore
        const u = (tx * px + ty * py + tz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x; // prettier-ignore
        const v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > 1e-6 && t <= reach && (!best || t < best.t)) best = { t, triangle: items[k], u, v };
      }
      if (best && best.t <= leave) return best;
      if (leave > reach) return best;
      if (nextX <= nextY && nextX <= nextZ) {
        ix += stepX;
        nextX += deltaX;
        if (ix < 0 || ix >= nx) return best;
      } else if (nextY <= nextZ) {
        iy += stepY;
        nextY += deltaY;
        if (iy < 0 || iy >= ny) return best;
      } else {
        iz += stepZ;
        nextZ += deltaZ;
        if (iz < 0 || iz >= nz) return best;
      }
    }
  };
}

/**
 * How open to the light each of `points` is (1: all open, 0: shut in), with
 * the skin around it in the way: rays are sent out over the side its normal
 * faces, and what they meet nearby counts for more than what they meet far off.
 */
function openness(cast, points, normals, { rays = 36, reach = 0.14, seed = 7 } = {}) {
  const random = seeded(seed);
  // directions spread evenly over a half ball, more of them near its pole
  const spread = Array.from({ length: rays }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / rays);
    const turn = i * 2.39996323;
    return [r * Math.cos(turn), r * Math.sin(turn), Math.sqrt(1 - r * r)];
  });
  const [side, other] = [new Vector3(), new Vector3()];
  return points.map((point, v) => {
    const normal = normals[v];
    side.set(Math.abs(normal.x) < 0.8 ? 1 : 0, Math.abs(normal.x) < 0.8 ? 0 : 1, 0).cross(normal).normalize();
    other.crossVectors(normal, side);
    const twist = random() * Math.PI * 2;
    const [cos, sin] = [Math.cos(twist), Math.sin(twist)];
    const [ox, oy, oz] = [point.x + normal.x * 0.0006, point.y + normal.y * 0.0006, point.z + normal.z * 0.0006];
    let shut = 0;
    for (const [a, b, c] of spread) {
      const [x, y] = [a * cos - b * sin, a * sin + b * cos];
      const hit = cast(
        ox, oy, oz,
        side.x * x + other.x * y + normal.x * c,
        side.y * x + other.y * y + normal.y * c,
        side.z * x + other.z * y + normal.z * c,
        reach,
      ); // prettier-ignore
      if (hit) shut += 1 - (hit.t / reach) ** 0.6;
    }
    return 1 - shut / rays;
  });
}

/** Evens a number kept per vertex out over the mesh: each takes some of its neighbours'. */
function evened(values, triangles, rounds = 2) {
  const near = values.map(() => new Set());
  for (const [a, b, c] of triangles) {
    near[a].add(b).add(c);
    near[b].add(a).add(c);
    near[c].add(a).add(b);
  }
  let now = values;
  for (let round = 0; round < rounds; round++)
    now = now.map((value, v) => {
      let sum = 0;
      for (const other of near[v]) sum += now[other];
      return near[v].size ? value * 0.5 + (sum / near[v].size) * 0.5 : value;
    });
  return now;
}

// ----- hair: lashes and brows, strand by strand -----

/** Adds a strand to a group of strands: its middle line (as many points as every strand of the group has), how thick it is and how dark. */
function strand(group, path, radius, shade = 1) {
  group.rings ||= path.length;
  if (path.length !== group.rings) throw new Error(`a strand of ${path.length} points in a group of ${group.rings}`);
  group.strands.push({ path, radius, shade });
}

/** A smooth line through points (Catmull-Rom), as `count` points from its start to `until` of its length (0..1). */
function curve(through, count, until = 1) {
  const at = (t) => {
    const span = Math.min(through.length - 2, Math.floor(t));
    const f = t - span;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => through[Math.min(through.length - 1, Math.max(0, span + d))]);
    return new Vector3()
      .addScaledVector(p0, (-f + 2 * f * f - f ** 3) / 2)
      .addScaledVector(p1, (2 - 5 * f * f + 3 * f ** 3) / 2)
      .addScaledVector(p2, (f + 4 * f * f - 3 * f ** 3) / 2)
      .addScaledVector(p3, (-f * f + f ** 3) / 2);
  };
  return Array.from({ length: count }, (_, i) => at((i / (count - 1)) * until * (through.length - 1)));
}

/**
 * A card of the base mesh (a strip of quads that MakeHuman lays a picture of
 * lashes on) as rows of vertices, from the row at the lid out to the row at
 * the lashes' tips; each row runs along the lid.
 */
function cardRows(faces, points, eye) {
  const count = new Map();
  for (const face of faces) for (const v of face) count.set(v, (count.get(v) ?? 0) + 1);
  const edges = new Map();
  for (const face of faces)
    face.forEach((a, i) => {
      const b = face[(i + 1) % face.length];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    });
  const rim = new Map(); // along the card's outer edge
  for (const [key, uses] of edges) {
    if (uses !== 1) continue;
    const [a, b] = key.split(",").map(Number);
    rim.set(a, [...(rim.get(a) ?? []), b]);
    rim.set(b, [...(rim.get(b) ?? []), a]);
  }
  const corners = [...count].filter(([, uses]) => uses === 1).map(([v]) => v);
  // the two corners nearest the eye are the ends of the row at the lid
  corners.sort((a, b) => points[a].distanceTo(eye) - points[b].distanceTo(eye));
  const [start, end] = corners;
  let row = null;
  for (const first of rim.get(start)) {
    const path = [start, first];
    while (!corners.includes(path[path.length - 1])) {
      const at = path[path.length - 1];
      path.push(rim.get(at).find((v) => v !== path[path.length - 2]));
    }
    if (path[path.length - 1] === end) row = path;
  }
  if (!row) throw new Error("lashes: the card's row at the lid was not found");
  const rows = [row];
  const used = new Set();
  for (;;) {
    const next = [];
    for (let i = 0; i + 1 < row.length; i++) {
      const f = faces.findIndex((face, index) => !used.has(index) && face.includes(row[i]) && face.includes(row[i + 1]));
      if (f < 0) break;
      used.add(f);
      const face = faces[f];
      const at = face.indexOf(row[i]);
      // the corner beside row[i] that is not row[i + 1] stands over it
      const over = face[(at + 1) % 4] === row[i + 1] ? face[(at + 3) % 4] : face[(at + 1) % 4];
      const overNext = face.find((v) => v !== row[i] && v !== row[i + 1] && v !== over);
      if (i === 0) next.push(over);
      next.push(overNext);
    }
    if (next.length !== row.length) break;
    rows.push(next);
    row = next;
  }
  return rows.map((list) => list.map((v) => points[v]));
}

/**
 * The lashes of both eyes, strand by strand, along MakeHuman's lash cards.
 * Answers the lines the lashes grow from (the lids' edges), which the skin is
 * darkened along.
 */
function lashes(points, joints, hair, size) {
  const random = seeded(11);
  const roots = [];
  const plain = (name) => base.groups.get(name).map((face) => face.map(([v]) => v));
  for (const side of ["l", "r"]) {
    const eye = joints.get(side === "l" ? "eye.L" : "eye.R");
    for (const [card, strands, length] of [
      [`helper-${side}-eyelashes-2`, 120, 1], // the upper lid's
      [`helper-${side}-eyelashes-1`, 64, 0.72], // the lower lid's
    ]) {
      const rows = cardRows(plain(card), points, eye);
      roots.push(rows[0]);
      const columns = rows[0].length - 1;
      for (let i = 0; i < strands; i++) {
        // fewer and shorter at the two corners of the eye
        const u = ((i + random()) / strands) * columns;
        const edge = Math.min(u, columns - u) / columns;
        if (random() > 0.35 + edge * 6) continue;
        const drift = (random() - 0.5) * 0.5;
        const through = rows.map((row, k) => {
          const at = Math.min(columns - 1e-6, Math.max(0, u + drift * (k / (rows.length - 1))));
          return row[Math.floor(at)].clone().lerp(row[Math.floor(at) + 1], at - Math.floor(at));
        });
        const until = length * (0.62 + 0.38 * random()) * (0.55 + 0.45 * Math.min(1, edge * 7));
        strand(hair, curve(through, 6, until), 0.00016 * size, 0.55 + 0.3 * random());
      }
    }
  }
  return roots;
}

/** How a brow lies on the face of each sex: metres from the middle of the eye, out (x) and up (y). */
const BROWS = {
  male: {
    line: [[-0.0185, 0.0118], [-0.0095, 0.0140], [0.0005, 0.0152], [0.0105, 0.0156], [0.0195, 0.0140], [0.0280, 0.0098]], // prettier-ignore
    width: [0.0050, 0.0048, 0.0043, 0.0036, 0.0025, 0.0010], // prettier-ignore
    strands: 620,
    thick: 0.00014,
  },
  female: {
    line: [[-0.0170, 0.0158], [-0.0085, 0.0186], [0.0010, 0.0208], [0.0110, 0.0220], [0.0200, 0.0200], [0.0272, 0.0152]], // prettier-ignore
    width: [0.0038, 0.0037, 0.0033, 0.0027, 0.0017, 0.0007], // prettier-ignore
    strands: 680,
    thick: 0.00012,
  },
};

/**
 * The brows, strand by strand, on the skin over each eye. Answers how much of
 * the brows' shade each vertex of the skin has (0..1): the skin is darkened
 * under them, so they read from far off, where the strands are too fine to see.
 */
function brows(sex, skin, cast, joints, hair, size) {
  const random = seeded(23);
  const { line, width, strands, thick } = BROWS[sex];
  const spans = line.length - 1;
  /** The brow's middle line and its half width at t (0: by the nose, 1: its tail), for the eye at +x. */
  const middle = (t) => {
    const at = Math.min(spans - 1e-6, Math.max(0, t * spans));
    const i = Math.floor(at);
    const f = at - i;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => line[Math.min(spans, Math.max(0, i + d))]);
    const spline = (c) =>
      (p0[c] * (-f + 2 * f * f - f ** 3) + p1[c] * (2 - 5 * f * f + 3 * f ** 3) + p2[c] * (f + 4 * f * f - 3 * f ** 3) + p3[c] * (-f * f + f ** 3)) / 2;
    return { x: spline(0) * size, y: spline(1) * size, half: (width[i] + (width[i + 1] - width[i]) * f) * size };
  };
  /** The skin straight behind a place on the face, seen from the front. */
  const onSkin = (x, y, lift) => {
    const hit = cast(x, y, 1, 0, 0, -1, 2);
    if (!hit) return null;
    const [a, b, c] = skin.triangles[hit.triangle];
    const normal = new Vector3()
      .addScaledVector(skin.normals[a], 1 - hit.u - hit.v)
      .addScaledVector(skin.normals[b], hit.u)
      .addScaledVector(skin.normals[c], hit.v)
      .normalize();
    return new Vector3(x, y, 1 - hit.t).addScaledVector(normal, lift);
  };
  const shade = new Float32Array(skin.points.length);
  for (const sign of [1, -1]) {
    const eye = joints.get(sign > 0 ? "eye.L" : "eye.R");
    for (let i = 0; i < strands; i++) {
      const t = random();
      const { x, y, half } = middle(t);
      const ahead = middle(t + 0.02);
      const slope = Math.atan2(ahead.y - y, ahead.x - x);
      // where in the brow's width the strand grows (more of them near its middle line)
      const off = random() + random() - 1;
      // hairs by the nose grow up, then lie over outwards; the upper ones lean down to the middle line, the lower ones up
      const lean = slope + (1.25 * (1 - t) ** 2.4 + 0.12) - off * 0.5 + (random() - 0.5) * 0.3;
      const length = (0.0085 - 0.003 * t) * (0.7 + 0.5 * random()) * size;
      const rootX = x - Math.sin(slope) * off * half;
      const rootY = y + Math.cos(slope) * off * half;
      const path = [0, 0.5, 1].map((far) =>
        onSkin(eye.x + sign * (rootX + Math.cos(lean) * length * far), eye.y + rootY + Math.sin(lean) * length * far, (-0.0002 + far * 0.001) * size),
      );
      if (path.some((point) => !point)) continue;
      strand(hair, curve(path, 4), thick * size, 0.6 + 0.4 * random());
    }
    // the shade under the brow
    skin.points.forEach((point, v) => {
      if (point.z < eye.z - 0.03 || Math.abs(point.y - eye.y - 0.02 * size) > 0.03 || Math.abs(point.x - eye.x) > 0.05) return;
      let best = 0;
      for (let k = 0; k <= 40; k++) {
        const { x, y, half } = middle(k / 40);
        const far = Math.hypot(point.x - eye.x - sign * x, point.y - eye.y - y);
        best = Math.max(best, 1 - smoothstep(half * 0.55, half * 1.25, far));
      }
      shade[v] = Math.max(shade[v], best);
    });
  }
  return shade;
}

// ----- the hair of the head -----

/**
 * Where the hair of the head begins, for each sex: the hairline's height over
 * the eyes (metres, on the man's scale) at each angle around the head, from
 * the middle of the forehead (0) past the temple, the ear (about 95) and the
 * back of the neck (180).
 */
const HAIR = {
  male: {
    line: [[0, 0.068], [20, 0.07], [38, 0.074], [52, 0.06], [62, 0.04], [70, 0.014], [77, -0.01], [83, -0.01], [87, 0.02], [100, 0.022], [108, 0.014], [114, -0.014], [125, -0.04], [140, -0.058], [160, -0.07], [180, -0.074]], // prettier-ignore
    strands: 20000,
  },
  female: {
    line: [[0, 0.066], [25, 0.064], [45, 0.056], [58, 0.042], [68, 0.028], [80, 0.022], [88, 0.022], [100, 0.023], [108, 0.015], [114, -0.01], [125, -0.034], [140, -0.05], [160, -0.06], [180, -0.064]], // prettier-ignore
    strands: 7000,
  },
};

/** The scalp of a figure: how much of the hair's ground a place on the skin is (0: bare skin, 1: well inside the hairline). */
function scalpOf(sex, joints, size) {
  const eye = joints.get("eye.L");
  const axis = eye.z - 0.078 * size; // the head's middle, front to back
  const { line } = HAIR[sex];
  const lineAt = (degrees) => {
    let i = 1;
    while (i < line.length - 1 && line[i][0] < degrees) i++;
    const [[a, low], [b, high]] = [line[i - 1], line[i]];
    return low + (high - low) * Math.min(1, Math.max(0, (degrees - a) / (b - a)));
  };
  /** How far over the hairline a place is, in metres on the man's scale (under it: less than 0). */
  const depth = (point) => {
    const height = (point.y - eye.y) / size;
    if (height < -0.1 || Math.abs(point.x) > 0.12) return -1;
    return height - lineAt((Math.atan2(Math.abs(point.x), point.z - axis) * 180) / Math.PI);
  };
  const weight = (point) => smoothstep(0, 0.007, depth(point));
  return { weight, depth, axis, eye };
}

/**
 * Places on the scalp for hairs to grow from: about `count` of them, each with
 * the skin's normal there. `ground` says, vertex by vertex, how thickly they
 * grow (0: none).
 */
function rootsOn(skin, ground, count, random) {
  const [ab, ac, cross] = [new Vector3(), new Vector3(), new Vector3()];
  const mine = [];
  let total = 0;
  skin.triangles.forEach(([a, b, c]) => {
    const share = (ground[a] + ground[b] + ground[c]) / 3;
    if (share <= 0) return;
    const area = cross.crossVectors(ab.subVectors(skin.points[b], skin.points[a]), ac.subVectors(skin.points[c], skin.points[a])).length() / 2;
    mine.push([a, b, c, area * share]);
    total += area * share;
  });
  const roots = [];
  for (const [a, b, c, share] of mine) {
    const expected = (count * share) / total;
    for (let n = Math.floor(expected) + (random() < expected % 1 ? 1 : 0); n > 0; n--) {
      let [u, v] = [random(), random()];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      roots.push({
        point: new Vector3().addScaledVector(skin.points[a], 1 - u - v).addScaledVector(skin.points[b], u).addScaledVector(skin.points[c], v),
        normal: new Vector3().addScaledVector(skin.normals[a], 1 - u - v).addScaledVector(skin.normals[b], u).addScaledVector(skin.normals[c], v).normalize(),
      });
    }
  }
  return roots;
}

/**
 * The man's hair: cut short, longer on top than at the sides and the nape. It
 * grows away from the crown at the back of the top of the head, so it lies
 * forwards on top and down at the sides.
 */
function shortHair(skin, ground, scalp, hair, size) {
  const random = seeded(31);
  const crown = new Vector3(0.012 * size, scalp.eye.y + 0.1 * size, scalp.axis - 0.05 * size);
  const [flow, side] = [new Vector3(), new Vector3()];
  // thinner at the hairline
  const thick = ground.map((share) => share * share);
  for (const { point, normal } of rootsOn(skin, thick, HAIR.male.strands, random)) {
    flow.subVectors(point, crown);
    flow.x += 0.02 * size; // combed a little to one side
    flow.addScaledVector(normal, -flow.dot(normal)).normalize();
    flow.applyAxisAngle(normal, (random() - 0.5) * 0.9);
    side.crossVectors(normal, flow);
    const height = (point.y - scalp.eye.y) / size;
    const top = smoothstep(0.03, 0.085, height);
    const length = (0.006 + 0.017 * top) * (0.7 + 0.6 * random()) * size;
    const lift = (0.15 + 0.5 * random()) * (0.55 + 0.6 * top);
    const curl = (random() - 0.5) * 16;
    const path = [0, 1, 2, 3].map((k) => {
      const far = (length * k) / 3;
      return point
        .clone()
        .addScaledVector(flow, far * Math.cos(lift))
        // the scalp curves away under a hair: the hair bends with it
        .addScaledVector(normal, far * Math.sin(lift) - (far * far) / (0.17 * size))
        .addScaledVector(side, far * far * curl);
    });
    strand(hair, path, (0.00025 + 0.00013 * random() + 0.00011 * top) * size, 0.5 + 0.5 * random());
  }
}

/**
 * The woman's hair: drawn back over the head and tied in a bun behind it,
 * which leaves the ears, the neck and the back bare. Every hair runs over the
 * scalp from its root to the bun; the bun is hair wound round a knot.
 * Answers the knot: a plain ball inside the bun, so the head is not seen through it.
 */
function tiedHair(skin, cast, ground, scalp, hair, size) {
  const random = seeded(37);
  const RINGS = 14;
  /** the skin and its normal under a place near the head, looked for along `inwards` */
  const onSkin = (place, inwards) => {
    const hit = cast(place.x - inwards.x * 0.02, place.y - inwards.y * 0.02, place.z - inwards.z * 0.02, inwards.x, inwards.y, inwards.z, 0.06);
    if (!hit) return null;
    const [a, b, c] = skin.triangles[hit.triangle];
    return {
      point: new Vector3()
        .addScaledVector(skin.points[a], 1 - hit.u - hit.v)
        .addScaledVector(skin.points[b], hit.u)
        .addScaledVector(skin.points[c], hit.v),
      normal: new Vector3()
        .addScaledVector(skin.normals[a], 1 - hit.u - hit.v)
        .addScaledVector(skin.normals[b], hit.u)
        .addScaledVector(skin.normals[c], hit.v)
        .normalize(),
    };
  };
  // where the bun sits: on the back of the head, a little over the eyes' height
  const seat = onSkin(new Vector3(0, scalp.eye.y + 0.036 * size, scalp.axis - 0.1 * size), new Vector3(0, 0, 1));
  if (!seat) throw new Error("hair: the back of the head was not found");
  const out = seat.normal.clone();
  const knot = seat.point.clone().addScaledVector(out, 0.022 * size);

  const [to, flow, inwards] = [new Vector3(), new Vector3(), new Vector3()];
  // what is seen of hair drawn back is mostly the hair of the hairline, lying over the rest: most strands grow there
  const thick = skin.points.map((point, v) => (ground[v] > 0 ? ground[v] ** 0.6 * (1 + 3.5 * (1 - smoothstep(0.004, 0.03, scalp.depth(point)))) : 0));
  for (const root of rootsOn(skin, thick, HAIR.female.strands, random)) {
    const lift = (0.0005 + 0.0024 * random()) * size;
    const fine = 0.5 + 0.5 * smoothstep(0.003, 0.02, scalp.depth(root.point));
    let { point, normal } = root;
    const path = [point.clone().addScaledVector(normal, -0.0003 * size)];
    for (let step = 0; step < 110; step++) {
      to.subVectors(seat.point, point);
      if (to.length() < 0.02 * size) break;
      flow.copy(to).addScaledVector(normal, -to.dot(normal)).normalize();
      const next = point.clone().addScaledVector(flow, 0.004 * size);
      // it stays on the scalp: over the ear, not across it
      for (let tries = 0; tries < 8 && scalp.weight(next) < 0.6; tries++) next.y += 0.0025 * size;
      const under = onSkin(next, inwards.copy(normal).negate());
      if (!under) break;
      ({ point, normal } = under);
      path.push(point.clone().addScaledVector(normal, lift * Math.min(1, path.length / 3) + 0.0000006 * path.length * path.length));
    }
    if (path.length < 3) continue;
    // its end goes into the bun
    path.push(path[path.length - 1].clone().lerp(knot, 0.45 + 0.3 * random()));
    strand(hair, curve(path, RINGS), (0.00042 + 0.00022 * random()) * fine * size, 0.45 + 0.55 * random());
  }

  // the bun: hair wound round the knot, each strand most of a turn at its own height and tilt
  const across = new Vector3(1, 0, 0).addScaledVector(out, -out.x).normalize();
  const up = new Vector3().crossVectors(out, across);
  const [wide, deep] = [0.034 * size, 0.027 * size];
  for (let i = 0; i < 520; i++) {
    const height = -0.55 + 1.5 * random(); // radians over the bun's widest ring
    const drift = (random() - 0.5) * 0.7;
    const start = random() * Math.PI * 2;
    const turn = (3.2 + 2.6 * random()) * (random() < 0.5 ? 1 : -1);
    const swell = 0.94 + 0.1 * random();
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, random() - 0.5, 0).normalize(), (random() - 0.5) * 0.9);
    const path = Array.from({ length: RINGS }, (_, k) => {
      const far = k / (RINGS - 1);
      const angle = start + turn * far;
      const lat = Math.min(1.45, Math.max(-0.7, height + drift * (far - 0.5)));
      const local = new Vector3(Math.cos(lat) * Math.cos(angle), Math.cos(lat) * Math.sin(angle), Math.sin(lat)).applyQuaternion(tilt);
      return knot
        .clone()
        .addScaledVector(across, local.x * wide * swell)
        .addScaledVector(up, local.y * wide * swell)
        .addScaledVector(out, local.z * deep * swell);
    });
    strand(hair, path, (0.00045 + 0.00025 * random()) * size, 0.45 + 0.55 * random());
  }

  // the knot inside
  const core = { points: [], normals: [], colors: [], triangles: [] };
  const [rows, columns] = [10, 18];
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c < columns; c++) {
      const lat = -Math.PI / 2 + (Math.PI * r) / rows;
      const angle = (Math.PI * 2 * c) / columns;
      const local = new Vector3(Math.cos(lat) * Math.cos(angle), Math.cos(lat) * Math.sin(angle), Math.sin(lat));
      const normal = new Vector3().addScaledVector(across, local.x).addScaledVector(up, local.y).addScaledVector(out, local.z).normalize();
      core.points.push(
        knot
          .clone()
          .addScaledVector(across, local.x * wide * 0.9)
          .addScaledVector(up, local.y * wide * 0.9)
          .addScaledVector(out, local.z * deep * 0.9),
      );
      core.normals.push(normal);
      core.colors.push([0.4, 0.4, 0.4]);
    }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const [a, b] = [r * columns + c, r * columns + ((c + 1) % columns)];
      core.triangles.push([a, b, a + columns], [b, b + columns, a + columns]);
    }
  return core;
}

// ----- 5. eyes -----

const eyeObj = readObj(read("high-poly.obj"));
/** How MakeHuman ties the eyes to the base mesh: every vertex to three of the base's, with an offset. */
const eyeFit = (() => {
  const lines = read("high-poly.mhclo").split("\n");
  const scales = {};
  const rows = [];
  let inVerts = false;
  for (const line of lines) {
    const words = line.trim().split(/\s+/);
    if (/^[xyz]_scale$/.test(words[0])) scales[words[0][0]] = { a: Number(words[1]), b: Number(words[2]), size: Number(words[3]) };
    else if (words[0] === "verts") inVerts = true;
    else if (inVerts && words.length === 9 && words.every((word) => !Number.isNaN(Number(word)))) rows.push(words.map(Number));
    else if (inVerts && words[0] && Number.isNaN(Number(words[0]))) inVerts = false;
  }
  if (rows.length !== eyeObj.points.length) throw new Error(`eyes: ${rows.length} fitted vertices for ${eyeObj.points.length}`);
  return { scales, rows };
})();

/**
 * The eyes on a shaped head: the balls (drawn with MakeHuman's eye picture)
 * and the clear shells over them (the corneas, which catch the light).
 */
function eyes(points) {
  const scale = {};
  for (const axis of ["x", "y", "z"]) {
    const { a, b, size } = eyeFit.scales[axis];
    scale[axis] = Math.abs(points[a][axis] - points[b][axis]) / size;
  }
  const fitted = eyeFit.rows.map(([a, b, c, wa, wb, wc, dx, dy, dz]) =>
    new Vector3()
      .addScaledVector(points[a], wa)
      .addScaledVector(points[b], wb)
      .addScaledVector(points[c], wc)
      .add(new Vector3(dx * scale.x, dy * scale.y, dz * scale.z)),
  );
  const faces = eyeObj.groups.get("");
  // the shells are the parts drawn from the corner of the picture
  const isShell = (face) => face.every(([, t]) => eyeObj.uvs[t][0] > 0.85 && eyeObj.uvs[t][1] < 0.15);
  const triangles = faces.flatMap((face) => (face.length === 4 ? [[face[0], face[1], face[2]], [face[0], face[2], face[3]]] : [face])); // prettier-ignore
  const normals = normalsOf(
    fitted,
    triangles.map((triangle) => triangle.map(([v]) => v)),
  );
  const part = (keep, withUv) => {
    const mesh = { points: [], normals: [], uvs: withUv ? [] : null, triangles: [] };
    const known = new Map();
    for (const triangle of triangles) {
      if (isShell(triangle) !== keep) continue;
      mesh.triangles.push(
        triangle.map(([v, t]) => {
          const key = withUv ? `${v}/${t}` : `${v}`;
          if (!known.has(key)) {
            known.set(key, mesh.points.length);
            mesh.points.push(fitted[v]);
            mesh.normals.push(normals[v]);
            if (withUv) mesh.uvs.push(eyeObj.uvs[t]);
          }
          return known.get(key);
        }),
      );
    }
    return mesh;
  };
  return { balls: part(false, true), shells: part(true, false) };
}

// ----- build -----

/** The scale from MakeHuman's decimetres to the figure's metres: set by the man, kept for the woman. */
const scale = (() => {
  const points = shape("male");
  pose(points);
  let [low, high] = [Infinity, -Infinity];
  for (let v = 0; v < BODY_VERTICES; v++) {
    low = Math.min(low, points[v].y);
    high = Math.max(high, points[v].y);
  }
  return HEIGHT / (high - low);
})();

/** A figure's skin, shaped, posed, stood and rounded: what `build` goes on from. */
function stand(sex) {
  const points = shape(sex);
  const joints = pose(points);

  // stood: metres, feet on the floor, the spine on the axis
  let [low, high] = [Infinity, -Infinity];
  for (let v = 0; v < BODY_VERTICES; v++) {
    low = Math.min(low, points[v].y);
    high = Math.max(high, points[v].y);
  }
  const axis = (joints.get("spine05").z + joints.get("neck01").z) / 2;
  const settle = (point) => point.set(point.x * scale, (point.y - low) * scale, (point.z - axis) * scale);
  points.forEach(settle);
  joints.forEach(settle);

  const height = (high - low) * scale;
  const size = height / HEIGHT;

  neutral(points, size);
  soften(points, size);
  // the body's own vertices come first in the rounded skin, in the same order for both figures
  const round = subdivide(points.slice(0, BODY_VERTICES), BODY, [Array.from(LIPS), ...FOLLOW]);
  return { points, joints, height, size, round };
}

function build(sex) {
  const { points, joints, height, size, round } = stand(sex);
  const triangles = triangulate(round.points, round.quads);
  const skin = { points: round.points, normals: normalsOf(round.points, triangles), triangles };
  const cast = caster(skin.points, skin.triangles);

  const { balls, shells } = eyes(points);
  const lash = { strands: [] };
  const brow = { strands: [] };
  const hair = { strands: [] };
  const lids = lashes(points, joints, lash, size);
  const browShade = brows(sex, skin, cast, joints, brow, size);
  const scalp = scalpOf(sex, joints, size);
  const ground = skin.points.map((point) => scalp.weight(point));
  const knot = sex === "male" ? (shortHair(skin, ground, scalp, hair, size), null) : tiedHair(skin, cast, ground, scalp, hair, size);

  // the skin's colours: what it is multiplied by, vertex by vertex
  const open = evened(openness(cast, skin.points, skin.normals, QUICK ? { rays: 10 } : {}), skin.triangles);
  // places on the face the colours go by: the middle of the mouth's slit, the tip of the nose, the chin
  const [mouth, nose, chin] = [skin.points[474], skin.points[297], skin.points[5162]];
  const eyeY = joints.get("eye.L").y;
  const bell = (far, reach) => Math.exp(-((far / reach) ** 2));
  const lips = round.values[0];
  /** how near a lid's edge a place is (1: on it) */
  const lidLine = (point) => {
    let best = Infinity;
    for (const row of lids) {
      if (Math.abs(point.x - row[0].x) > 0.05 || Math.abs(point.y - row[0].y) > 0.03) continue;
      for (let i = 0; i + 1 < row.length; i++) {
        const along = row[i + 1].clone().sub(row[i]);
        const t = Math.min(1, Math.max(0, point.clone().sub(row[i]).dot(along) / along.lengthSq()));
        best = Math.min(best, point.distanceTo(row[i].clone().addScaledVector(along, t)));
      }
    }
    return 1 - smoothstep(0.0004 * size, 0.0016 * size, best);
  };
  skin.colors = skin.points.map((point, v) => {
    // shut-in skin is darker and redder: light that goes into skin comes out red
    const light = Math.min(1, open[v] * 1.04);
    const colour = [light ** 0.8, light ** 1.25, light ** 1.45];
    const mix = (to, amount) => colour.forEach((value, c) => (colour[c] = value * (1 + (to[c] - 1) * amount)));
    if (point.y > mouth.y - 0.09 * size) {
      // the face: blood near the skin on the cheeks, the nose and the ears, the chin a little
      const cheek = bell(Math.hypot(Math.abs(point.x) - 0.043 * size, point.y - (eyeY - 0.04 * size)), 0.024 * size) * smoothstep(0.02, 0.07, point.z - scalp.axis);
      const tip = bell(point.distanceTo(nose), 0.016 * size);
      const ear = smoothstep(0.074 * size, 0.084 * size, Math.abs(point.x)) * (1 - smoothstep(0.02, 0.05, Math.abs(point.y - (eyeY - 0.015 * size))));
      const jut = bell(point.distanceTo(chin), 0.02 * size);
      mix([1.02, 0.86, 0.84], Math.min(1, cheek * 0.55 + tip * 0.6 + ear * 0.7 + jut * 0.3));
      if (sex === "male") {
        // a shaved beard still shows through the skin: the jaw, the chin and over the lip
        const front = smoothstep(-0.03, 0.02, point.z - scalp.axis);
        const band = smoothstep(mouth.y + 0.03 * size, mouth.y + 0.008 * size, point.y) * smoothstep(chin.y - 0.05 * size, chin.y - 0.025 * size, point.y);
        const lipOver = (1 - smoothstep(0.02 * size, 0.034 * size, Math.abs(point.x))) * smoothstep(nose.y - 0.012 * size, nose.y - 0.02 * size, point.y) * smoothstep(mouth.y, mouth.y + 0.006 * size, point.y);
        mix([0.78, 0.8, 0.82], Math.min(1, band * front * 0.75 + lipOver * 0.6) * (1 - lips[v]) * 0.42);
      }
      mix([0.86, 0.5, 0.5], lips[v]);
      mix([0.42, 0.33, 0.3], browShade[v] * 0.5);
      mix([0.3, 0.22, 0.2], lidLine(point) * 0.8);
      // under the hair the skin is in its shade
      mix(sex === "male" ? [0.17, 0.14, 0.13] : [0.2, 0.17, 0.16], ground[v] * (sex === "male" ? 0.6 + 0.38 * smoothstep(0.03, 0.08, (point.y - eyeY) / size) : 0.95));
    }
    return colour;
  });
  // the eyes are shaded by the lids around them
  const eyeOpen = openness(cast, balls.points, balls.normals, { reach: 0.03, rays: 48 });
  balls.colors = eyeOpen.map((value) => {
    const light = 0.35 + 0.65 * Math.min(1, value * 1.15) ** 1.3;
    return [light, light, light];
  });

  // the pain map's zones, cut last: the vertices the cuts make take their colours from their neighbours
  skin.zones = zonesOf(skin, round.values.slice(1), joints, size);

  const at = (bone) => joints.get(bone).toArray().map((n) => Math.round(n * 1e4) / 1e4); // prettier-ignore
  const place = (point) => point.toArray().map((n) => Math.round(n * 1e4) / 1e4);
  return {
    sex,
    height,
    meshes: [
      { name: "skin", ...skin },
      { name: "eyes", ...balls },
      { name: "corneas", ...shells },
      { name: "lashes", kind: "strands", ...lash },
      { name: "brows", kind: "strands", ...brow },
      { name: "hair", kind: "strands", ...hair },
      ...(knot ? [{ name: "knot", ...knot }] : []),
    ],
    marks: {
      head: at("head"),
      neck: at("neck01"),
      eyeL: at("eye.L"),
      eyeR: at("eye.R"),
      shoulderL: at("upperarm01.L"),
      elbowL: at("lowerarm01.L"),
      wristL: at("wrist.L"),
      hipL: at("upperleg01.L"),
      kneeL: at("lowerleg01.L"),
      ankleL: at("foot.L"),
      nose: place(nose),
      mouth: place(mouth),
      chin: place(chin),
    },
  };
}

// ----- write -----

function write(figure) {
  const pad = (bytes) => bytes + ((4 - (bytes % 4)) % 4);
  const round = (value) => Math.round(value * 1e5) / 1e5;
  const blocks = [];
  /** The points' places as 16-bit numbers across the box they fit in; answers the box. */
  const placed = (points) => {
    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const point of points) {
      min.min(point);
      max.max(point);
    }
    const places = Buffer.alloc(pad(points.length * 6));
    points.forEach((point, v) => ["x", "y", "z"].forEach((key, c) => places.writeUInt16LE(Math.round(((point[key] - min[key]) / (max[key] - min[key] || 1)) * 65535), v * 6 + c * 2))); // prettier-ignore
    blocks.push(places);
    return { min: min.toArray().map(round), max: max.toArray().map(round) };
  };
  const meshes = figure.meshes.map((mesh) => {
    if (mesh.kind === "strands") {
      const box = placed(mesh.strands.flatMap((one) => one.path));
      const radii = Buffer.alloc(pad(mesh.strands.length * 2));
      const shades = Buffer.alloc(pad(mesh.strands.length));
      mesh.strands.forEach((one, i) => {
        radii.writeUInt16LE(Math.min(65535, Math.round(one.radius * 1e6)), i * 2);
        shades.writeUInt8(Math.round(Math.min(1, Math.max(0, one.shade)) * 255), i);
      });
      blocks.push(radii, shades);
      return { name: mesh.name, kind: "strands", strands: mesh.strands.length, rings: mesh.rings, ...box };
    }
    const count = mesh.points.length;
    const box = placed(mesh.points);
    const has = [];
    // the skin's normals are worked out where it is read: they follow from its shape (and its `cuts`)
    if (!mesh.zones) {
      has.push("normal");
      const facing = Buffer.alloc(pad(count * 3));
      mesh.normals.forEach((normal, v) => ["x", "y", "z"].forEach((key, c) => facing.writeInt8(Math.round(normal[key] * 127), v * 3 + c)));
      blocks.push(facing);
    }
    if (mesh.colors) {
      has.push("color");
      const colours = Buffer.alloc(pad(count * 3));
      mesh.colors.forEach((colour, v) => colour.forEach((value, c) => colours.writeUInt8(Math.round(Math.min(1, Math.max(0, value)) * 255), v * 3 + c)));
      blocks.push(colours);
    }
    if (mesh.uvs) {
      has.push("uv");
      const uvs = Buffer.alloc(pad(count * 4));
      mesh.uvs.forEach(([u, v], i) => {
        uvs.writeUInt16LE(Math.round(Math.min(1, Math.max(0, u)) * 65535), i * 4);
        uvs.writeUInt16LE(Math.round(Math.min(1, Math.max(0, v)) * 65535), i * 4 + 2);
      });
      blocks.push(uvs);
    }
    const corners = (mesh.zones ? mesh.zones.flatMap((zone) => zone.triangles) : mesh.triangles).flat();
    const wide = count > 65536;
    const index = Buffer.alloc(pad(corners.length * (wide ? 4 : 2)));
    corners.forEach((corner, i) => (wide ? index.writeUInt32LE(corner, i * 4) : index.writeUInt16LE(corner, i * 2)));
    blocks.push(index);
    if (mesh.cuts) {
      // the vertices the zones' borders made (the skin's last ones): which two each lies between, and how far along
      const between = Buffer.alloc(mesh.cuts.length * 8);
      const along = Buffer.alloc(mesh.cuts.length * 4);
      mesh.cuts.forEach(([from, to, t], i) => {
        between.writeUInt32LE(from, i * 8);
        between.writeUInt32LE(to, i * 8 + 4);
        along.writeFloatLE(t, i * 4);
      });
      blocks.push(between, along);
    }
    return {
      name: mesh.name,
      vertices: count,
      corners: corners.length,
      index: wide ? 32 : 16,
      has,
      ...(mesh.zones ? { zones: mesh.zones.map((zone) => ({ id: zone.id, corners: zone.triangles.length * 3 })) } : {}),
      ...(mesh.cuts ? { cuts: mesh.cuts.length } : {}),
      ...(mesh.zones ? { own: BODY_VERTICES } : {}),
      ...box,
    };
  });
  let header = JSON.stringify({ sex: figure.sex, height: round(figure.height), marks: figure.marks, meshes });
  header += " ".repeat((4 - (Buffer.byteLength(header) % 4)) % 4);
  const length = Buffer.alloc(4);
  length.writeUInt32LE(Buffer.byteLength(header));
  const file = Buffer.concat([length, Buffer.from(header), ...blocks]);
  mkdirSync(TARGET, { recursive: true });
  writeFileSync(join(TARGET, `figure-${figure.sex}.bin`), file);
  console.log(
    `${figure.sex}: ${figure.height.toFixed(3)} m, ${Math.round(file.length / 1024)} KB;`,
    meshes.map((mesh) => (mesh.kind === "strands" ? `${mesh.name} ${mesh.strands} strands` : `${mesh.name} ${mesh.vertices} vertices, ${mesh.corners / 3} triangles`)).join("; "),
  );
  const skin = figure.meshes[0];
  console.log("  zones", skin.zones.map((zone) => `${zone.id} ${zone.triangles.length}`).join(", "));
  console.log("  marks", JSON.stringify(figure.marks));
}

for (const sex of ["male", "female"]) if (!ONLY || ONLY === sex) write(build(sex));

// the picture the eyes are drawn with: MakeHuman's, made small (`sharp` comes with Next.js)
await sharp(join(SOURCE, "brown_eye.png"))
  .resize(512, 512)
  // MakeHuman's brown is a red one: turned towards hazel and calmed
  .modulate({ hue: 18, saturation: 0.72, brightness: 0.96 })
  .webp({ quality: 88 })
  .toFile(join(TARGET, "eye.webp"));
