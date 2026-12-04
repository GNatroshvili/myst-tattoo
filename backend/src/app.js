import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { dbProblem, ready } from "./config/db.js";
import { env } from "./config/env.js";
import { BODY_MAX as COURSE_TEXT_MAX } from "./models/Course.js";
import { BODY_MAX as PRIVACY_TEXT_MAX } from "./models/Privacy.js";
import api from "./routes/index.js";
import { HttpError } from "./utils/http.js";
import { storage } from "./utils/storage.js";

/**
 * The Express app. Run directly it is started by server.js; on Vercel this
 * file is the entry point and the app is loaded on demand as a function.
 */
const app = express();

// The site sits in front of this server and forwards requests to it, so the
// visitor's address can only arrive in a header (X-Forwarded-For). On Vercel,
// Vercel's own network writes that header. Anywhere else it is believed only
// when the request comes from this same machine, where the site runs. The site
// itself adds no address and passes the header on just as it came, so there a
// reverse proxy in front of the site has to write the visitor's address into
// it: see DEPLOY.md, "Another host".
app.set("trust proxy", env.onVercel ? true : "loopback");

/**
 * The most JSON one request may carry, in bytes. The largest the admin panel
 * sends is the course or the privacy policy, whose text may be BODY_MAX
 * characters long in each of the two languages, and a character takes at most
 * six bytes in JSON (a Georgian letter takes three). Twice that worst case
 * leaves room for everything else in a request. Express's own limit of 100 KB
 * refused long Georgian texts.
 */
const LONGEST_TEXTS = 2 * 6 * Math.max(COURSE_TEXT_MAX, PRIVACY_TEXT_MAX);
const JSON_LIMIT = 2 * LONGEST_TEXTS;

// --- Core middleware ---
app.use(cors({ origin: env.clientOrigins, credentials: true }));
app.use(express.json({ limit: JSON_LIMIT }));
app.use(express.urlencoded({ extended: true }));
// A request with no body, or with one that is neither JSON nor a form, leaves
// `req.body` unset. The handlers read fields from it, so they get an empty one:
// such a request is then refused for what it lacks instead of crashing.
app.use((req, _res, next) => {
  req.body ??= {};
  next();
});

// --- Uploaded photos kept on disk ---
// File names are random and never reused, so browsers may keep them forever.
// (Photos kept in Vercel Blob are served by Blob itself; see utils/storage.js.)
app.use("/uploads", express.static(env.uploadDir, { maxAge: "365d", immutable: true, index: false }));

// --- Health check ---
// Waits for the database (a few seconds at most) and reports what is true: on
// Vercel the app is paused between requests, so a connection left to finish
// "in the background" would never be seen finishing.
app.get("/api/health", async (_req, res) => {
  const problem = await ready().then(
    () => null,
    (err) => dbProblem(err)
  );
  res.json({
    status: "ok",
    service: "myst-tattoo-backend",
    db: problem ? "unreachable" : mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    // why, in plain words, when the database cannot be reached
    dbProblem: problem ?? undefined,
    photos: storage,
    // the commit running here, when it was deployed by scripts/deploy.sh
    revision: env.revision,
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// --- API routes ---
// Every route needs the database: wait until it is connected, and say so
// plainly when it cannot be reached instead of letting each query time out.
app.use("/api", async (_req, _res, next) => {
  try {
    await ready();
  } catch (err) {
    throw new HttpError(503, `The database cannot be reached: ${dbProblem(err)}`, "db_down");
  }
  next();
});
app.use("/api", api);

// --- 404 ---
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// --- Error handler ---
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  // Two saves of the same thing met. The database kept one and refused the
  // other, which would have doubled something that must be unique (11000), or
  // the record changed under a save that was on its way (VersionError). Nothing
  // is broken: the request goes through when it is made again.
  if (err?.code === 11000 || err?.name === "VersionError") {
    console.warn(`[api] two saves collided: ${err.message}`);
    return res.status(409).json({
      message: "This was saved from somewhere else at the same moment. Reload and try again.",
      code: "conflict",
    });
  }

  // mongoose's own complaints about bad input are the client's mistake, not ours
  const status = err.status || (err.name === "ValidationError" || err.name === "CastError" ? 400 : 500);
  // an error raised on purpose (HttpError) explains itself; anything else is a
  // bug, logged here and kept from the visitor
  const known = Boolean(err.status);
  if (!known && status >= 500) console.error(err);
  res.status(status).json({
    message: known || status < 500 ? err.message : "Internal server error",
    code: err.code,
    details: err.details,
  });
});

export default app;
