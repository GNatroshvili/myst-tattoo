import multer from "multer";
import { HttpError, badRequest } from "../utils/http.js";

const MAX_BYTES = 15 * 1024 * 1024;
const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter(_req, file, done) {
    if (allowed.has(file.mimetype)) done(null, true);
    else done(badRequest("Photos must be JPEG, PNG, WebP or AVIF", "bad_photo"));
  },
});

/**
 * Reads a form that may carry one photo in its `photo` field. The photo ends
 * up in `req.file` (in memory, not yet saved) and the other fields in `req.body`.
 */
export function photoUpload(req, res, next) {
  upload.single("photo")(req, res, (err) => {
    // nothing went wrong, or the refusal already says why (the wrong kind of file)
    if (!err || err instanceof HttpError) return next(err);

    const known = err instanceof multer.MulterError;
    if (known && err.code === "LIMIT_FILE_SIZE") {
      return next(badRequest("The photo is too large (max 15 MB)", "photo_too_large"));
    }
    // Everything else is a form that did not arrive as it should: cut short,
    // sent without its boundary, the connection dropped, a field too many.
    // That is the sender's mistake, not a fault of the server. The ones multer
    // has no name for are noted in the log, in case one is a real fault.
    if (!known) console.warn(`[upload] the form could not be read: ${err.message}`);
    next(badRequest("Upload failed"));
  });
}
