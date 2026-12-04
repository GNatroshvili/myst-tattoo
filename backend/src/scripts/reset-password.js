import "dotenv/config";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { AdminPassword } from "../models/AdminPassword.js";

/**
 * For a forgotten admin password: `npm run password:reset`. Removes the
 * password set in the admin panel, so ADMIN_PASSWORD from .env is the
 * password again. Every browser is signed out. Safe to run again.
 */
await connectDB(env.mongoUri);
const { deletedCount } = await AdminPassword.deleteOne({ _id: "admin" });
console.log(
  deletedCount
    ? "[password] the password set in the admin panel was removed: sign in with ADMIN_PASSWORD from .env"
    : "[password] no password was set in the admin panel: ADMIN_PASSWORD from .env is already the password"
);
if (!env.adminPassword) console.warn("[password] ADMIN_PASSWORD is empty in .env: set it, or nobody can sign in");
await disconnectDB();
