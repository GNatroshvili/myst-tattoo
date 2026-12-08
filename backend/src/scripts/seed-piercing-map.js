import "dotenv/config";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { PiercingPlace } from "../models/PiercingPlace.js";
import { piercingMap } from "./piercing-map-data.js";

/**
 * Enters what the site's piercing map used to carry in its own code into the
 * places of the price list, where the admin panel keeps it now: healing time,
 * pain level, text and the marks on the 3D figure.
 *
 *   npm run seed:piercing-map             says what it would change, writes nothing
 *   npm run seed:piercing-map -- --apply  writes it
 *
 * A place is found by its English name, whatever its letters' case. Only a
 * place that has no marks yet is filled in, so nothing set in the admin panel
 * is written over and the script is safe to run again. Nothing else about a
 * place changes, and no place is added or deleted.
 */
const apply = process.argv.includes("--apply");

await connectDB(env.mongoUri);
const places = await PiercingPlace.find();
const named = (name) => places.filter((place) => place.name.en.trim().toLowerCase() === name.toLowerCase());

let filled = 0;
for (const entry of piercingMap) {
  const found = named(entry.place);
  if (found.length === 0) {
    console.log(`[piercing map] no place called "${entry.place}": skipped`);
    continue;
  }
  for (const place of found) {
    if (place.map?.marks?.length) {
      console.log(`[piercing map] "${entry.place}" is on the map already: left as it is`);
      continue;
    }
    place.map = {
      healing: entry.healing,
      text: entry.text,
      level: entry.level,
      marks: entry.marks.map(([x, y, z, nx, ny, nz]) => ({ x, y, z, nx, ny, nz })),
      bar: Boolean(entry.bar),
    };
    if (apply) await place.save();
    filled += 1;
    console.log(`[piercing map] "${entry.place}": ${entry.marks.length} mark(s), pain ${entry.level}${apply ? "" : " (not written)"}`);
  }
}
const off = places.filter((place) => !place.map?.marks?.length).map((place) => place.name.en);
console.log(
  apply
    ? `[piercing map] filled in ${filled} place(s)`
    : `[piercing map] would fill in ${filled} place(s); run with --apply to write`
);
if (off.length) console.log(`[piercing map] not on the map: ${off.join(", ")}`);
await disconnectDB();
