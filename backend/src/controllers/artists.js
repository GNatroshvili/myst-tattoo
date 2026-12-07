import { Artist, artistSlugTaken } from "../models/Artist.js";
import { Piercing } from "../models/Piercing.js";
import { Style } from "../models/Style.js";
import { Tattoo } from "../models/Tattoo.js";
import { badRequest, isId, list, notFound, text } from "../utils/http.js";
import { discardImage, saveImage } from "../utils/images.js";
import * as serialize from "../utils/serialize.js";
import { one } from "../utils/filters.js";
import { ARTIST_ORDER, nextPosition, saveOrder } from "../utils/order.js";
import { uniqueSlug } from "../utils/slug.js";
import { PIERCING_ORDER, populatedPiercings } from "./piercings.js";
import { TATTOO_ORDER, populatedTattoos } from "./tattoos.js";

/**
 * Accepts "@name", "name" or a full instagram.com address and returns the
 * profile's address, or "" when nothing was entered.
 */
function instagramUrl(value) {
  const raw = text(value, { field: "Instagram link", max: 200 });
  if (!raw) return "";

  let handle = raw.replace(/^@/, "");
  if (/^https?:\/\//i.test(raw) || /instagram\.com/i.test(raw)) {
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    } catch {
      throw badRequest("The Instagram link is not a valid address", "bad_instagram");
    }
    if (!/(^|\.)instagram\.com$/i.test(url.hostname)) {
      throw badRequest("The Instagram link must point to instagram.com", "bad_instagram");
    }
    handle = url.pathname.split("/").filter(Boolean)[0] ?? "";
  }
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    throw badRequest("The Instagram link is not a valid profile", "bad_instagram");
  }
  return `https://instagram.com/${handle}`;
}

/**
 * The artist's WhatsApp number as wa.me links need it: digits only, with the
 * country code. It may be typed the way people write numbers ("+995 599 12 34
 * 56", "(599) 12-34-56"), and a Georgian mobile number written the local way
 * gets its 995 in front. Returns "" when nothing was entered: bookings with
 * the artist then go to the studio's number.
 */
function phoneNumber(value) {
  const raw = text(value, { field: "Phone number", max: 40 });
  if (!raw) return "";
  // digits, and what people put between and around them; anything else is not a number
  if (!/^\+?[\d\s().-]+$/.test(raw)) throw badRequest("The phone number is not valid", "bad_phone");
  // "00" in front is the other way of writing "+"
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  const full = /^5\d{8}$/.test(digits) ? `995${digits}` : digits;
  // the length of a number with its country code (E.164)
  if (full.length < 8 || full.length > 15) throw badRequest("The phone number is not valid", "bad_phone");
  return full;
}

/** The nickname in one language; it cannot be empty. */
function readNickname(value, language) {
  const nickname = text(value, { field: `${language} nickname`, max: 60 });
  if (!nickname) throw badRequest("A nickname is needed in both languages", "both_languages");
  return nickname;
}

