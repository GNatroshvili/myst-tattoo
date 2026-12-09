import { Piercing, inPlaces, placeIds } from "../models/Piercing.js";
import { FIGURES, HEALING_MAX, MAP_TEXT_MAX, MARKS_MAX, PiercingPlace } from "../models/PiercingPlace.js";
import { PiercingZone } from "../models/PiercingZone.js";
import { HttpError, badRequest, bilingual, flag, isId, notFound, text } from "../utils/http.js";
import * as serialize from "../utils/serialize.js";

/**
 * The piercing price list: zones ("Ear", "Face") and, inside each, places
 * with their prices ("Eyebrow", "Nose", "Lip"). Names and notes are kept in
 * both of the site's languages.
 */

const readZoneName = (value) => bilingual(value, { field: "Zone name", max: 40, required: true });

/** One mark from the request: six numbers, on or near the figure. */
function readMark(value) {
  const mark = {};
  for (const key of ["x", "y", "z", "nx", "ny", "nz"]) {
    const number = value?.[key];
    if (typeof number !== "number" || !Number.isFinite(number) || Math.abs(number) > 3) {
      throw badRequest("A mark needs a place on the figure", "bad_mark");
    }
    mark[key] = Math.round(number * 1e5) / 1e5;
  }
  return mark;
}

/** A place's marks on one figure, from the request: none, one or two. */
function readMarks(value) {
  const marks = value ?? [];
  if (!Array.isArray(marks) || marks.length > MARKS_MAX) {
    throw badRequest(`A piercing has at most ${MARKS_MAX} marks on a figure`, "bad_mark");
  }
  return marks.map(readMark);
}

/** A place's part on the piercing map, from the request: everything about it is sent together. */
function readMap(value) {
  const level = value?.level ?? 3;
  if (!Number.isInteger(level) || level < 1 || level > 5) throw badRequest("Pain level must be 1 to 5", "bad_level");
  // `marks` is { male: [...], female: [...] }: the place's marks on each figure
  const [male, female] = FIGURES.map((figure) => readMarks(value?.marks?.[figure]));
  return {
    healing: bilingual(value?.healing, { field: "Healing time", max: HEALING_MAX }),
    text: bilingual(value?.text, { field: "Map text", max: MAP_TEXT_MAX }),
    level,
    male,
    female,
    bar: (male.length === 2 || female.length === 2) && (flag(value?.bar, "Bar") ?? false),
  };
}

/** A place's fields from the request; with `partial`, only those that were sent. */
function readPlace(body, { partial = false } = {}) {
  const fields = {};
  if (!partial || body?.name !== undefined) {
    fields.name = bilingual(body?.name, { field: "Place name", max: 60, required: true });
  }
  if (!partial || body?.note !== undefined) {
    fields.note = bilingual(body?.note, { field: "Note", max: 160 });
  }
  if (!partial || body?.price !== undefined) {
    fields.price = text(body?.price, { field: "Price", max: 40 });
    if (!fields.price) throw badRequest("A place needs a price");
  }
  // a place added without its part on the map is in the price list only
  if (body?.map !== undefined) fields.map = readMap(body.map);
  return fields;
}

async function findZone(id) {
  const zone = isId(id) ? await PiercingZone.findById(id) : null;
  if (!zone) throw notFound("Zone not found");
  return zone;
}

async function findPlace(id) {
  const place = isId(id) ? await PiercingPlace.findById(id) : null;
  if (!place) throw notFound("Place not found");
  return place;
}

/** A zone as the API sends it: with its places, each with how many photos use it. */
async function zoneWithPlaces(zone) {
  const places = await PiercingPlace.find({ zone: zone._id }).sort({ createdAt: 1 });
  const ids = places.map((p) => p._id);
  // a piercing counts once for each of its places (older ones have only `place`)
  const counts = await Piercing.aggregate([
    { $match: inPlaces(ids) },
    {
      $project: {
        sits: { $cond: [{ $gt: [{ $size: { $ifNull: ["$places", []] } }, 0] }, "$places", ["$place"]] },
      },
    },
    { $unwind: "$sits" },
    { $match: { sits: { $in: ids } } },
    { $group: { _id: "$sits", n: { $sum: 1 } } },
  ]);
  const used = new Map(counts.map((c) => [String(c._id), c.n]));
  return serialize.piercingZone(
    zone,
    places.map((p) => serialize.piercingPlace(p, { piercingCount: used.get(String(p._id)) ?? 0 }))
  );
}

/** Every zone with its places, in the order they were added. */
export async function listZones(_req, res) {
  const zones = await PiercingZone.find().sort({ createdAt: 1 });
  res.json(await Promise.all(zones.map(zoneWithPlaces)));
}

export async function createZone(req, res) {
  const zone = await PiercingZone.create({ name: readZoneName(req.body?.name) });
  res.status(201).json(await zoneWithPlaces(zone));
}

export async function updateZone(req, res) {
  const zone = await findZone(req.params.id);
  zone.name = readZoneName(req.body?.name);
  await zone.save();
  res.json(await zoneWithPlaces(zone));
}

/**
 * Takes `ids` off the piercings that sit in them, unless that would leave one
 * with no place at all: then nothing changes and the answer is the number of
 * such piercings. 0 when it went ahead.
 */
async function takePlacesOff(ids) {
  const gone = new Set(ids.map(String));
  const piercings = await Piercing.find(inPlaces(ids));
  const rest = piercings.map((piercing) => placeIds(piercing).filter((id) => !gone.has(String(id))));
  const stranded = rest.filter((places) => places.length === 0).length;
  if (stranded > 0) return stranded;
  for (const [i, piercing] of piercings.entries()) {
    piercing.places = rest[i];
    piercing.place = rest[i][0];
    await piercing.save();
  }
  return 0;
}

/**
 * Deletes a zone and its places. Piercing photos that also sit somewhere else
 * lose these places; a photo that sits only in this zone stops it.
 */
export async function deleteZone(req, res) {
  const zone = await findZone(req.params.id);
  const places = await PiercingPlace.find({ zone: zone._id }).select("_id");
  const inUse = await takePlacesOff(places.map((p) => p._id));
  if (inUse > 0) {
    throw new HttpError(
      409,
      `${inUse} piercing photo(s) sit only in this zone. Move or delete them first.`,
      "zone_in_use",
      { piercings: inUse }
    );
  }
  await PiercingPlace.deleteMany({ zone: zone._id });
  await zone.deleteOne();
  res.status(204).end();
}

/** Adds a place (with its price) to a zone. */
export async function createPlace(req, res) {
  const zone = await findZone(req.params.id);
  await PiercingPlace.create({ zone: zone._id, ...readPlace(req.body) });
  res.status(201).json(await zoneWithPlaces(zone));
}

/** Changes only the fields that were sent. */
export async function updatePlace(req, res) {
  const place = await findPlace(req.params.id);
  Object.assign(place, readPlace(req.body, { partial: true }));
  await place.save();
  res.json(await zoneWithPlaces(await findZone(String(place.zone))));
}

/**
 * Deletes a place. Piercing photos that also sit somewhere else lose it; a
 * photo for which it is the only place stops it.
 */
export async function deletePlace(req, res) {
  const place = await findPlace(req.params.id);
  const inUse = await takePlacesOff([place._id]);
  if (inUse > 0) {
    throw new HttpError(
      409,
      `This place is the only place of ${inUse} piercing photo(s). Give them another place first.`,
      "place_in_use",
      { piercings: inUse }
    );
  }
  await place.deleteOne();
  res.status(204).end();
}
