import { badRequest, text } from "./http.js";

/**
 * A phone number as wa.me links need it: digits only, with the country code.
 * It may be typed the way people write numbers ("+995 599 12 34 56", "(599)
 * 12-34-56"), and a Georgian mobile number written the local way gets its 995
 * in front. Returns "" when nothing was entered; a text that is not a number
 * is refused as "bad_phone".
 */
export function phoneNumber(value) {
  const raw = text(value, { field: "Phone number", max: 40 });
  if (!raw) return "";
  // digits, and what people put between and around them; anything else is not a number
  if (!/^\+?[\d\s().-]+$/.test(raw)) throw badRequest("The phone number is not valid", "bad_phone");
  // "00" in front is the other way of writing "+"
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  const full = /^5\d{8}$/.test(digits) ? `995${digits}` : digits;
  // the length of a number with its country code (E.164)
  if (full.length < 8 || full.length > 15) throw badRequest("The phone number is not valid", "bad_phone");
  return full;
}
