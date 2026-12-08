import { cache } from "react";
import { apiOrigin } from "./api-url";
import type {
  AboutSection,
  Artist,
  BlogPost,
  BlogTopic,
  Course,
  Faq,
  Piercing,
  PiercingZone,
  PrivacyPolicy,
  SavedPainZone,
  Stat,
  Style,
  Tattoo,
  TattooFilters,
  ZoneBrief,
} from "./types";

/**
 * Reads from the backend API. Server Components only: the browser reaches the
 * same API through the /api rewrite in next.config.ts instead.
 *
 * Nothing here is cached, so what the admin panel changes shows on the next
 * page load. If the backend cannot be reached the lists come back empty and
 * the pages show their "nothing here yet" states rather than an error.
 *
 * A page about one record (an artist's profile, an article) is different: for
 * it "the backend did not answer" must not look like "there is no such
 * record", or a real page would be shown as "not found" and a search engine
 * visiting just then would be told to drop it. Those reads throw BackendError
 * when the backend fails, and the page shows its error state (app/[lang]/error.tsx).
 */

/** The backend's address: scheme and host, nothing after (see api-url.ts). */
export const API_URL = apiOrigin();

/**
 * How long the backend may take to answer, in milliseconds, before a page
 * stops waiting for it. A little longer than the backend itself waits for its
 * database (8 seconds), so that when the database is down it is the backend's
 * own answer that arrives and is logged.
 */
const PATIENCE = 10_000;

/** The backend could not be read: it is down, too slow, or answered with an error. */
export class BackendError extends Error {
  name = "BackendError";
}

/**
 * One read. `null` means the backend answered that the record does not exist;
 * when it could not be read at all, BackendError is thrown.
 */
