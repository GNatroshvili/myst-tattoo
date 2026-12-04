import mongoose from "mongoose";
import { imageSchema } from "./image.js";
import { position } from "../utils/order.js";

const tattooSchema = new mongoose.Schema(
  {
    image: { type: imageSchema, required: true },
    /**
     * the tattoo's styles, one or more; the site shows them in this order.
     * Tattoos saved before a tattoo could have several have none here: their
     * one style is `style` (see `styleIds`).
     */
    styles: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Style" }], index: true },
    /**
     * the first of `styles`, kept in step with it: the field older copies of
     * the backend read (the database is shared with one), and the only one
     * older tattoos have
     */
    style: { type: mongoose.Schema.Types.ObjectId, ref: "Style", required: true },
    /** who tattooed it; empty until the tattoo is attached to an artist */
    artist: { type: mongoose.Schema.Types.ObjectId, ref: "Artist", default: null, index: true },
    /** picked in the admin panel for the home page's "Featured projects" */
    featured: { type: Boolean, default: false },
    /** where the admin panel put it in the galleries; a new one has none and goes first (utils/order.js) */
    position,
  },
  { timestamps: true }
);

export const Tattoo = mongoose.model("Tattoo", tattooSchema);

/**
 * A tattoo's styles, whether populated or ids: its `styles`, or for a tattoo
 * saved before there could be several, its one `style`.
 */
export const styleIds = (doc) => (doc.styles?.length ? [...doc.styles] : doc.style ? [doc.style] : []);
