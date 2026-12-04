import { Piercing, inPlaces } from "../models/Piercing.js";
import { PiercingPlace } from "../models/PiercingPlace.js";
import { badRequest, isId, list, notFound } from "../utils/http.js";
import { discardImage, saveImage } from "../utils/images.js";
import { readArtist } from "../utils/refs.js";
import { readArtistFilter, readIdFilter } from "../utils/filters.js";
import { saveOrder } from "../utils/order.js";
import { PiercingZone } from "../models/PiercingZone.js";
import * as serialize from "../utils/serialize.js";

/** Photos of piercings done at the studio. */

/**
 * Where the piercing sits, from the form: `places`, a list of one or more
 * place ids from the price list (a single id is taken as a list of one), or
 * `place`, the one id older versions of the admin panel send. Undefined when
 * neither was sent.
 */
async function readPlaces(body) {
  const ids = list(body.places ?? body.place, "Places");
  if (ids === undefined) return undefined;
  if (ids.length === 0) throw badRequest("Choose where the piercing sits");
  if (!ids.every(isId) || (await PiercingPlace.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw badRequest("One of the chosen places does not exist");
  }
  return ids;
}

async function findPiercing(id) {
  const piercing = isId(id) ? await Piercing.findById(id) : null;
  if (!piercing) throw notFound("Piercing not found");
  return piercing;
}

/** With the places (and each place's zone) and the artist filled in. */
export const populatedPiercings = (query) =>
  query
    .populate({ path: "places", populate: { path: "zone" } })
    .populate({ path: "place", populate: { path: "zone" } })
    .populate("artist");

/** The admin panel's order; piercings it has not placed (new ones) first, newest first. */
export const PIERCING_ORDER = { position: 1, createdAt: -1 };

/** Puts every piercing in the order of `ids` (the admin panel's "Order" card). */
export async function orderPiercings(req, res) {
  await saveOrder(Piercing, req.body?.ids, "piercings_bad_order");
  res.json((await populatedPiercings(Piercing.find().sort(PIERCING_ORDER))).map(serialize.piercing));
}

/**
 * The query for `?zone=` (a zone's id: piercings that sit in one of its
 * places) and `?artist=` (an id or a profile's slug); null when one of them
 * names nothing, so that nothing matches.
 */
async function piercingFilter(query) {
  const filter = {};
  const artist = await readArtistFilter(query.artist);
  if (artist === null) return null;
  if (artist) filter.artist = artist;
  const zone = readIdFilter(query.zone);
  if (zone === null) return null;
  if (zone) {
    const places = await PiercingPlace.find({ zone }).select("_id");
    if (places.length === 0) return null;
    Object.assign(filter, inPlaces(places.map((p) => p._id)));
  }
  return filter;
}

/**
 * Every piercing, in the admin panel's order. `?zone=` and `?artist=` keep
 * only one zone's, or one artist's (see piercingFilter); `?limit=4` returns
 * only the first few.
 */
export async function listPiercings(req, res) {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 0, 0), 500);
  const filter = await piercingFilter(req.query);
  if (!filter) return res.json([]);
  const piercings = await populatedPiercings(Piercing.find(filter).sort(PIERCING_ORDER).limit(limit));
  res.json(piercings.map(serialize.piercing));
}

/**
 * What the piercing gallery's filter offers: the zones that have piercing
 * photos (with `?artist=`, that artist's), in the order they were added.
 */
export async function piercingFilters(req, res) {
  const artist = await readArtistFilter(req.query.artist);
  if (artist === null) return res.json({ zones: [] });
  const match = artist ? { artist } : {};
  const [placeIds, firstPlaceIds] = await Promise.all([
    Piercing.distinct("places", match),
    // piercings saved before there could be several places have only `place`
    Piercing.distinct("place", match),
  ]);
  const zoneIds = await PiercingPlace.distinct("zone", { _id: { $in: [...placeIds, ...firstPlaceIds] } });
  const zones = await PiercingZone.find({ _id: { $in: zoneIds } }).sort({ createdAt: 1 });
  res.json({ zones: zones.map((zone) => ({ id: String(zone._id), name: { en: zone.name.en, ka: zone.name.ka } })) });
}

export async function createPiercing(req, res) {
  if (!req.file) throw badRequest("Upload the piercing's photo");
  const places = await readPlaces(req.body);
  if (!places) throw badRequest("Choose where the piercing sits");
  const artist = req.body.artist === undefined ? null : await readArtist(req.body.artist);

  // everything is valid: only now touch the disk and the database
  const image = await saveImage(req.file.buffer);
  let piercing;
  try {
    piercing = await Piercing.create({ image, places, place: places[0], artist });
  } catch (err) {
    await discardImage(image);
    throw err;
  }
  res.status(201).json(serialize.piercing(await populatedPiercings(Piercing.findById(piercing._id))));
}

/** Changes only the fields that were sent; a new photo replaces the old one. */
export async function updatePiercing(req, res) {
  const piercing = await findPiercing(req.params.id);
  const places = await readPlaces(req.body);
  if (places) {
    piercing.places = places;
    piercing.place = places[0];
  }
  if (req.body.artist !== undefined) piercing.artist = await readArtist(req.body.artist);

  // everything is valid: only now touch the disk and the database
  const oldImage = piercing.image;
  const newImage = req.file ? await saveImage(req.file.buffer) : null;
  if (newImage) piercing.image = newImage;
  try {
    await piercing.save();
  } catch (err) {
    await discardImage(newImage);
    throw err;
  }
  if (newImage) await discardImage(oldImage);

  res.json(serialize.piercing(await populatedPiercings(Piercing.findById(piercing._id))));
}

export async function deletePiercing(req, res) {
  const piercing = await findPiercing(req.params.id);
  await piercing.deleteOne();
  await discardImage(piercing.image);
  res.status(204).end();
}
