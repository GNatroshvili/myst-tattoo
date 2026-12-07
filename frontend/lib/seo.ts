import type { Metadata } from "next";
import { defaultLocale, localePath, localeTags, locales, type Locale } from "./i18n/config";
import { site } from "./site";
import { siteOrigin } from "./site-url";
import type { StudioContact } from "./studio";
import type { Photo } from "./types";

/**
 * What search engines and link previews are told about a page.
 *
 * `pageMetadata` writes a page's <head>: its title and description, the one
 * address it is known by ("canonical"), the same page in the other language
 * ("hreflang") and the card a shared link shows. The functions under it
 * describe the studio and its pages as schema.org data, which `JsonLd`
 * (components/JsonLd.tsx) puts on the page.
 *
 * Every address here starts with the site's public one (lib/site-url.ts), the
 * same one /sitemap.xml is written with, so the two always agree.
 */

/** The picture a shared link shows when the page has none of its own (public/images/og.jpg). */
export const shareImage = {
  url: "/images/og.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
};

/** A full address for a path or a photo: "/uploads/a.webp" gets the site in front, a full one stays. */
export const absoluteUrl = (path: string) => new URL(path, siteOrigin()).href;

/** The full address of a page in one language: ("ka", "/artists") → "https://…/ka/artists". */
export const pageUrl = (lang: Locale, path = "/") => `${siteOrigin()}${localePath(lang, path)}`;

type ShareImage = { url: string; width?: number; height?: number; alt?: string; type?: string };

/** A stored photo as a link preview's picture. */
export const photoImage = (photo: Photo, alt: string): ShareImage => ({
  url: absoluteUrl(photo.full),
  width: photo.width || undefined,
  height: photo.height || undefined,
  alt,
});

type PageMeta = {
  lang: Locale;
  /** the page's path without the language: "/", "/artists", "/blog/<slug>" */
  path: string;
  title: string;
  description: string;
  /** the title as it is, without the studio's name added after it (the home page) */
  absoluteTitle?: boolean;
  /**
   * The languages the page is written in; both, unless said otherwise. A page
   * written in one language shows that text on both sites: the other site's
   * copy then names the written one as the page to list.
   */
  langs?: readonly Locale[];
  /** the picture for link previews; the studio's own when the page has none */
  image?: ShareImage | null;
  /** what the page is, for link previews */
  kind?: "website" | "article" | "profile";
  /** for an article: when it was written and last changed (ISO dates), and its topic */
  article?: { published: string; modified?: string; section?: string };
  /** asks search engines to leave the page out (the booking form) */
  hidden?: boolean;
};

/**
 * A page's <head>. Next.js replaces the layout's `openGraph`, `twitter` and
 * `alternates` whole when a page sets them, so each is written in full here.
 */
export function pageMetadata({
  lang,
  path,
  title,
  description,
  absoluteTitle = false,
  langs = locales,
  image,
  kind = "website",
  article,
  hidden = false,
}: PageMeta): Metadata {
  const written = langs.length > 0 ? langs : locales;
  // listed where it is written; a copy on the other site points there
  const canonical = pageUrl(written.includes(lang) ? lang : written[0], path);
  const languages: Record<string, string> = Object.fromEntries(written.map((l) => [l, pageUrl(l, path)]));
  // an address without a language opens the default one
  if (written.includes(defaultLocale)) languages["x-default"] = pageUrl(defaultLocale, path);

  const picture = image ?? { ...shareImage, alt: site.name };
  const shown = { title, description, images: [picture] };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    // a page kept out of search results is not offered in another language either
    alternates: hidden ? { canonical } : { canonical, languages },
    openGraph: {
      ...shown,
      url: canonical,
      siteName: site.name,
      locale: localeTags[lang].og,
      alternateLocale: written.filter((l) => l !== lang).map((l) => localeTags[l].og),
      ...(kind === "article" && article
        ? {
            type: "article",
            publishedTime: article.published,
            modifiedTime: article.modified,
            section: article.section,
          }
        : { type: kind }),
    },
    twitter: { card: "summary_large_image", ...shown },
    ...(hidden && { robots: { index: false, follow: false } }),
  };
}

/* ---------- schema.org ---------- */

type Thing = Record<string, unknown>;

/** The names the two things every page mentions are known by, so other data can point at them. */
const studioId = () => `${siteOrigin()}/#studio`;
const websiteId = () => `${siteOrigin()}/#website`;

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/**
 * The studio itself: what it is, where, when it is open and how to reach it.
 * Everything comes from lib/site.ts, which mirrors the studio's Google
 * Business Profile, but the phone number (`contact`): that one the admin
 * panel can change (lib/studio.ts). Its rating on Google is deliberately not repeated here:
 * search engines only accept ratings a site has collected itself.
 */
