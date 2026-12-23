/**
 * Google Analytics 4, which counts visits to the site. It runs only for a
 * visitor who allowed it in the cookie banner (components/Analytics.tsx):
 * until then no Google script is loaded and no cookie is set.
 *
 * The measurement ID is the studio's own property, the same one the earlier
 * website sent its visits to, so the counts carry on from where they were.
 * NEXT_PUBLIC_GA_MEASUREMENT_ID names another one, and set empty it turns
 * analytics off. A development server (`npm run dev`) leaves it off unless
 * that setting names one, so trying the site out does not count as visits.
 */
const STUDIO_MEASUREMENT_ID = "G-MSFKLW9V5K";

const fromEnv = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
export const measurementId =
  fromEnv !== undefined ? fromEnv.trim() : process.env.NODE_ENV === "production" ? STUDIO_MEASUREMENT_ID : "";

/**
 * Google Tag Manager, where the studio adds tags of its own (a button's
 * clicks, say) without a change to the site. It waits for the same consent.
 * Visits are already counted by the measurement ID above, so the container
 * must not hold a "Google tag" with that ID too: every visit would count twice.
 *
 * NEXT_PUBLIC_GTM_ID names the container ("GTM-..."), and set empty it leaves
 * Tag Manager out. Like the measurement ID, it is off on a development server
 * unless that setting names one.
 */
const STUDIO_GTM_ID = "GTM-M7HGPRMW";

const gtmFromEnv = process.env.NEXT_PUBLIC_GTM_ID;
export const gtmId =
  gtmFromEnv !== undefined ? gtmFromEnv.trim() : process.env.NODE_ENV === "production" ? STUDIO_GTM_ID : "";

/** Whether there is anything to ask the visitor's consent for. */
export const analyticsEnabled = Boolean(measurementId || gtmId);

/** What the visitor chose in the banner; null until they choose. */
export type Consent = "granted" | "denied" | null;

const KEY = "myst-analytics-consent";
const EVENT = "myst-consent-change";
/** the choice, for a browser that does not let the site keep it (it is asked again on the next visit) */
let remembered: Consent = null;

export function readConsent(): Consent {
  try {
    const value = localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : remembered;
  } catch {
    return remembered;
  }
}

/** Keeps the visitor's choice (null asks again) and starts or stops analytics to match. */
export function saveConsent(consent: Consent) {
  remembered = consent;
  try {
    if (consent) localStorage.setItem(KEY, consent);
    else localStorage.removeItem(KEY);
  } catch {
    // kept in `remembered` for this visit
  }
  if (consent !== "granted") stopAnalytics();
  window.dispatchEvent(new Event(EVENT));
}

/** For useSyncExternalStore: told when the choice changes, here or in another tab. */
export function onConsentChange(callback: () => void) {
  const fromStorage = (event: StorageEvent) => {
    if (event.key === KEY) callback();
  };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", fromStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", fromStorage);
  };
}

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let started = false;

function loadScript(src: string) {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

/**
 * Loads Google's scripts and counts this page. Pages opened after it inside
 * the site are counted by Google itself (the data stream's "enhanced
 * measurement" follows the address as it changes). Nothing is used for
 * advertising: the consent set here holds for Tag Manager's Google tags too.
 */
export function startAnalytics() {
  if (!analyticsEnabled) return;
  if (started) {
    window.gtag?.("consent", "update", { analytics_storage: "granted" });
    return;
  }
  started = true;
  window.dataLayer = window.dataLayer || [];
  // gtag.js reads the `arguments` objects themselves, as Google's own snippet pushes them
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  if (measurementId) {
    window.gtag("js", new Date());
    window.gtag("config", measurementId);
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`);
  }
  if (gtmId) {
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    loadScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`);
  }
}

/** After "Decline": nothing more is sent, and the cookies analytics set are deleted. */
function stopAnalytics() {
  if (started) window.gtag?.("consent", "update", { analytics_storage: "denied" });
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  if (names.length === 0) return;
  // Google sets them on the widest domain it can ("myststudio.net" for "www.myststudio.net")
  const parts = location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join(".")}`);
  for (const name of names) {
    for (const domain of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
  }
}
