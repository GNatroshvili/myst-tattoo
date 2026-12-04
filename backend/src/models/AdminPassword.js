import mongoose from "mongoose";

/**
 * The admin password set in the admin panel, hashed (utils/password.js).
 * There is at most one record. While there is none, ADMIN_PASSWORD from the
 * environment is the password; `npm run password:reset` removes the record to
 * go back to it.
 */
const adminPasswordSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "admin" },
    hash: { type: String, required: true },
  },
  { timestamps: true }
);

export const AdminPassword = mongoose.model("AdminPassword", adminPasswordSchema);
