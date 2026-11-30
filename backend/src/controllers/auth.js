import {
  clearFailedLogins,
  endSession,
  isAdmin,
  loginConfigured,
  passwordMatches,
  startSession,
} from "../middleware/auth.js";
import { HttpError } from "../utils/http.js";

/** The try itself was counted on the way in (limitLogins, see the routes). */
export async function login(req, res) {
  if (!loginConfigured()) {
    throw new HttpError(
      503,
      "Admin sign-in is not set up: add ADMIN_PASSWORD and SESSION_SECRET to .env",
      "login_not_configured"
    );
  }
  if (!passwordMatches(req.body?.password)) {
    throw new HttpError(401, "Wrong password", "wrong_password");
  }
  await clearFailedLogins(req);
  startSession(req, res);
  res.json({ admin: true });
}

/** Signs this browser out. A copy of the cookie kept elsewhere is not affected (see middleware/auth.js). */
export function logout(req, res) {
  endSession(req, res);
  res.json({ admin: false });
}

/** Tells the admin panel whether this browser is signed in. */
export function me(req, res) {
  res.json({ admin: isAdmin(req) });
}
