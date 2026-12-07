import { Studio } from "../models/Studio.js";
import { phoneNumber } from "../utils/phone.js";
import * as serialize from "../utils/serialize.js";

/**
 * The studio's phone number, as set in the admin panel. The site has a number
 * of its own and uses it while none is saved here.
 */

/** The saved number; `phone` is "" while the site is using its own. */
export async function getStudio(_req, res) {
  res.json(serialize.studio(await Studio.findOne()));
}

/** Saves the number. An empty one drops what was saved: the site goes back to its own. */
export async function saveStudio(req, res) {
  const phone = phoneNumber(req.body?.phone);
  const studio = (await Studio.findOne()) ?? new Studio();
  studio.phone = phone;
  await studio.save();
  res.json(serialize.studio(studio));
}
