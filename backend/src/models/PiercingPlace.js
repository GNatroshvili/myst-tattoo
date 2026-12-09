import mongoose from "mongoose";

export const HEALING_MAX = 60;
export const MAP_TEXT_MAX = 500;
/** A piercing has one end or two (a bar's two ends, or the same piercing on both sides). */
export const MARKS_MAX = 2;
/** The site's two 3D figures: a piercing is marked on each by itself. */
export const FIGURES = ["male", "female"];

/**
 * A mark on one of the site's 3D figures: a point on its skin (`x`, `y`, `z`,
 * in metres; the figure stands on 0, faces +z, its left is +x; the man is 1.8
 * tall, the woman 1.66) and the side it is seen from (`nx`, `ny`, `nz`):
 * where the camera stood when the mark was put there. The site turns the
 * figure that way to show it.
 */
const markSchema = new mongoose.Schema(
  {
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    z: { type: Number, required: true },
    nx: { type: Number, required: true },
    ny: { type: Number, required: true },
    nz: { type: Number, required: true },
  },
  { _id: false }
);

/**
 * One line of a zone's price list: a place within the zone ("წარბი" /
 * "Eyebrow" under "Face"), an optional note and its price. The name and the
 * note are kept in both languages; the price is one text for both sites.
 *
 * `map` is the place's part on the site's piercing map: a place with marks
 * is shown there, on the 3D figures, with how long it heals, how much it
 * hurts and a few words about it. A figure shows the place where it is marked
 * on that figure; a place without marks is in the price list only.
 */
const piercingPlaceSchema = new mongoose.Schema(
  {
    zone: { type: mongoose.Schema.Types.ObjectId, ref: "PiercingZone", required: true, index: true },
    name: {
      en: { type: String, required: true, trim: true, maxlength: 60 },
      ka: { type: String, required: true, trim: true, maxlength: 60 },
    },
    /** small line under the name, e.g. what the price covers; may be empty */
    note: {
      en: { type: String, default: "", trim: true, maxlength: 160 },
      ka: { type: String, default: "", trim: true, maxlength: 160 },
    },
    /** as the visitor reads it on both sites: "80 ₾" */
    price: { type: String, required: true, trim: true, maxlength: 40 },
    map: {
      /** how long it takes to heal, as the visitor reads it: "6–12 months" */
      healing: {
        en: { type: String, default: "", trim: true, maxlength: HEALING_MAX },
        ka: { type: String, default: "", trim: true, maxlength: HEALING_MAX },
      },
      /** a few words about the piercing */
      text: {
        en: { type: String, default: "", trim: true, maxlength: MAP_TEXT_MAX },
        ka: { type: String, default: "", trim: true, maxlength: MAP_TEXT_MAX },
      },
      /** how much it tends to hurt, from 1 (mild) to 5 (intense) */
      level: { type: Number, default: 3, min: 1, max: 5 },
      /** where it sits on the man's figure; empty while the place is not marked on him */
      male: { type: [markSchema], default: [] },
      /** where it sits on the woman's figure; empty while the place is not marked on her */
      female: { type: [markSchema], default: [] },
      /** a figure's two marks are the two ends of one piece of jewelry: a bar is drawn between them */
      bar: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export const PiercingPlace = mongoose.model("PiercingPlace", piercingPlaceSchema);
