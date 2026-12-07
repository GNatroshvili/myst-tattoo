/**
 * Central place for studio details and navigation.
 * Values prefixed NEXT_PUBLIC_ can be overridden from .env.local.
 * Everything a visitor reads lives in lib/i18n/dictionaries instead.
 *
 * The phone number here is the one the site carries. The admin panel can set
 * another, which then takes its place on every page (lib/studio.ts): pages
 * ask `getStudioContact` for the number, and this one is what they get while
 * none is saved there, or the backend cannot be read.
 */
/** The studio's WhatsApp number, used when NEXT_PUBLIC_WHATSAPP_NUMBER is not set. */
const WHATSAPP_NUMBER = "995505052449";

/**
 * A number (digits with the country code) as people read it: a Georgian one
 * grouped the way the studio's Google profile shows it, "+995 505 05 24 49";
 * any other as "+" and its digits.
 */
export function phoneDisplay(digits: string) {
  const georgian = /^995(\d{3})(\d{2})(\d{2})(\d{2})$/.exec(digits);
  return georgian ? `+995 ${georgian.slice(1).join(" ")}` : `+${digits}`;
}

/**
 * A number as wa.me links need it: digits only, with the country code. Spaces,
 * "+" and dashes are dropped, and a Georgian mobile number written the local
 * way ("599 21 01 85") gets its 995 in front. An empty setting falls back to
 * the studio's number above.
 */
function whatsappNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  const full = /^5\d{8}$/.test(digits) ? `995${digits}` : digits;
  // the made-up number this project's example settings used to carry: a
  // deployment still set to it gets the studio's real one
  return full === "995555000000" ? WHATSAPP_NUMBER : full;
}

export const site = {
  name: "Myst Tattoo Studio",
  shortName: "Myst",
  /**
   * Other ways the studio's name is written and searched for: its name on
   * Google Maps, the short form, and the Georgian spellings. Search engines
   * are told these are the same studio (lib/seo.ts); the pages do not show them.
   */
  alternateNames: ["Myst Tattoo Studio Tbilisi", "MYST Tattoo", "მისტ ტატუ სტუდია", "მისტის ტატუ სტუდია"],
  /** international format, digits only, e.g. 995505052449 */
  whatsappNumber: whatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || WHATSAPP_NUMBER),
  instagram: [
    // the studio's own account comes first: the "Instagram DM" button writes to it
    { handle: "@myst.tattoostudio", url: "https://www.instagram.com/myst.tattoostudio/" },
    { handle: "@myst.piercings", url: "https://instagram.com/myst.piercings" },
  ],
  timeZone: "Asia/Tbilisi",
  /**
   * Where the studio is and when it is open, exactly as its Google Business
   * Profile lists them (checked on 30 November 2026). The footer shows the
   * address, and the pages describe the studio to search engines with all of
   * it (lib/seo.ts), so a search for the studio and the site agree. When the
   * profile changes, change it here too. The footer shows the address, the
   * hours and the phone number on every page: what the pages tell search
   * engines about the studio is also there for visitors to read.
   */
  phone: `+${WHATSAPP_NUMBER}`,
  /** the same number as people read it, grouped the way the profile shows it */
  phoneDisplay: phoneDisplay(WHATSAPP_NUMBER),
  address: {
    street: { en: "23 Akaki Shanidze St", ka: "აკაკი შანიძის ქ. 23" },
    city: { en: "Tbilisi", ka: "თბილისი" },
    postalCode: "0179",
    /** ISO 3166 code */
    country: "GE",
  },
  location: { lat: 41.7059591, lng: 44.7804844 },
  /** every day of the week, on the studio's own clock */
  hours: { opens: "12:00", closes: "21:00" },
  /** the studio's place on Google Maps */
  mapUrl: "https://maps.google.com/?cid=482588219411447119",
} as const;

/** Main navigation; `key` picks the label from the dictionary's `nav` section. */
export const nav = [
  { key: "home", href: "/" },
  { key: "about", href: "/about" },
  { key: "artists", href: "/artists" },
  { key: "tattoos", href: "/tattoos" },
  { key: "piercing", href: "/piercing" },
  { key: "course", href: "/course" },
  { key: "blog", href: "/blog" },
] as const;

/**
 * The address that opens a private chat with the account: in the app on a
 * phone, on instagram.com otherwise (after signing in, if the visitor is not).
 * It is where Instagram's short ig.me links lead; the short domain itself does
 * not open for everyone, so the button goes to instagram.com directly.
 */
export function instagramDmUrl(handle: string) {
  return `https://www.instagram.com/m/${handle.replace(/^@/, "")}`;
}
