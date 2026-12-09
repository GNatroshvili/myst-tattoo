import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { EmptyNote } from "@/components/EmptyNote";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { PiercingMap } from "@/components/PiercingMap";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { getPiercingZones } from "@/lib/api";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { bookPath, hasLocale, localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { mapZones } from "@/lib/piercing-map";
import { breadcrumbData, pageMetadata } from "@/lib/seo";

/**
 * The piercing map: a 3D figure with a mark at every placement. A visitor
 * chooses a zone of the body, turns the figure, picks a piercing and reads
 * where it sits, how long it heals, how it feels and what it costs
 * (components/PiercingMap.tsx). Everything on the map comes from the admin
 * panel: the zones and places of the piercing price list that were given a
 * mark on the figure there (lib/piercing-map.ts).
 *
 * It is not in the menu: the home page's 3D section leads to it.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/piercing-map">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).piercingMap;
  return pageMetadata({ lang, path: "/piercing-map", title: t.metaTitle, description: t.metaDescription });
}

/** The map, read from the backend when the page is requested; a note while nothing is marked on the figure. */
async function Map({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.piercingMap;
  const zones = mapZones(await getPiercingZones(), lang);
  if (zones.length === 0) {
    return (
      <EmptyNote lang={lang} title={t.emptyTitle} text={t.emptyText} className="mt-10 lg:mt-14">
        <Link href={localePath(lang, "/piercing")} className="btn btn-outline mt-2">
          {t.prices}
        </Link>
      </EmptyNote>
    );
  }
  return <PiercingMap lang={lang} t={t} pain={dict.painMap} bookLabel={dict.common.bookAppointment} zones={zones} />;
}

/** Shown while the map loads: the figure's and the text's outlines. */
function MapSkeleton() {
  return (
    <div aria-hidden className="grid animate-pulse gap-x-12 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:pl-5 lg:pt-14">
      <div className="h-[560px] rounded-[18px] border border-cream/10 bg-surface sm:h-[680px]" />
      <div className="h-[360px] rounded-[18px] border border-cream/10 bg-surface" />
    </div>
  );
}

export default async function PiercingMapPage() {
  const { lang, dict } = await getDictionary();
  const t = dict.piercingMap;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="piercing-map" />
      <JsonLd
        data={[
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: t.title, path: "/piercing-map" },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <PageIntro lang={lang} eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} lead={t.lead} />

          <Suspense fallback={<MapSkeleton />}>
            <Map lang={lang} dict={dict} />
          </Suspense>

          <CtaPanel
            lang={lang}
            titleLine1={t.ctaTitleLine1}
            titleLine2={t.ctaTitleLine2}
            text={t.ctaText}
            className="mt-16 lg:mt-[84px]"
          >
            <Link href={bookPath(lang, { service: "piercing" })} className="btn btn-gold relative">
              {dict.common.bookAppointment} <ArrowUpRightIcon className="h-[13px] w-[13px]" />
            </Link>
          </CtaPanel>
        </main>
        <Footer lang={lang} dict={dict} />
      </div>
    </div>
  );
}
