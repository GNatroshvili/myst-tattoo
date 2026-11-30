import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";

/**
 * Any address under /en or /ka that has no page of its own lands here, so the
 * 404 is drawn inside the language layout (and in that language).
 */

// This page only ever answers "not found", so there is nothing here for the
// instant-navigation check to render; left on, it reports the 404 as an error.
export const instant = false;

/**
 * The page's own title, in the address's language. The browser takes a page's
 * title from the page, not from not-found.tsx, so without this an unknown
 * address would keep the home page's title over its "Page not found". The
 * language comes from the layout's segment (`getDictionary` reads the root
 * parameter): this page's own `params` hold the unknown rest of the address,
 * which has no value to prerender with.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getDictionary();
  return {
    title: dict.notFound.title,
    description: dict.notFound.text,
    robots: { index: false, follow: false },
  };
}

export default function UnknownPage() {
  notFound();
}
