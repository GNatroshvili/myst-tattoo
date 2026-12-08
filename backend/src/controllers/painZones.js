import { PAIN_NAME_MAX, PAIN_TEXT_MAX, PAIN_ZONES, PainZone } from "../models/PainZone.js";
import { badRequest, bilingual, notFound } from "../utils/http.js";
import * as serialize from "../utils/serialize.js";

/**
 * The tattoo pain map's zones as the admin panel changed them. Only zones that
 * were saved are kept here: the site shows the others as it carries them.
 */

/** Every saved zone, in the order of the figure's own list. */
export async function listPainZones(_req, res) {
  const saved = await PainZone.find();
  saved.sort((a, b) => PAIN_ZONES.indexOf(a.key) - PAIN_ZONES.indexOf(b.key));
  res.json(saved.map(serialize.painZone));
}

/** Saves a zone's level, name and text; the first save of a zone makes its record. */
export async function savePainZone(req, res) {
  const { key } = req.params;
  if (!PAIN_ZONES.includes(key)) throw notFound("No such zone");
  const level = req.body?.level;
  if (!Number.isInteger(level) || level < 1 || level > 5) throw badRequest("Pain level must be 1 to 5", "bad_level");
  const fields = {
    level,
    name: bilingual(req.body?.name, { field: "Zone name", max: PAIN_NAME_MAX, required: true }),
    text: bilingual(req.body?.text, { field: "Zone text", max: PAIN_TEXT_MAX }),
  };
  const zone = await PainZone.findOneAndUpdate(
    { key },
    { $set: fields },
    { upsert: true, returnDocument: "after", runValidators: true }
  );
  res.json(serialize.painZone(zone));
}

/** Forgets what was saved for a zone: the site shows it as it carries it again. */
export async function resetPainZone(req, res) {
  await PainZone.deleteOne({ key: req.params.key });
  res.status(204).end();
}
