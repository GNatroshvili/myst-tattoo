import type { PainLevel } from "./pain-map";

/**
 * The piercing map (app/[lang]/piercing-map): the placements marked on the 3D
 * figure, zone by zone. The zones are the piercing page's own (the ear, the
 * face, the body, dermal and surface piercings), all but the intimate ones,
 * which the map leaves out. The names, the notes and the healing times are in
 * the dictionaries (`piercingMap.zones`, `piercingMap.points`), under the
 * same ids.
 *
 * The zones and the places of the piercing page come from the admin panel;
 * these are written here, because each needs a spot on the figure. A place
 * added in the admin panel shows on the map once it is given one here.
 *
 * A mark is put on the skin where a line meets it
 * (components/PiercingFigure.tsx):
 * - "front": a line into the front of the figure at [x, y];
 * - "back": a line into its back at [x, y];
 * - "side": a line into its left side at [y, z].
 * So a mark stays on the skin however the figure's shape is adjusted.
 *
 * In the ear and the face the numbers are the head's own measure
 * (components/three/face.ts: 0 in the middle of the head, 1 at its crown, -1
 * at the chin, about 0.75 at an ear, 0.9 at the tip of the nose), the same the
 * nose, the lips and the ears are built in. Elsewhere they are metres on the
 * figure, which is 1.8 tall and stands on 0. Its left is +x and it faces +z.
 *
 * A piercing with two ends has two marks, and `bar` draws the jewelry between
 * them. `yaw` is how far the figure is turned to show the piercing when it is
 * picked from the list. `level` is how much it tends to hurt, on the pain
 * map's scale of 1 to 5.
 *
 * Prices are not here: they are set in the admin panel and listed on the
 * piercing page, which the map links to.
 */
export const piercingZones = ["ear", "face", "body", "dermal"] as const;
export type PiercingZoneId = (typeof piercingZones)[number];

type Spot = readonly [number, number];

const EAR = -1.45;

export const piercingPoints = [
  { id: "lobe", zone: "ear", level: 1, from: "side", at: [[-0.37, 0]], yaw: EAR },
  { id: "transverseLobe", zone: "ear", level: 2, from: "side", at: [[-0.43, -0.05]], yaw: EAR },
  { id: "helix", zone: "ear", level: 3, from: "side", at: [[0.045, -0.16]], yaw: EAR },
  { id: "forwardHelix", zone: "ear", level: 3, from: "side", at: [[-0.01, 0.095]], yaw: EAR },
  { id: "hiddenHelix", zone: "ear", level: 3, from: "side", at: [[0.035, -0.05]], yaw: EAR },
  { id: "flat", zone: "ear", level: 3, from: "side", at: [[-0.03, -0.125]], yaw: EAR },
  { id: "rook", zone: "ear", level: 4, from: "side", at: [[-0.07, 0]], yaw: EAR },
  { id: "snug", zone: "ear", level: 4, from: "side", at: [[-0.16, -0.165]], yaw: EAR },
  { id: "conch", zone: "ear", level: 4, from: "side", at: [[-0.17, -0.06]], yaw: EAR },
  { id: "tragus", zone: "ear", level: 3, from: "side", at: [[-0.17, 0.125]], yaw: EAR },
  { id: "antitragus", zone: "ear", level: 4, from: "side", at: [[-0.3, -0.085]], yaw: EAR },
  { id: "industrial", zone: "ear", level: 4, from: "side", at: [[0.07, 0.035], [-0.06, -0.21]], bar: true, yaw: EAR }, // prettier-ignore
  { id: "orbital", zone: "ear", level: 3, from: "side", at: [[-0.25, -0.2]], yaw: EAR },

  { id: "eyebrow", zone: "face", level: 2, from: "front", at: [[0.42, 0.1]], yaw: -0.35 },
  { id: "bridge", zone: "face", level: 3, from: "front", at: [[0, -0.08]], yaw: 0 },
  { id: "nostril", zone: "face", level: 3, from: "front", at: [[0.1, -0.42]], yaw: -0.45 },
  { id: "septum", zone: "face", level: 3, from: "front", at: [[0, -0.465]], yaw: 0 },
  { id: "medusa", zone: "face", level: 3, from: "front", at: [[0, -0.545]], yaw: 0 },
  { id: "monroe", zone: "face", level: 3, from: "front", at: [[0.17, -0.55]], yaw: -0.3 },
  { id: "lip", zone: "face", level: 2, from: "front", at: [[0.115, -0.66]], yaw: -0.25 },
  { id: "verticalLabret", zone: "face", level: 3, from: "front", at: [[0, -0.71]], yaw: 0 },
  { id: "tongue", zone: "face", level: 3, from: "front", at: [[0, -0.63]], yaw: 0 },

  { id: "navel", zone: "body", level: 3, from: "front", at: [[0, 1.085]], yaw: 0 },
  { id: "nipple", zone: "body", level: 4, from: "front", at: [[0.09, 1.315], [-0.09, 1.315]], yaw: 0 }, // prettier-ignore

  { id: "dermal", zone: "dermal", level: 3, from: "front", at: [[0.075, 1.425]], yaw: 0 },
  { id: "surface", zone: "dermal", level: 3, from: "front", at: [[-0.06, 1.44], [-0.092, 1.446]], bar: true, yaw: 0 }, // prettier-ignore
] as const satisfies readonly {
  id: string;
  zone: PiercingZoneId;
  level: PainLevel;
  from: "front" | "back" | "side";
  at: readonly Spot[];
  bar?: boolean;
  yaw: number;
}[];

export type PiercingPoint = (typeof piercingPoints)[number];
export type PiercingPointId = PiercingPoint["id"];
