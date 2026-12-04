import mongoose from "mongoose";
import { imageSchema } from "./image.js";
import { position } from "../utils/order.js";

/** A photo of a piercing done at the studio. */
const piercingSchema = new mongoose.Schema(
  {
    image: { type: imageSchema, required: true },
    /**
     * where it sits, one place or more from the price list (each gives its
     * zone); the site shows them in this order. Piercings saved before a
     * piercing could have several have none here: their one place is `place`
     * (see `placeIds`).
     */
    places: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "PiercingPlace" }], index: true },
    /**
     * the first of `places`, kept in step with it: the field older copies of
     * the backend read (the database is shared with one), and the only one
     * older piercings have
     */
    place: { type: mongoose.Schema.Types.ObjectId, ref: "PiercingPlace", required: true, index: true },
    /** who did it; empty until the piercing is attached to an artist */
    artist: { type: mongoose.Schema.Types.ObjectId, ref: "Artist", default: null, index: true },
    /** where the admin panel put it in the galleries; a new one has none and goes first (utils/order.js) */
    position,
  },
  { timestamps: true }
);

export const Piercing = mongoose.model("Piercing", piercingSchema);

/**
 * A piercing's places, whether populated or ids: its `places`, or for a
 * piercing saved before there could be several, its one `place`.
 */
export const placeIds = (doc) => (doc.places?.length ? [...doc.places] : doc.place ? [doc.place] : []);

/** Finds the piercings that sit in any of these places, old ones (only `place`) included. */
export const inPlaces = (ids) => ({ $or: [{ place: { $in: ids } }, { places: { $in: ids } }] });