async function read<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/api${path}`, { cache: "no-store", signal: AbortSignal.timeout(PATIENCE) });
    // "No such record" is the backend's own 404, which is JSON. A 404 page
    // from whatever stands at API_URL when the backend is not deployed there
    // says nothing about the record: that is a failure.
    if (res.status === 404 && /\bjson\b/i.test(res.headers.get("content-type") ?? "")) return null;
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  } catch (err) {
    // Not a failure: while the site is being built, Next ends a request-time
    // read this way so the page keeps its loading state. It must travel on.
    if ((err as { digest?: string } | null)?.digest === "HANGING_PROMISE_REJECTION") throw err;

    const name = err instanceof Error ? err.name : "";
    const reason =
      name === "TimeoutError"
        ? `no answer within ${PATIENCE / 1000} seconds`
        : err instanceof Error
          ? err.message
          : String(err);
    // "fetch failed" is all Node says when nothing answers at API_URL
    const hint =
      reason === "fetch failed"
        ? ` (cannot reach the backend at ${API_URL}; start it with "npm run dev" in backend/)`
        : "";
    // a visitor who left before the page was done ends its reads: nothing to report
    if (name !== "AbortError") console.error(`[api] GET ${path} failed: ${reason}${hint}`);
    throw new BackendError(`GET ${path} failed: ${reason}`);
  }
}

/**
 * For a part a page can do without: a read that failed counts as nothing
 * there. (Anything that is not a failed read, like Next's own signals while
 * the site is built, travels on.)
 */
export const orNothing = <T>(reading: Promise<T | null>): Promise<T | null> =>
  reading.catch((err: unknown) => {
    if (err instanceof BackendError) return null;
    throw err;
  });

/** A read for a list or an optional part: `null` when there is nothing, or the backend is down. */
const get = <T>(path: string) => orNothing(read<T>(path));

/** Every artist, in the order they were added, each with `tattooCount` and `piercingCount`. */
export const getArtists = async () => (await get<Artist[]>("/artists")) ?? [];

/**
 * Whether a piece of an address can name a record: a slug (the backend makes
 * them of a-z, 0-9 and "-") or an id (24 hex digits). Anything else has
 * nothing behind it and is not asked about: "." would read as the folder above
 * and bring back a whole list, and a very long address would be refused by the
 * backend in a way that looks like an outage, where "not found" is the answer.
 */
const isKey = (value: string) => /^[a-z0-9-]{1,100}$/i.test(value);

/**
 * One artist by the slug in their profile's address, with their `tattoos` and
 * `piercings`; `null` when there is no such artist. Throws BackendError when
 * the backend cannot be read. Asked once per page, however many parts of the
 * page ask (its <head> and its body both do).
 */
export const getArtist = cache((slug: string, style?: string, zone?: string) =>
  isKey(slug) ? read<Artist>(`/artists/${slug}${query({ style, zone })}`) : Promise.resolve(null),
);

/** `?a=1&b=2` from the values that are set; "" when none is. */
function query(values: Record<string, string | undefined>) {
  const set = Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1]));
  return set.length ? `?${new URLSearchParams(set)}` : "";
}

/** Every tattoo in the admin panel's order; with filters, one artist's (slug) or one style's. */
export const getTattoos = async (filters: { artist?: string; style?: string } = {}) =>
  (await get<Tattoo[]>(`/tattoos${query(filters)}`)) ?? [];

/** What the tattoo gallery's filters offer: the artists and styles that have tattoos. */
export const getTattooFilters = async () =>
  (await get<TattooFilters>("/tattoos/filters")) ?? { artists: [], styles: [] };

/** The tattoos picked in the admin panel for the home page, newest first. */
export const getFeaturedTattoos = async () => (await get<Tattoo[]>("/tattoos?featured=1")) ?? [];

export const getStyles = async () => (await get<Style[]>("/styles")) ?? [];

/** The piercing zones, each with its places and prices, in the order they were added. */
export const getPiercingZones = async () => (await get<PiercingZone[]>("/piercing/zones")) ?? [];

/** The pain map's zones the admin panel changed; the rest are shown as the site carries them. */
export const getPainZones = async () => (await get<SavedPainZone[]>("/pain-zones")) ?? [];

/** Every blog article, newest first. */
export const getBlogPosts = async () => (await get<BlogPost[]>("/blog/posts")) ?? [];

/** The blog's topics, in the order they were added, each with `postCount`. */
export const getBlogTopics = async () => (await get<BlogTopic[]>("/blog/topics")) ?? [];

/**
 * One article by the slug in its address; `null` when there is no such
 * article. Throws BackendError when the backend cannot be read. Asked once
 * per page, like `getArtist`.
 */
export const getBlogPost = cache((slug: string) =>
  isKey(slug) ? read<BlogPost>(`/blog/posts/${slug}`) : Promise.resolve(null),
);

/** The tattoo course; `null` while none has been posted. */
export const getCourse = () => get<Course>("/course");

/** The figures the home page shows about the studio, in the order the admin panel puts them in. */
export const getStats = async () => (await get<Stat[]>("/stats")) ?? [];

/** The home page's frequently asked questions, in the order the admin panel puts them in. */
export const getFaqs = async () => (await get<Faq[]>("/faqs")) ?? [];

/** The /about page's sections, in the order the admin panel puts them in. */
export const getAboutSections = async () => (await get<AboutSection[]>("/about/sections")) ?? [];

/**
 * The privacy policy's text as saved in the admin panel; `null` while there is
 * none and the site shows its standard one. Throws BackendError when the
 * backend cannot be read: the page then says so, rather than show the
 * standard text in place of the one the studio wrote.
 */
export const getPrivacy = () => read<PrivacyPolicy>("/privacy");

/** Piercing photos, newest first. */
export const getPiercings = async (filters: { zone?: string } = {}) =>
  (await get<Piercing[]>(`/piercings${query(filters)}`)) ?? [];

/** What the piercing gallery's filter offers: the zones that have piercing photos. */
export const getPiercingFilters = async () =>
  (await get<{ zones: ZoneBrief[] }>("/piercings/filters"))?.zones ?? [];

/**
 * Everything /sitemap.xml lists that comes from the backend. Read strictly:
 * when the backend cannot be read this throws (BackendError) and the sitemap
 * fails as a whole, so a crawler keeps the one it has and asks again, rather
 * than be handed a sitemap without the artists and the articles.
 */
export async function getSitemapLists() {
  const [artists, tattoos, piercings, posts] = await Promise.all([
    read<Artist[]>("/artists"),
    read<Tattoo[]>("/tattoos"),
    read<Piercing[]>("/piercings"),
    read<BlogPost[]>("/blog/posts"),
  ]);
  return { artists: artists ?? [], tattoos: tattoos ?? [], piercings: piercings ?? [], posts: posts ?? [] };
}