/** The style ids from the form, checked against the styles that exist. */
async function readStyles(value) {
  const ids = list(value, "Styles");
  if (ids === undefined) return undefined;
  if (!ids.every(isId) || (await Style.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw badRequest("One of the chosen styles does not exist");
  }
  return ids;
}

/**
 * The ids of an artist's works from the form (`Model` is Tattoo or Piercing),
 * checked against the ones that exist. `what` names them in messages.
 */
async function readWorks(Model, value, what) {
  const ids = list(value, what);
  if (ids === undefined) return undefined;
  if (!ids.every(isId) || (await Model.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw badRequest(`One of the chosen ${what} does not exist`);
  }
  return ids;
}

/** Makes `ids` exactly the set of tattoos (or piercings) attached to this artist. */
async function attachWorks(Model, artistId, ids) {
  await Model.updateMany({ artist: artistId, _id: { $nin: ids } }, { artist: null });
  await Model.updateMany({ _id: { $in: ids } }, { artist: artistId });
}

/** How many tattoos (or piercings) each artist has: artist id → count. */
async function countByArtist(Model) {
  const counts = await Model.aggregate([
    { $match: { artist: { $ne: null } } },
    { $group: { _id: "$artist", n: { $sum: 1 } } },
  ]);
  return new Map(counts.map((c) => [String(c._id), c.n]));
}

/**
 * By id (the admin panel) or by slug (the public profile page). A slug the
 * profile had before a rename still finds its artist; the answer carries the
 * slug of today, which tells the site to send the visitor on to it.
 */
async function findArtist(key) {
  const artist = isId(key)
    ? await Artist.findOne({ _id: key })
    : (await Artist.findOne({ slug: key })) ?? (await Artist.findOne({ previousSlugs: key }));
  if (!artist) throw notFound("Artist not found");
  return artist;
}

const artistTattoos = (artistId) =>
  populatedTattoos(Tattoo.find({ artist: artistId }).sort(TATTOO_ORDER));

const artistPiercings = (artistId) =>
  populatedPiercings(Piercing.find({ artist: artistId }).sort(PIERCING_ORDER));

/**
 * Every artist, each with how many tattoos and piercings they have. Tattoo
 * artists and piercers are one list, in the admin panel's order.
 */
export async function listArtists(_req, res) {
  const [artists, tattoos, piercings] = await Promise.all([
    Artist.find().sort(ARTIST_ORDER).populate("styles"),
    countByArtist(Tattoo),
    countByArtist(Piercing),
  ]);
  res.json(
    artists.map((a) =>
      serialize.artist(a, {
        tattooCount: tattoos.get(String(a._id)) ?? 0,
        piercingCount: piercings.get(String(a._id)) ?? 0,
      })
    )
  );
}

/** Puts every artist in the order of `ids` (the admin panel's "Order" card). */
export async function orderArtists(req, res) {
  await saveOrder(Artist, req.body?.ids, "artists_bad_order");
  await listArtists(req, res);
}

/** The distinct values `pick` gives across `list`, each once, in the order they first come. */
function distinct(list, pick) {
  const seen = new Map();
  for (const item of list) for (const value of pick(item)) if (value && !seen.has(value.id)) seen.set(value.id, value);
  return [...seen.values()];
}

/**
 * One artist with everything they have tattooed and pierced, in the admin
 * panel's order: `tattoos` and `piercings`, with how many there are of each
 * (`tattooCount`, `piercingCount`), and what their profile's filters offer:
 * the styles of their tattoos (`tattooStyles`) and the zones of their
 * piercings (`piercingZones`). `?style=` keeps only the tattoos in one of
 * those styles, `?zone=` only the piercings in one of those zones; a value
 * that is not among them is no filter.
 */
export async function getArtist(req, res) {
  const artist = await findArtist(req.params.key);
  await artist.populate("styles");
  const [allTattoos, allPiercings] = await Promise.all([
    artistTattoos(artist._id),
    artistPiercings(artist._id),
  ]);
  const tattoos = allTattoos.map(serialize.tattoo);
  const piercings = allPiercings.map(serialize.piercing);
  const tattooStyles = distinct(tattoos, (tattoo) => tattoo.styles);
  const piercingZones = distinct(piercings, (piercing) => piercing.places.map((place) => place.zone));
  const style = one(req.query.style);
  const zone = one(req.query.zone);
  const byStyle = tattooStyles.some((s) => s.id === style);
  const byZone = piercingZones.some((z) => z.id === zone);
  res.json(
    serialize.artist(artist, {
      tattoos: byStyle ? tattoos.filter((tattoo) => tattoo.styles.some((s) => s.id === style)) : tattoos,
      piercings: byZone
        ? piercings.filter((piercing) => piercing.places.some((place) => place.zone?.id === zone))
        : piercings,
      tattooCount: tattoos.length,
      piercingCount: piercings.length,
      tattooStyles,
      piercingZones,
    })
  );
}

/** One artist for both sites: the nickname and the bio come in both languages. */
export async function createArtist(req, res) {
  const nickname = {
    ka: readNickname(req.body.nicknameKa, "Georgian"),
    en: readNickname(req.body.nicknameEn, "English"),
  };
  const fields = {
    nickname,
    styles: (await readStyles(req.body.styles)) ?? [],
    bio: {
      ka: text(req.body.bioKa, { field: "Georgian bio", max: 1200 }),
      en: text(req.body.bioEn, { field: "English bio", max: 1200 }),
    },
    instagramUrl: instagramUrl(req.body.instagramUrl),
    phone: phoneNumber(req.body.phone),
  };
  const tattoos = await readWorks(Tattoo, req.body.tattoos, "tattoos");
  const piercings = await readWorks(Piercing, req.body.piercings, "piercings");

  // everything is valid: only now touch the disk and the database
  const photo = req.file ? await saveImage(req.file.buffer) : null;
  let artist;
  try {
    // the address comes from the English nickname (Georgian letters are written in Latin ones)
    const slug = await uniqueSlug(nickname.en, (s) => artistSlugTaken(s));
    // at the end of the list, once the admin panel has set an order
    artist = await Artist.create({ ...fields, slug, photo, position: await nextPosition(Artist) });
  } catch (err) {
    await discardImage(photo);
    throw err;
  }
  if (tattoos) await attachWorks(Tattoo, artist._id, tattoos);
  if (piercings) await attachWorks(Piercing, artist._id, piercings);

  await artist.populate("styles");
  res.status(201).json(serialize.artist(artist));
}

/** Changes only the fields that were sent. */
export async function updateArtist(req, res) {
  const artist = await findArtist(req.params.key);
  const body = req.body;

  if (body.nicknameKa !== undefined) artist.nickname.ka = readNickname(body.nicknameKa, "Georgian");
  if (body.nicknameEn !== undefined) {
    const nickname = readNickname(body.nicknameEn, "English");
    if (nickname !== artist.nickname.en) {
      artist.nickname.en = nickname;
      const slug = await uniqueSlug(nickname, (s) => artistSlugTaken(s, artist._id));
      if (slug !== artist.slug) {
        // The profile moves to a new address and the one it leaves keeps
        // leading to it. Coming back to an address it had before makes that
        // one the current address again, not an earlier one.
        const earlier = new Set([...artist.previousSlugs, artist.slug]);
        earlier.delete(slug);
        artist.previousSlugs = [...earlier];
        artist.slug = slug;
      }
    }
  }
  const styles = await readStyles(body.styles);
  if (styles) artist.styles = styles;
  if (body.bioKa !== undefined) artist.bio.ka = text(body.bioKa, { field: "Georgian bio", max: 1200 });
  if (body.bioEn !== undefined) artist.bio.en = text(body.bioEn, { field: "English bio", max: 1200 });
  if (body.instagramUrl !== undefined) artist.instagramUrl = instagramUrl(body.instagramUrl);
  if (body.phone !== undefined) artist.phone = phoneNumber(body.phone);
  const tattoos = await readWorks(Tattoo, body.tattoos, "tattoos");
  const piercings = await readWorks(Piercing, body.piercings, "piercings");

  // everything is valid: only now touch the disk and the database
  const oldPhoto = artist.photo;
  const newPhoto = req.file ? await saveImage(req.file.buffer) : null;
  if (newPhoto) artist.photo = newPhoto;
  else if (body.removePhoto === "true") artist.photo = null;

  try {
    await artist.save();
  } catch (err) {
    await discardImage(newPhoto);
    throw err;
  }
  if (newPhoto || body.removePhoto === "true") await discardImage(oldPhoto);
  if (tattoos) await attachWorks(Tattoo, artist._id, tattoos);
  if (piercings) await attachWorks(Piercing, artist._id, piercings);

  await artist.populate("styles");
  res.json(serialize.artist(artist));
}

/** The artist's tattoos and piercings stay in the galleries, attached to nobody. */
export async function deleteArtist(req, res) {
  const artist = await findArtist(req.params.key);
  await Tattoo.updateMany({ artist: artist._id }, { artist: null });
  await Piercing.updateMany({ artist: artist._id }, { artist: null });
  await artist.deleteOne();
  await discardImage(artist.photo);
  res.status(204).end();
}