export function studioData(lang: Locale, description: string, contact: StudioContact): Thing {
  return {
    "@type": "TattooParlor",
    "@id": studioId(),
    name: site.name,
    alternateName: site.alternateNames,
    description,
    // one address on every page, in either language: the studio is one thing
    url: pageUrl(defaultLocale),
    logo: absoluteUrl("/icon2.png"),
    image: absoluteUrl(shareImage.url),
    telephone: contact.tel,
    // bookings are agreed in a chat: the same number, on WhatsApp
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "reservations",
      telephone: contact.tel,
      url: `https://wa.me/${contact.whatsapp}`,
      availableLanguage: ["en", "ka"],
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street[lang],
      addressLocality: site.address.city[lang],
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.location.lat, longitude: site.location.lng },
    hasMap: site.mapUrl,
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: weekdays, opens: site.hours.opens, closes: site.hours.closes },
    ],
    areaServed: { "@type": "City", name: site.address.city[lang] },
    sameAs: [...site.instagram.map((account) => account.url), site.mapUrl],
  };
}

/**
 * The studio named in other data (an article's author and publisher). The full
 * description is in another block of the page (the layout's), so the reference
 * carries the name too, for readers that do not join the two.
 */
const studioRef = (): Thing => ({ "@type": "TattooParlor", "@id": studioId(), name: site.name, url: pageUrl(defaultLocale) });

/** An address without what does not change where it leads ("https://www.", a final "/", capitals), to compare two. */
const plainUrl = (url: string) => url.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
/** The studio's own Instagram accounts, compared that way. */
const studioAccounts = new Set<string>(site.instagram.map((account) => plainUrl(account.url)));

/** The website as a whole, in both of its languages. */
export function websiteData(): Thing {
  return {
    "@type": "WebSite",
    "@id": websiteId(),
    url: `${siteOrigin()}/`,
    name: site.name,
    alternateName: site.alternateNames,
    inLanguage: [...locales],
    publisher: { "@id": studioId() },
  };
}

/**
 * The way to a page from the home page, for the trail a search result shows:
 * each step is a name and the page's path ("Artists", "/artists").
 */
export function breadcrumbData(lang: Locale, steps: { name: string; path: string }[]): Thing {
  return {
    "@type": "BreadcrumbList",
    itemListElement: steps.map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: step.name,
      item: pageUrl(lang, step.path),
    })),
  };
}

/** Questions with their answers (the home page's FAQ). */
export function faqData(items: { question: string; answer: string }[]): Thing {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** One of the studio's artists. */
export function artistData({
  lang,
  path,
  name,
  otherName,
  jobTitle,
  description,
  photo,
  instagramUrl,
  styles,
}: {
  lang: Locale;
  path: string;
  name: string;
  /** the nickname as the other site writes it */
  otherName?: string;
  jobTitle: string;
  description?: string;
  photo?: Photo | null;
  instagramUrl?: string;
  styles: string[];
}): Thing {
  // An account of the studio's own is not this person's profile elsewhere.
  const ownAccount = instagramUrl && !studioAccounts.has(plainUrl(instagramUrl)) ? instagramUrl : undefined;
  return {
    "@type": "Person",
    // the same person on both sites, so one name for them in both languages
    "@id": `${pageUrl(defaultLocale, path)}#artist`,
    name,
    ...(otherName && otherName !== name && { alternateName: otherName }),
    jobTitle,
    ...(description && { description }),
    ...(photo && { image: absoluteUrl(photo.full) }),
    url: pageUrl(lang, path),
    worksFor: { "@id": studioId() },
    workLocation: { "@id": studioId() },
    ...(styles.length > 0 && { knowsAbout: styles }),
    ...(ownAccount && { sameAs: [ownAccount] }),
  };
}

/** One blog article. The studio is both who wrote it and who published it. */
export function articleData({
  lang,
  path,
  title,
  description,
  image,
  published,
  modified,
  section,
}: {
  lang: Locale;
  path: string;
  title: string;
  description: string;
  image: Photo;
  published: string;
  modified?: string;
  section?: string;
}): Thing {
  const url = pageUrl(lang, path);
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: title,
    description,
    image: [absoluteUrl(image.full)],
    datePublished: published,
    dateModified: modified || published,
    ...(section && { articleSection: section }),
    inLanguage: lang,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: studioRef(),
    publisher: studioRef(),
    isPartOf: { "@id": websiteId() },
  };
}

/**
 * The text of a <script type="application/ld+json">: the things as one graph.
 * "<" is written as its code, so text from the admin panel cannot close the
 * script it sits in.
 */
export function jsonLdText(things: Thing[]) {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": things }).replace(/</g, "\\u003c");
}
