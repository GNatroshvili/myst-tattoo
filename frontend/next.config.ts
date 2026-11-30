import type { NextConfig } from "next";

import { apiOrigin } from "./lib/api-url";
import { siteOrigin } from "./lib/site-url";

/** Where the backend API runs; see .env.example. */
const API_URL = apiOrigin();
// shows in the build log, so a deployment says where it forwards to
console.log(`[config] /api and /uploads are forwarded to ${API_URL}`);

// Every page tells search engines its own address, which starts with the
// site's public one. A production build that does not know it would send them
// to "localhost", so the build log says so in words nobody can miss.
const SITE = siteOrigin();
console.log(`[config] search engines are told the site lives at ${SITE}`);
if (process.env.NODE_ENV === "production" && /\/\/(localhost|127\.0\.0\.1)(:|$)/.test(SITE)) {
  console.warn(
    "[config] SITE_URL is not set: canonical addresses, the sitemap and link previews point to " +
      `${SITE}. Set SITE_URL to the site's public address (see .env.example) before going live.`,
  );
} else if (process.env.NODE_ENV === "production" && process.env.VERCEL && !process.env.SITE_URL?.trim()) {
  // Vercel names the shortest of the project's domains, which may be the one
  // that redirects (the twin without "www", say): every page would then name
  // an address search engines are sent away from.
  console.warn(
    `[config] SITE_URL is not set, so the site's address is taken from Vercel's production domain (${SITE}). ` +
      "Set SITE_URL to the address the site should be listed under (see DEPLOY.md, \"Search engines\").",
  );
}

/**
 * Crawlers whose answer waits until the page's <head> is complete (title,
 * description, the address it is known by, its other language) and carries
 * the page's true status: 404 for an address with nothing behind it, 308 for
 * an old one. Everyone else gets the page's instant shell first, which is
 * faster to look at but starts every answer as "200 OK". For both, the parts
 * read from the backend come later in the same answer and are put in place by
 * a small script, which Google runs.
 *
 * Setting this replaces the list Next.js keeps itself, so that list is
 * repeated here (first line), followed by the ones it leaves out: Google's
 * own search crawler, the crawlers of AI assistants, and the apps that draw a
 * card for a shared link.
 */
const WHOLE_PAGE_CRAWLERS = new RegExp(
  [
    /[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/,
    // the line above spells some names as Next.js does ("Bingbot"); the crawlers
    // themselves write "bingbot/2.0", "Baiduspider", which matters where the
    // list is compared with the letter case as written
    /Googlebot|GoogleOther|Storebot|DuckAssistBot|SeznamBot|PetalBot|Amazonbot|AhrefsBot|SemrushBot|MJ12bot|DotBot|bingbot|Baiduspider|Quora Link Preview/,
    /GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|PerplexityBot|Perplexity-User|meta-externalagent|Bytespider|CCBot/,
    // only names a crawler carries: "Viber" or "Snapchat" alone would also match people reading inside those apps
    /TelegramBot|Pinterestbot|Embedly|Iframely/,
  ]
    .map((list) => list.source)
    .join("|"),
);

/** Sent with every answer: small, safe defaults a browser acts on. */
const securityHeaders = [
  // a file is what its type says it is, never guessed from its contents
  { key: "X-Content-Type-Options", value: "nosniff" },
  // other sites learn the site's address from a link, not the page it was on
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // no other site may show these pages inside a frame of its own (the admin panel's buttons included)
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  htmlLimitedBots: WHOLE_PAGE_CRAWLERS,
  images: {
    // 90 is used for the hero artwork, where the default 75 softens the petals
    qualities: [75, 90],
    // uploaded photos, when the backend keeps them in Vercel Blob
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The admin panel keeps itself out of search engines with "noindex" in
      // its page; this says the same for everything under it that is not a
      // page (its status check).
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  // The browser talks to the backend through the site's own address: the admin
  // panel's requests (and its sign-in cookie) and every photo kept on its disk.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_URL}/api/:path*` },
      { source: "/uploads/:path*", destination: `${API_URL}/uploads/:path*` },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
