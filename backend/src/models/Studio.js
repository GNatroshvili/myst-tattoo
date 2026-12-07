import mongoose from "mongoose";

/**
 * What the admin panel sets about the studio itself: its phone number. There
 * is one record at most. The site carries a number of its own
 * (frontend/lib/site.ts) and uses it until one is saved here; a saved number
 * takes its place everywhere: the WhatsApp buttons and forms, the footer, and
 * what the pages tell search engines.
 */
const studioSchema = new mongoose.Schema(
  {
    /** the same in the only record there may be: a second one cannot be saved */
    key: { type: String, default: "studio", unique: true, immutable: true },
    /** digits only, with the country code ("995505052449"); "" while the site uses its own */
    phone: { type: String, default: "" },
  },
  { timestamps: true }
);

export const Studio = mongoose.model("Studio", studioSchema);
