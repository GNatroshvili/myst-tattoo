import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { PainMap } from "@/components/PainMap";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { getPainZones } from "@/lib/api";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { bookPath, hasLocale, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { painZoneWords } from "@/lib/pain-map";
import { breadcrumbData, pageMetadata } from "@/lib/seo";

/**
 * The pain map: a 3D figure of the body, coloured by how much a tattoo tends
 * to hurt in each place. A visitor turns it, picks a placement and reads what
 * to expect there (components/PainMap.tsx). The levels, the names and the
 * texts are the site's own (lib/pain-map.ts, the dictionaries) with what the
 * admin panel changed over them.
 *
 * It is not in the menu: it is reached by its address.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/pain-map">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).painMap;
  return pageMetadata({ lang, path: "/pain-map", title: t.metaTitle, description: t.metaDescription });
}

/** The map, with what the admin panel changed, read from the backend when the page is requested. */
async function Map({ lang, t, bookLabel }: { lang: Locale; t: Dictionary["painMap"]; bookLabel: string }) {
  const zones = painZoneWords(await getPainZones(), t.zones, lang);
  return <PainMap lang={lang} t={t} bookLabel={bookLabel} zones={zones} />;
}

/** Shown while the map loads: the figure's and the text's outlines. */
function MapSkeleton() {
  return (
    <div aria-hidden className="grid animate-pulse gap-x-12 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:pl-5 lg:pt-14">
      <div className="h-[500px] rounded-[18px] border border-cream/10 bg-surface sm:h-[620px]" />
      <div className="h-[360px] rounded-[18px] border border-cream/10 bg-surface" />
    </div>
  );
}

export default async function PainMapPage() {
  const { lang, dict } = await getDictionary();
  const t = dict.painMap;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="pain-map" />
      <JsonLd
        data={[
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: t.title, path: "/pain-map" },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <PageIntro lang={lang} eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} lead={t.lead} />

          <Suspense fallback={<MapSkeleton />}>
            <Map lang={lang} t={t} bookLabel={dict.common.bookAppointment} />
          </Suspense>

          <CtaPanel
            lang={lang}
            titleLine1={t.ctaTitleLine1}
            titleLine2={t.ctaTitleLine2}
            text={t.ctaText}
            className="mt-16 lg:mt-[84px]"
          >
            <Link href={bookPath(lang)} className="btn btn-gold relative">
              {dict.common.bookAppointment} <ArrowUpRightIcon className="h-[13px] w-[13px]" />
            </Link>
          </CtaPanel>
        </main>
        <Footer lang={lang} dict={dict} />
      </div>
    </div>
  );
}
