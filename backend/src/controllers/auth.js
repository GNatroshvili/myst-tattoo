import {
  clearFailedLogins,
  endSession,
  isAdmin,
  loginReady,
  passwordMatches,
  setPassword,
  startSession,
} from "../middleware/auth.js";
import { HttpError, badRequest } from "../utils/http.js";
import { passwordProblems } from "../utils/password.js";

/** The try itself was counted on the way in (limitLogins, see the routes). */
export async function login(req, res) {
  if (!(await loginReady())) {
    throw new HttpError(
      503,
      "Admin sign-in is not set up: add ADMIN_PASSWORD and SESSION_SECRET to .env",
      "login_not_configured"
    );
  }
  if (!(await passwordMatches(req.body?.password))) {
    throw new HttpError(401, "Wrong password", "wrong_password");
  }
  await clearFailedLogins(req);
  await startSession(req, res);
  res.json({ admin: true });
}

/** Signs this browser out. A copy of the cookie kept elsewhere is not affected (see middleware/auth.js). */
export function logout(req, res) {
  endSession(req, res);
  res.json({ admin: false });
}

/** Tells the admin panel whether this browser is signed in. */
export async function me(req, res) {
  res.json({ admin: await isAdmin(req) });
}

/**
 * Changes the admin password: `current`, the one in use, and `password`, the
 * new one (8 characters at least, with a capital letter, a small letter and a
 * symbol; see passwordProblems). Every other browser is signed out; this one
 * gets a new cookie and stays in. Guesses at `current` are counted like
 * sign-in attempts (limitLogins, see the routes).
 */
export async function changePassword(req, res) {
  const { current, password } = req.body ?? {};
  if (!(await passwordMatches(current))) {
    throw new HttpError(400, "The current password is wrong", "wrong_current_password");
  }
  await clearFailedLogins(req);
  if (typeof password !== "string") throw badRequest("Type the new password");
  const problems = passwordProblems(password);
  if (problems.length > 0) {
    throw new HttpError(
      400,
      "The new password needs 8 characters or more, a capital letter, a small letter and a symbol",
      "weak_password",
      { problems }
    );
  }
  if (password === current) {
    throw new HttpError(400, "The new password is the same as the current one", "same_password");
  }
  await setPassword(password);
  await startSession(req, res);
  res.json({ changed: true });
}
