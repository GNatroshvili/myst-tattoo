import mongoose from "mongoose";

/**
 * The sign-in tries made from one address in its running 15 minutes. Kept in
 * the database (not in the server's memory) so the count holds when the
 * server runs as several short-lived copies. A record deletes itself once its
 * time is up, and a right password deletes it at once.
 */
const loginAttemptSchema = new mongoose.Schema({
  /** the visitor's address */
  _id: { type: String },
  /** tries since the record began; every try is counted before its password is looked at */
  count: { type: Number, required: true },
  /** when the count starts again; MongoDB removes the record at this time */
  resetAt: { type: Date, required: true, expires: 0 },
});

export const LoginAttempt = mongoose.model("LoginAttempt", loginAttemptSchema);
