import { revalidateTag } from "next/cache";
import { API_URL } from "@/lib/api";
import { STUDIO_TAG } from "@/lib/studio";

/**
 * POST /admin/refresh: the admin panel calls it after saving the studio's
 * phone number. The pages keep that number between requests (lib/studio.ts);
 * this drops what they keep, so the next page load reads the new one.
 *
 * Only for a signed-in admin: the request's cookie is shown to the backend,
 * which says whether it is an admin session.
 */
export async function POST(request: Request) {
  let admin = false;
  try {
    const res = await fetch(`${API_URL}/api/auth/me`, {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    admin = res.ok && ((await res.json()) as { admin?: boolean }).admin === true;
  } catch {
    return Response.json({ message: "The backend could not be reached" }, { status: 502 });
  }
  if (!admin) return Response.json({ message: "Sign in first" }, { status: 401 });

  // nothing stale is served after this: the next request waits for the new number
  revalidateTag(STUDIO_TAG, { expire: 0 });
  return Response.json({ refreshed: true });
}
