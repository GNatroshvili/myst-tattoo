import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { AdminPassword } from "../models/AdminPassword.js";
import { LoginAttempt } from "../models/LoginAttempt.js";
import { HttpError } from "../utils/http.js";
import { hashPassword, verifyPassword } from "../utils/password.js";

/**
 * Admin sign-in. There is one admin and one password: the one set in the
 * admin panel (kept hashed in the database), or ADMIN_PASSWORD while none has
 * been set there. A correct password earns a signed cookie that lasts a week;
 * every request that changes data must carry it.
 *
 * Nothing about a session is kept on the server. Signing out removes the
 * cookie from that browser; a copy of it kept elsewhere stays good until its
 * week is over, or until the password or SESSION_SECRET is changed.
 */

export const SESSION_COOKIE = "myst_admin";
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** The hash of the password set in the admin panel, or null while ADMIN_PASSWORD is the password. */
async function storedPassword() {
  return (await AdminPassword.findById("admin").lean())?.hash ?? null;
}

/**
 * What cookies are signed with: the secret and the password together. So
 * changing either one signs every browser out, and a cookie handed out under
 * an old password stops working along with that password.
 */
const signingKey = (stored) =>
  createHmac("sha256", env.sessionSecret)
    .update(stored ? `stored:${stored}` : env.adminPassword)
    .digest();

const sign = (stored, value) => createHmac("sha256", signingKey(stored)).update(value).digest("base64url");

/** Compares two strings without leaking, through timing, how much of them matched. */
function same(a, b) {
  const hash = (value) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** Whether both values sign-in needs are set in the environment (checked when the server starts). */
export const loginConfigured = () => Boolean(env.adminPassword && env.sessionSecret);

/** Sign-in works once there is a secret and a password: one set in the panel, or ADMIN_PASSWORD. */
async function credentials() {
  const stored = await storedPassword();
  return { stored, ready: Boolean(env.sessionSecret && (stored || env.adminPassword)) };
}

export const loginReady = async () => (await credentials()).ready;

export async function passwordMatches(password) {
  const { stored, ready } = await credentials();
  if (!ready || typeof password !== "string") return false;
  return stored ? verifyPassword(password, stored) : same(password, env.adminPassword);
}

/**
 * Makes `password` the admin password. Every browser that was signed in is
 * signed out, since cookies are signed with the password (see signingKey).
 */
export async function setPassword(password) {
  const hash = await hashPassword(password);
  await AdminPassword.findByIdAndUpdate("admin", { hash }, { upsert: true });
}

/** "v2.<expiry>.<signature>" (v1 was signed with the secret alone) */
async function createToken() {
  const { stored } = await credentials();
  const body = `v2.${Date.now() + WEEK}`;
  return `${body}.${sign(stored, body)}`;
}

async function tokenValid(token) {
  if (typeof token !== "string") return false;
  const { stored, ready } = await credentials();
  if (!ready) return false;
  const cut = token.lastIndexOf(".");
  if (cut === -1) return false;
  const body = token.slice(0, cut);
  const [version, expiry] = body.split(".");
  return version === "v2" && same(token.slice(cut + 1), sign(stored, body)) && Number(expiry) > Date.now();
}

function readCookie(req, name) {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const at = part.indexOf("=");
    if (at !== -1 && part.slice(0, at).trim() === name) {
      try {
        return decodeURIComponent(part.slice(at + 1).trim());
      } catch {
        // it cannot be decoded, so it is not a value this server wrote: look
        // at the next cookie of that name instead of failing the request
        continue;
      }
    }
  }
  return null;
}

/**
 * How the cookie is set, and so how it has to be named again to remove it.
 * `secure` keeps it off plain HTTP: on a real server (NODE_ENV=production),
 * and whenever the request itself came in over HTTPS, so a server whose
 * NODE_ENV was left at "development" is covered too. It stays off for plain
 * HTTP on a developer's machine, where a browser would not keep such a cookie.
 */
const cookieOptions = (req) => ({
  httpOnly: true,
  sameSite: "lax",
  secure: env.isProduction || req.secure,
  path: "/",
});

export async function startSession(req, res) {
  res.cookie(SESSION_COOKIE, await createToken(), { ...cookieOptions(req), maxAge: WEEK });
}

/** Removes the cookie from this browser, naming it exactly as it was set. */
export function endSession(req, res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions(req));
}

export const isAdmin = (req) => tokenValid(readCookie(req, SESSION_COOKIE));

/** Lets the request through only when it carries a valid admin session. */
export async function requireAdmin(req, _res, next) {
  if (!(await isAdmin(req))) throw new HttpError(401, "Sign in to do this", "signed_out");
  next();
}

/* ---------- sign-in attempts ---------- */

const MAX_ATTEMPTS = 8;
const WINDOW = 15 * 60 * 1000;

const address = (req) => req.ip ?? "unknown";

/**
 * Counts this try and returns how many the address has made in its running 15
 * minutes, this one included. Counting and reading are one step for the
 * database, so tries that arrive at the same moment each get a number of
 * their own instead of all reading the same one.
 */
async function countTry(req) {
  const _id = address(req);
  const now = new Date();
  // A record whose time is up does not match, so the count starts again in a
  // new record: the first try of the next 15 minutes creates it.
  const addOne = () =>
    LoginAttempt.findOneAndUpdate(
      { _id, resetAt: { $gt: now } },
      { $inc: { count: 1 }, $setOnInsert: { resetAt: new Date(now.getTime() + WINDOW) } },
      { upsert: true, returnDocument: "after" }
    );

  for (let collisions = 0; ; collisions += 1) {
    try {
      return (await addOne()).count;
    } catch (err) {
      // 11000: the record could not be created because the address still has
      // one. Either its time is up and MongoDB has not removed it yet (it
      // clears such records about once a minute), or another try created it
      // at this very moment. Remove the first kind and count again; the second
      // kind is simply found this time. Tries racing each other over one
      // expired record can collide once more, so a second repeat is allowed.
      if (err?.code !== 11000 || collisions === 2) throw err;
      await LoginAttempt.deleteOne({ _id, resetAt: { $lte: now } });
    }
  }
}

/**
 * Stops password guessing: eight tries from one address, then a wait until
 * its 15 minutes are over. A try is counted before its password is looked at,
 * and one over the limit is refused without looking, even if it is right.
 */
export async function limitLogins(req, _res, next) {
  // while sign-in is switched off there is nothing to guess: the request is
  // refused further on, with the reason
  if (!(await loginReady())) return next();
  if ((await countTry(req)) > MAX_ATTEMPTS) {
    throw new HttpError(429, "Too many attempts. Try again in a few minutes.", "too_many_attempts");
  }
  next();
}

/** A right password wipes the address's count. */
export async function clearFailedLogins(req) {
  await LoginAttempt.deleteOne({ _id: address(req) });
}
