import { jsonLdText } from "@/lib/seo";

/**
 * Describes the page to search engines as schema.org data (see lib/seo.ts for
 * what can be described). It draws nothing; it may stand anywhere on a page.
 */
export function JsonLd({ data }: { data: Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />;
}
