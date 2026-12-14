import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@/components/Analytics";
import { JsonLd } from "@/components/JsonLd";
import { hasLocale, locales, localeTags } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { shareImage, studioData, websiteData } from "@/lib/seo";
import { site } from "@/lib/site";
import { siteOrigin } from "@/lib/site-url";
import { getStudioContact } from "@/lib/studio";
import { fontVariables } from "../fonts";
import "../globals.css";

/**
 * The code Google Search Console gave the studio ("HTML tag" method) to prove
 * that myststudio.net is its site. Google reads it again from time to time, so
 * it stays in the pages. GOOGLE_SITE_VERIFICATION names another one, and set
 * empty it leaves the tag out.
 */
const STUDIO_GOOGLE_VERIFICATION = "D3aQ74sYiDahFKorU11nKIfmfv4fkdBQEtEfvaolgHw";

/** One static page per language: /en and /ka. */
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

/**
 * What every page starts from. A page adds its own title, description,
 * address and link-preview card with `pageMetadata` (lib/seo.ts); what is set
 * here is what stays the same on all of them, and what a page that says
 * nothing (the "not found" page) is left with.
 */
export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { meta } = dictionaryFor(lang);
  // given by the search engines' own consoles, to prove the site is the studio's
  const google = (process.env.GOOGLE_SITE_VERIFICATION ?? STUDIO_GOOGLE_VERIFICATION).trim();
  const bing = process.env.BING_SITE_VERIFICATION?.trim();
  return {
    // relative addresses in metadata (the share image, a photo under /uploads) start from here
    metadataBase: new URL(siteOrigin()),
    title: { default: meta.title, template: `%s | ${site.name}` },
    description: meta.description,
    keywords: meta.keywords,
    applicationName: site.name,
    // phone numbers and dates in the text stay text: iOS would otherwise restyle them as links
    formatDetection: { telephone: false, date: false, address: false, email: false },
    openGraph: {
      title: meta.title,
      description: meta.description,
      siteName: site.name,
      type: "website",
      locale: localeTags[lang].og,
      images: [{ ...shareImage, alt: site.name }],
    },
    twitter: { card: "summary_large_image", title: meta.title, description: meta.description, images: [shareImage.url] },
    robots: {
      index: true,
      follow: true,
      // a search result may show the whole snippet and the photos at full size
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    ...((google || bing) && {
      verification: { ...(google && { google }), ...(bing && { other: { "msvalidate.01": bing } }) },
    }),
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#090808",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    // The page scrolls smoothly to a part of itself ("#idea"), set in
    // globals.css. `data-scroll-behavior` tells Next.js to switch that off
    // while it moves to another page, which should open at its top at once.
    <html lang={lang} className={fontVariables} data-scroll-behavior="smooth">
      <body className="min-h-dvh">
        {/* Parts that reveal on scroll are transparent until a script shows them:
            without scripts they are simply shown. */}
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        <MotionProvider>{children}</MotionProvider>
        {/* the studio and the website, described to search engines on every page */}
        <JsonLd
          data={[studioData(lang, dictionaryFor(lang).meta.description, await getStudioContact()), websiteData()]}
        />
        {/* Google Analytics, once the visitor allows it in the banner it shows */}
        <Analytics lang={lang} t={dictionaryFor(lang).consent} />
      </body>
    </html>
  );
}
