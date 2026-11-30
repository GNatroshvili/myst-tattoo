"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { SectionDivider } from "@/components/SectionDivider";
import { defaultLocale, displayCase, hasLocale, localePath } from "@/lib/i18n/config";
import { errorCopy } from "@/lib/i18n/error-copy";
import { site } from "@/lib/site";

/**
 * Shown in place of a page that could not be drawn: most often because the
 * backend did not answer while an artist's profile or an article was being
 * read (lib/api.ts throws BackendError then). It says so, in the page's
 * language, and offers to try again.
 *
 * It deliberately does not ask search engines to leave the page out: the page
 * exists, it only could not be shown this once. A crawler that is answered
 * with the whole page at once (see next.config.ts) gets a "500" for it and
 * comes back later.
 */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  const params = useParams<{ lang?: string }>();
  const lang = params.lang && hasLocale(params.lang) ? params.lang : defaultLocale;
  const t = errorCopy[lang];

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page-ground relative isolate flex min-h-dvh flex-col overflow-hidden">
      <title>{`${t.title} | ${site.name}`}</title>
      <div className="container-x flex flex-1 flex-col">
        <main className="enter flex flex-1 flex-col items-center justify-center py-20 text-center">
          <SectionDivider />
          <h1 className="display mt-[22px] text-balance text-[length:calc(clamp(36px,6vw,58px)*var(--display-scale))] leading-[1.04] tracking-[0.5px] text-cream">
            {displayCase(t.title, lang)}
          </h1>
          <p className="mt-5 max-w-[420px] text-[18px] font-light leading-[26px] text-body">{t.text}</p>
          <div className="mt-[34px] flex flex-wrap justify-center gap-x-7 gap-y-3.5">
            <button type="button" onClick={() => retry()} className="btn btn-gold">
              {t.retry}
            </button>
            {/* a plain link: the page is loaded afresh, whatever state this one was left in */}
            <a href={localePath(lang)} className="btn btn-outline">
              {t.home}
            </a>
          </div>
        </main>
      </div>
    </div>
  );
}
