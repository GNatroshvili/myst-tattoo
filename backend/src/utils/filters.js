import { Artist } from "../models/Artist.js";
import { isId } from "./http.js";

/**
 * The filters the site's galleries send: one value each, from the address of
 * the page (`?artist=nika&style=…`). A filter that names nothing that exists
 * matches nothing; one that is not sent (or is empty) is no filter.
 */

/** One value from the query string: the first if it came twice, trimmed; undefined when empty. */
export function one(value) {
  const first = Array.isArray(value) ? value[0] : value;
  const text = typeof first === "string" ? first.trim() : "";
  return text || undefined;
}

/**
 * `?artist=`: an artist's id, or the slug of their profile (one they had
 * before a rename too). The artist's id; null when there is no such artist;
 * undefined when the filter was not sent.
 */
export async function readArtistFilter(value) {
  const key = one(value);
  if (!key) return undefined;
  const artist = isId(key)
    ? await Artist.findById(key).select("_id")
    : await Artist.findOne({ $or: [{ slug: key }, { previousSlugs: key }] }).select("_id");
  return artist?._id ?? null;
}

/** An id from the query string; null when it cannot be one, undefined when the filter was not sent. */
export function readIdFilter(value) {
  const id = one(value);
  if (!id) return undefined;
  return isId(id) ? id : null;
}
