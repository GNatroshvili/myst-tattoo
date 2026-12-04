import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

/** scrypt's work factors; kept in each hash, so they can be raised later without breaking old ones */
const COST = { N: 2 ** 15, r: 8, p: 1 };
const KEY_LENGTH = 64;
// scrypt needs 128 * N * r bytes; Node allows 32 MB unless told more
const MAX_MEMORY = 64 * 1024 * 1024;

/** A password in the form it is kept in the database: "scrypt$N$r$p$salt$key". */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, KEY_LENGTH, { ...COST, maxmem: MAX_MEMORY });
  return ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

/** Whether `password` is the one `stored` was made from. */
export async function verifyPassword(password, stored) {
  const [kind, N, r, p, salt, key] = String(stored).split("$");
  if (kind !== "scrypt" || !salt || !key) return false;
  const expected = Buffer.from(key, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: MAX_MEMORY,
  });
  return timingSafeEqual(actual, expected);
}

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

/**
 * What a new admin password still lacks, as codes: "length" (8 characters at
 * least), "upper", "lower" (a capital and a small letter), "symbol" (a
 * character that is neither a letter nor a digit nor a space). Empty when it
 * is good. Georgian letters count as small ones (Unicode puts their rare
 * capitals, Mtavruli, apart), so in practice the capital is a Latin one.
 */
export function passwordProblems(password) {
  const problems = [];
  const length = [...password].length;
  if (length < PASSWORD_MIN || length > PASSWORD_MAX) problems.push("length");
  if (!/\p{Lu}/u.test(password)) problems.push("upper");
  if (!/\p{Ll}/u.test(password)) problems.push("lower");
  if (!/[^\p{L}\p{N}\s]/u.test(password)) problems.push("symbol");
  return problems;
}
