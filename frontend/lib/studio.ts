import { cacheLife, cacheTag } from "next/cache";
import { apiOrigin } from "./api-url";
import { phoneDisplay, site } from "./site";

/**
 * The studio's phone number. The admin panel can set it ("Contact"), and the
 * number saved there is the one every page uses: the WhatsApp buttons and
 * forms, the footer, and what search engines are told. While none is saved,
 * or the backend cannot be read, it is the number the site carries
 * (lib/site.ts).
 *
 * Server Components only. Unlike the other reads from the backend
 * (lib/api.ts), this one is kept between requests: the number stands in the
 * footer of every page, so it is part of the page as it is built, not a part
 * that streams in later. Saving a number in the admin panel drops the kept
 * answer (app/admin/refresh), so the next page load shows the new one.
 */

/** Names the kept answer, for dropping it when the admin panel saves another number. */
export const STUDIO_TAG = "studio";

/** How long an answer is good for, in seconds, if nothing drops it sooner: a second way for a change to arrive. */
const FRESH_FOR = 5 * 60;

/** The number saved in the admin panel, digits with the country code; `null` when there is none. */
async function savedNumber(): Promise<string | null> {
  "use cache";
  cacheTag(STUDIO_TAG);

  try {
    const res = await fetch(`${apiOrigin()}/api/studio`, { signal: AbortSignal.timeout(8000) });
    // a backend older than this setting has no such address: no number is saved
    if (!res.ok && res.status !== 404) throw new Error(`${res.status} ${res.statusText}`);
    const { phone } = res.ok ? ((await res.json()) as { phone?: string }) : {};
    cacheLife({ stale: FRESH_FOR, revalidate: FRESH_FOR, expire: 24 * 60 * 60 });
    return phone?.replace(/\D/g, "") || null;
  } catch (err) {
    // A failure is kept for a minute only: the pages show the site's own
    // number meanwhile, and the saved one is back soon after the backend is.
    console.error(`[api] GET /studio failed: ${err instanceof Error ? err.message : String(err)}`);
    cacheLife("minutes");
    return null;
  }
}

/** The number in the three forms the pages need it. */
export type StudioContact = {
  /** for wa.me links: digits with the country code */
  whatsapp: string;
  /** for "tel:" links and search engines: "+" and the digits */
  tel: string;
  /** as people read it: "+995 505 05 24 49" */
  display: string;
};

/** The studio's number: the one saved in the admin panel, or the site's own. */
export async function getStudioContact(): Promise<StudioContact> {
  const saved = await savedNumber();
  return saved
    ? { whatsapp: saved, tel: `+${saved}`, display: phoneDisplay(saved) }
    : { whatsapp: site.whatsappNumber, tel: site.phone, display: site.phoneDisplay };
}
