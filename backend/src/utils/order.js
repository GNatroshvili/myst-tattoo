import { badRequest } from "./http.js";

/**
 * The order the admin panel sets for artists, tattoos and piercings: each
 * record's `position`, from 1 at the top. A record without one (none has one
 * until the order is first set, and a new tattoo or piercing has none) comes
 * before those that have one; among themselves they keep their usual order
 * (`sort`, below).
 */
export const position = { type: Number, default: undefined, index: true };

/**
 * Puts every record of `Model` in the order of `ids`, which must list each of
 * them once. A list that leaves one out, or names one that is gone (it was
 * added or deleted elsewhere in the meantime), is refused with `code`, so no
 * record ends up in an unexpected place.
 */
export async function saveOrder(Model, ids, code) {
  const own = new Set((await Model.find().select("_id")).map((doc) => String(doc._id)));
  const valid =
    Array.isArray(ids) &&
    ids.length === own.size &&
    new Set(ids).size === ids.length &&
    ids.every((id) => typeof id === "string" && own.has(id));
  if (!valid) throw badRequest("ids must list every record once", code);
  if (ids.length > 0) {
    await Model.bulkWrite(
      ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { position: i + 1 } } } }))
    );
  }
}

/** The admin panel's order of artists; those it has not placed first, oldest first. */
export const ARTIST_ORDER = { position: 1, createdAt: 1 };

/** The next position at the end of the list, or undefined while no order is set. */
export async function nextPosition(Model) {
  const last = await Model.findOne({ position: { $ne: null } }).sort({ position: -1 }).select("position");
  return last ? last.position + 1 : undefined;
}
