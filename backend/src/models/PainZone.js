import mongoose from "mongoose";

/**
 * The zones of the site's tattoo pain map: the parts of its 3D figure that can
 * be picked. They are parts of the figure's shape, so the list is fixed; it is
 * the same list as the site's own (frontend/lib/pain-map.ts).
 */
// prettier-ignore
export const PAIN_ZONES = [
  "head", "neck", "shoulder", "chest", "ribs", "stomach", "upperBack", "lowerBack", "hip",
  "upperArm", "elbow", "forearm", "hand", "thigh", "knee", "shin", "foot",
];

export const PAIN_NAME_MAX = 40;
export const PAIN_TEXT_MAX = 500;

/**
 * What the admin panel saved for one zone of the pain map: how much a tattoo
 * there tends to hurt, from 1 (mild) to 5 (intense), the zone's name and a few
 * words about it, in both languages. A zone nothing was saved for is shown
 * with the level and the words the site carries.
 */
const painZoneSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, enum: PAIN_ZONES },
    level: { type: Number, required: true, min: 1, max: 5 },
    name: {
      en: { type: String, required: true, trim: true, maxlength: PAIN_NAME_MAX },
      ka: { type: String, required: true, trim: true, maxlength: PAIN_NAME_MAX },
    },
    text: {
      en: { type: String, default: "", trim: true, maxlength: PAIN_TEXT_MAX },
      ka: { type: String, default: "", trim: true, maxlength: PAIN_TEXT_MAX },
    },
  },
  { timestamps: true }
);

export const PainZone = mongoose.model("PainZone", painZoneSchema);
