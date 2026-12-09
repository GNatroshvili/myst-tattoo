import "dotenv/config";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { FIGURES, PiercingPlace } from "../models/PiercingPlace.js";
import { piercingMap } from "./piercing-map-data.js";

/**
 * Enters the piercing map as it starts out into the places of the price list,
 * where the admin panel keeps it: healing time, pain level, text and the
 * marks on the site's two 3D figures, the man and the woman.
 *
 *   npm run seed:piercing-map             says what it would change, writes nothing
 *   npm run seed:piercing-map -- --apply  writes it
 *
 * A place is found by its English name, whatever its letters' case. It gets
 * its marks on a figure only where it has none on that figure yet, and its
 * healing time, pain level and text only where it was not on the map at all,
 * so nothing set in the admin panel is written over and the script is safe to
 * run again. Nothing else about a place changes, and no place is added or
 * deleted.
 *
 * Before the site had two figures a place kept one list of marks
 * (`map.marks`), put on the figure of that time. Those do not fit the new
 * figures and are not read any more; a place that has them was on the map,
 * so it keeps its words and gets its marks on the two figures here. The old
 * list itself is left where it is.
 */
const apply = process.argv.includes("--apply");

await connectDB(env.mongoUri);
const places = await PiercingPlace.find();
const named = (name) => places.filter((place) => place.name.en.trim().toLowerCase() === name.toLowerCase());
const marked = (place) => FIGURES.filter((figure) => place.map?.[figure]?.length);
/** it was on the map before: marked on a figure, or the earlier way */
const known = (place) => marked(place).length > 0 || Boolean(place.get("map.marks")?.length);

let filled = 0;
for (const entry of piercingMap) {
  const found = named(entry.place);
  if (found.length === 0) {
    console.log(`[piercing map] no place called "${entry.place}": skipped`);
    continue;
  }
  for (const place of found) {
    const missing = FIGURES.filter((figure) => !marked(place).includes(figure));
    if (missing.length === 0) {
      console.log(`[piercing map] "${entry.place}" is marked on both figures already: left as it is`);
      continue;
    }
    const words = !known(place);
    if (words) {
      place.set("map.healing", entry.healing);
      place.set("map.text", entry.text);
      place.set("map.level", entry.level);
      place.set("map.bar", Boolean(entry.bar));
    }
    for (const figure of missing) {
      place.set(`map.${figure}`, entry[figure].map(([x, y, z, nx, ny, nz]) => ({ x, y, z, nx, ny, nz })));
    }
    if (apply) await place.save();
    filled += 1;
    const what = missing.map((figure) => `${figure} ${entry[figure].length}`).join(", ");
    console.log(
      `[piercing map] "${entry.place}": marks ${what}${words ? `, pain ${entry.level}, healing and text` : "; its words are kept"}${apply ? "" : " (not written)"}`
    );
  }
}
const off = places.filter((place) => marked(place).length === 0).map((place) => place.name.en);
const half = places.filter((place) => marked(place).length === 1).map((place) => `${place.name.en} (${marked(place)[0]} only)`);
console.log(
  apply
    ? `[piercing map] filled in ${filled} place(s)`
    : `[piercing map] would fill in ${filled} place(s); run with --apply to write`
);
if (off.length) console.log(`[piercing map] not on the map: ${off.join(", ")}`);
if (half.length) console.log(`[piercing map] on one figure only: ${half.join(", ")}`);
await disconnectDB();
