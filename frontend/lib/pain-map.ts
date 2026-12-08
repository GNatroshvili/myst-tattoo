/**
 * The pain map (app/[lang]/pain-map): the parts of the body a visitor can
 * pick on the 3D figure, and how much a tattoo there tends to hurt, from
 * 1 (mild) to 5 (intense). The names and the notes are in the dictionaries
 * (`painMap.zones`), under the same ids.
 *
 * The levels follow the usual tattoo pain charts: least where there is muscle
 * or fat under the skin, most where the skin lies on bone or is thin. They are
 * a guide, not a measurement, and the page says so.
 *
 * `faces` is the side of the body the zone is seen from: picked from the list
 * beside the figure, the figure turns that side to the visitor.
 */
export type PainLevel = 1 | 2 | 3 | 4 | 5;

export const painZones = [
  { id: "head", level: 5, faces: "front" },
  { id: "neck", level: 4, faces: "front" },
  { id: "shoulder", level: 1, faces: "front" },
  { id: "chest", level: 4, faces: "front" },
  { id: "ribs", level: 5, faces: "side" },
  { id: "stomach", level: 4, faces: "front" },
  { id: "upperBack", level: 2, faces: "back" },
  { id: "lowerBack", level: 3, faces: "back" },
  { id: "hip", level: 4, faces: "side" },
  { id: "upperArm", level: 2, faces: "front" },
  { id: "elbow", level: 5, faces: "back" },
  { id: "forearm", level: 2, faces: "front" },
  { id: "hand", level: 4, faces: "front" },
  { id: "thigh", level: 1, faces: "front" },
  { id: "knee", level: 5, faces: "front" },
  { id: "shin", level: 3, faces: "front" },
  { id: "foot", level: 5, faces: "front" },
] as const satisfies readonly { id: string; level: PainLevel; faces: "front" | "side" | "back" }[];

export type PainZone = (typeof painZones)[number];
export type PainZoneId = PainZone["id"];

/** The colour of each level, on the figure and in the legend: pale for mild, deep rose for intense. */
export const painColors: Record<PainLevel, string> = {
  1: "#dccbc2",
  2: "#dba99b",
  3: "#d37f84",
  4: "#c44f70",
  5: "#a82055",
};

export const painLevels: readonly PainLevel[] = [1, 2, 3, 4, 5];

/** The zones' names alone, out of the dictionary's `painMap.zones`: what the booking form and the try-on call them. */
export const zoneNames = (zones: Record<PainZoneId, { name: string }>) =>
  Object.fromEntries(painZones.map((zone) => [zone.id, zones[zone.id].name])) as Record<PainZoneId, string>;
