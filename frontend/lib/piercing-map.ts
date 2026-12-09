import type { FigureSex } from "./figure-sex";
import type { Locale } from "./i18n/config";
import { asPainLevel, type PainLevel } from "./pain-map";
import { localized, type FigureMarks, type PiercingMark, type PiercingZone } from "./types";

/**
 * The piercing map (app/[lang]/piercing-map): the placements marked on the 3D
 * figure, zone by zone.
 *
 * Everything on it comes from the admin panel. The zones and the places are
 * the piercing price list's own; a place is on the map once it has been given
 * a mark on a figure there (with its healing time, pain level and text), and
 * a zone is on the map once one of its places is. A zone that is to stay off
 * the map is simply given no marks.
 *
 * There are two figures, the man and the woman, and a place is marked on each
 * of them by itself: a figure shows the places marked on it. A mark is a
 * point on a figure's skin and the side it is seen from (lib/types.ts,
 * `PiercingMark`). A piercing with two ends has two marks, and `bar` draws
 * the jewelry between them. The camera's place for a zone is worked out here
 * from the zone's marks, so it needs no setting of its own.
 */
export type MapPlace = {
  id: string;
  name: string;
  /** as the visitor reads it: "80 ₾" */
  price: string;
  healing: string;
  text: string;
  level: PainLevel;
  /** where it sits on each figure; none on a figure it is not marked on */
  marks: FigureMarks;
  bar: boolean;
};
export type MapZone = { id: string; name: string; places: MapPlace[] };

/** The zones and places that are on the map, in `lang`, out of the price list's. */
export function mapZones(zones: PiercingZone[], lang: Locale): MapZone[] {
  return zones
    .map((zone) => ({
      id: zone.id,
      name: localized(zone.name, lang),
      places: zone.places
        .filter((place) => place.map.marks.male.length + place.map.marks.female.length > 0)
        .map((place) => ({
          id: place.id,
          name: localized(place.name, lang),
          price: place.price,
          healing: localized(place.map.healing, lang),
          text: localized(place.map.text, lang),
          level: asPainLevel(place.map.level),
          marks: place.map.marks,
          bar: place.map.bar,
        })),
    }))
    .filter((zone) => zone.places.length > 0);
}

/** The zones and places marked on one of the two figures. */
export function zonesOn(zones: MapZone[], sex: FigureSex): MapZone[] {
  return zones
    .map((zone) => ({ ...zone, places: zone.places.filter((place) => place.marks[sex].length > 0) }))
    .filter((zone) => zone.places.length > 0);
}

// ----- where the camera stands -----

/** The camera's angle of view, top to bottom, in degrees. */
export const PIERCING_FOV = 28;
/** In a box narrower than this (width to height) the camera steps back, so nothing is cut off at the sides. */
export const PIERCING_ASPECT = 0.75;
/** How much is seen, top to bottom, with the whole of the man's figure in the picture (metres); the woman's is as much smaller as she is. */
export const WHOLE_BODY = 2.1;

/**
 * A way of looking at the figure: it is turned by `yaw`, and the camera looks
 * at `height`, `aside` to the right of the figure's axis, at a part `span`
 * tall that stands `depth` in front of the axis.
 */
export type Frame = { yaw: number; height: number; aside: number; span: number; depth: number };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** How far the figure is turned to show these marks: the middle of the sides they are seen from. */
export function yawOf(marks: PiercingMark[]) {
  let x = 0;
  let z = 0;
  for (const mark of marks) {
    x += mark.nx;
    z += mark.nz;
  }
  // nothing to go by, or marks seen from opposite sides: the front
  return Math.hypot(x, z) < 0.05 ? 0 : -Math.atan2(x, z);
}

/**
 * The frame that shows these marks, the figure turned by `yaw`: close in on
 * marks that are close together (an ear), further back for marks far apart.
 * `size` is how tall the marks' figure is against the man's (1 for his own).
 */
export function frameOf(marks: PiercingMark[], yaw = yawOf(marks), size = 1): Frame {
  if (marks.length === 0) return { yaw: 0, height: 0.92 * size, aside: 0, span: WHOLE_BODY * size, depth: 0 };
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  let [left, right, low, high, depth] = [Infinity, -Infinity, Infinity, -Infinity, 0];
  for (const { x, y, z } of marks) {
    const across = x * cos + z * sin;
    left = Math.min(left, across);
    right = Math.max(right, across);
    low = Math.min(low, y);
    high = Math.max(high, y);
    depth += (z * cos - x * sin) / marks.length;
  }
  // a mark alone, or marks close together, are shown with what is around them:
  // a little of it on the head (above the chin), where the features are small; more on the body
  const least = (low > 1.566 * size ? 0.12 : 0.7) * size;
  return {
    yaw,
    height: (low + high) / 2,
    aside: (left + right) / 2,
    span: clamp(Math.max(high - low, (right - left) / PIERCING_ASPECT) * 2.5, least, WHOLE_BODY * size),
    depth,
  };
}

/** Where the camera stands for a frame (components/three/stage.ts). */
export const eyeOf = (frame: Frame) => ({
  height: frame.height,
  aside: frame.aside,
  distance: frame.span / (2 * Math.tan((PIERCING_FOV * Math.PI) / 360)) + frame.depth,
});

/** How large a mark is drawn (its radius, in metres) where `span` is seen top to bottom. */
export const markSize = (span: number) => clamp(span * 0.0115, 0.0017, 0.008);
