import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** The commit this copy was deployed from: scripts/deploy.sh writes it to REVISION. */
function deployedRevision() {
  try {
    return readFileSync(path.join(root, "REVISION"), "utf8").trim() || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Everything the server reads from the environment, in one place.
 * See .env.example for what each value means.
 */
export const env = {
  port: Number(process.env.PORT) || 5000,
  isProduction: process.env.NODE_ENV === "production",
  /** Set by Vercel itself: the server runs there as a function, with no lasting disk. */
  onVercel: Boolean(process.env.VERCEL),
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/myst-tattoo",
  clientOrigins: process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(",").map((s) => s.trim())
    : "*",

  /** The one password that opens the admin panel. Empty = nobody can log in. */
  adminPassword: process.env.ADMIN_PASSWORD || "",
  /** Signs the admin session cookie, together with the password. Empty = nobody can log in. */
  sessionSecret: process.env.SESSION_SECRET || "",

  /** Where uploaded photos are kept on disk. */
  uploadDir: path.resolve(root, process.env.UPLOAD_DIR || "uploads"),
  /**
   * Whether a Vercel Blob store is connected. Connecting one adds its
   * credentials to the environment; photos then go there instead of the disk.
   */
  blobConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID),

  /**
   * The commit this copy runs, when it was put in place by scripts/deploy.sh.
   * /api/health shows it, so a deploy can be checked from outside.
   */
  revision: deployedRevision(),
};
