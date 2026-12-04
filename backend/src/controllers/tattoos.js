import { Style } from "../models/Style.js";
import { Tattoo } from "../models/Tattoo.js";
import { badRequest, flag, isId, list, notFound } from "../utils/http.js";
import { discardImage, saveImage } from "../utils/images.js";
import { readArtist } from "../utils/refs.js";
import { saveOrder } from "../utils/order.js";
import * as serialize from "../utils/serialize.js";

/**
 * The tattoo's styles from the form: `styles`, a list of one or more style
 * ids (a single id is taken as a list of one), or `style`, the one id older
 * versions of the admin panel send. Undefined when neither was sent.
 */
async function readStyles(body) {
  const ids = list(body.styles ?? body.style, "Styles");
  if (ids === undefined) return undefined;
  if (ids.length === 0) throw badRequest("Choose at least one style for the tattoo");
  if (!ids.every(isId) || (await Style.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw badRequest("One of the chosen styles does not exist");
  }
  return ids;
}

/** Sets a tattoo's styles, with `style` kept as the first of them. */
function setStyles(tattoo, ids) {
  tattoo.styles = ids;
  tattoo.style = ids[0];
}

async function findTattoo(id) {
  const tattoo = isId(id) ? await Tattoo.findById(id) : null;
  if (!tattoo) throw notFound("Tattoo not found");
  return tattoo;
}

/** The admin panel's order; tattoos it has not placed (new ones) first, newest first. */
export const TATTOO_ORDER = { position: 1, createdAt: -1 };

/** Puts every tattoo in the order of `ids` (the admin panel's "Order" card). */
export async function orderTattoos(req, res) {
  await saveOrder(Tattoo, req.body?.ids, "tattoos_bad_order");
  res.json((await populatedTattoos(Tattoo.find().sort(TATTOO_ORDER))).map(serialize.tattoo));
}

export const populatedTattoos = (query) => query.populate("styles").populate("style").populate("artist");

/**
 * Every tattoo, newest first. `?featured=1` keeps only the ones picked for the
 * home page; `?limit=4` returns only the first few.
 */
export async function listTattoos(req, res) {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 0, 0), 500);
  const filter = flag(req.query.featured, "featured") ? { featured: true } : {};
  const tattoos = await populatedTattoos(Tattoo.find(filter).sort(TATTOO_ORDER).limit(limit));
  res.json(tattoos.map(serialize.tattoo));
}

export async function createTattoo(req, res) {
  if (!req.file) throw badRequest("Upload the tattoo's photo");
  const styles = await readStyles(req.body);
  if (!styles) throw badRequest("Choose at least one style for the tattoo");
  const artist = req.body.artist === undefined ? null : await readArtist(req.body.artist);
  const featured = flag(req.body.featured, "featured") ?? false;

  // everything is valid: only now touch the disk and the database
  const image = await saveImage(req.file.buffer);
  let tattoo;
  try {
    tattoo = await Tattoo.create({ image, styles, style: styles[0], artist, featured });
  } catch (err) {
    await discardImage(image);
    throw err;
  }
  res.status(201).json(serialize.tattoo(await populatedTattoos(Tattoo.findById(tattoo._id))));
}

/** Changes only the fields that were sent; a new photo replaces the old one. */
export async function updateTattoo(req, res) {
  const tattoo = await findTattoo(req.params.id);
  const styles = await readStyles(req.body);
  if (styles) setStyles(tattoo, styles);
  if (req.body.artist !== undefined) tattoo.artist = await readArtist(req.body.artist);
  const featured = flag(req.body.featured, "featured");
  if (featured !== undefined) tattoo.featured = featured;

  // everything is valid: only now touch the disk and the database
  const oldImage = tattoo.image;
  const newImage = req.file ? await saveImage(req.file.buffer) : null;
  if (newImage) tattoo.image = newImage;
  try {
    await tattoo.save();
  } catch (err) {
    await discardImage(newImage);
    throw err;
  }
  if (newImage) await discardImage(oldImage);

  res.json(serialize.tattoo(await populatedTattoos(Tattoo.findById(tattoo._id))));
}

export async function deleteTattoo(req, res) {
  const tattoo = await findTattoo(req.params.id);
  await tattoo.deleteOne();
  await discardImage(tattoo.image);
  res.status(204).end();
}
