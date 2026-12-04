import type { Locale } from "./i18n/config";
import type { Dictionary } from "./i18n/dictionaries/en";
import { localized, type Piercing } from "./types";

/** A piercing's places in one line, "Helix / Lobe"; "" when it has none. */
export function piercingPlaces(piercing: Piercing, lang: Locale) {
  return piercing.places.map((place) => localized(place.name, lang)).join(" / ");
}

/** The zones a piercing's places are in, each once, in one line: "Ear / Face". */
export function piercingZones(piercing: Piercing, lang: Locale) {
  const zones = new Map<string, string>();
  for (const { zone } of piercing.places) if (zone) zones.set(zone.id, localized(zone.name, lang));
  return [...zones.values()].join(" / ");
}

/** Whether a piercing sits in the zone with this id; "all" matches every piercing. */
export const inZone = (piercing: Piercing, zoneId: string) =>
  zoneId === "all" || piercing.places.some((place) => place.zone?.id === zoneId);

/** What a piercing's photo shows, in words: "Nose piercing by Nino". */
export function piercingAlt(piercing: Piercing, t: Dictionary["piercing"], lang: Locale) {
  const artist = piercing.artist ? localized(piercing.artist.nickname, lang) : "";
  // its places can be gone from under an old photo: then it is simply a piercing
  const place = piercingPlaces(piercing, lang);
  if (!place) return artist ? t.photoAltPlainBy.replace("{artist}", artist) : t.photoAltPlain;
  return artist
    ? t.photoAltBy.replace("{place}", place).replace("{artist}", artist)
    : t.photoAlt.replace("{place}", place);
}
