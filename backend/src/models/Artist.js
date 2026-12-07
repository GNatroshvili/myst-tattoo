import mongoose from "mongoose";
import { imageSchema } from "./image.js";
import { position } from "../utils/order.js";

/**
 * An artist. One record serves both sites: the nickname and the bio are kept
 * in both languages, everything else is shared.
 */
const artistSchema = new mongoose.Schema(
  {
    /** as each site shows it: "ნიკა" on /ka, "Nika" on /en */
    nickname: {
      en: { type: String, required: true, trim: true, maxlength: 60 },
      ka: { type: String, required: true, trim: true, maxlength: 60 },
    },
    /** last part of the profile's address on both sites: /artists/<slug> */
    slug: { type: String, required: true, unique: true },
    /**
     * The addresses the profile had before: a change of the English nickname
     * gives it a new one. They keep leading to this artist, so links made
     * earlier do not break, and no other artist is given one of them.
     */
    previousSlugs: { type: [String], default: [], index: true },
    /** the styles this artist works in */
    styles: [{ type: mongoose.Schema.Types.ObjectId, ref: "Style" }],
    bio: {
      en: { type: String, default: "", trim: true, maxlength: 1200 },
      ka: { type: String, default: "", trim: true, maxlength: 1200 },
    },
    instagramUrl: { type: String, default: "" },
    /**
     * The artist's own WhatsApp number, digits only with the country code
     * ("995599123456"). A booking made from the artist's card or profile is
     * sent to it; "" sends it to the studio's number, as every other booking.
     */
    phone: { type: String, default: "" },
    photo: { type: imageSchema, default: null },
    /** where the admin panel put the artist in the list; a new one goes to the end (utils/order.js) */
    position,
  },
  { timestamps: true }
);

export const Artist = mongoose.model("Artist", artistSchema);

/**
 * Whether a profile address is taken: an artist has it today, or had it before
 * a rename. `except` is the artist being renamed, who may take any of their
 * own addresses again, the present one and the earlier ones.
 */
export const artistSlugTaken = (slug, except) =>
  Artist.exists({ $or: [{ slug }, { previousSlugs: slug }], ...(except && { _id: { $ne: except } }) });
