import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { EmptyNote } from "@/components/EmptyNote";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { Reveal } from "@/components/motion/Reveal";
import { PageIntro } from "@/components/PageIntro";
import { PiercingPrices } from "@/components/PiercingPrices";
import { PiercingWorks } from "@/components/PiercingWorks";
import { SectionDivider } from "@/components/SectionDivider";
import { ServiceNotes } from "@/components/ServiceNotes";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { getPiercingFilters, getPiercings, getPiercingZones } from "@/lib/api";
import { oneParam } from "@/lib/params";
import { dictionaryFor, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";
import { bookPath, displayCase, hasLocale } from "@/lib/i18n/config";
import { breadcrumbData, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/piercing">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).piercing;
  return pageMetadata({ lang, path: "/piercing", title: t.metaTitle, description: t.metaDescription });
}

type Copy = { lang: Locale; t: Dictionary["piercing"] };

/** Zones and prices, read from the backend when the page is requested. */
async function Prices({ lang, t }: Copy) {
  const zones = await getPiercingZones();
  if (zones.length === 0) {
    return <EmptyNote lang={lang} title={t.pricesEmptyTitle} text={t.pricesEmptyText} className="mt-[30px]" />;
  }
  return <PiercingPrices lang={lang} t={t} zones={zones} />;
}

/** Shown while the prices load: the zone buttons' and the list's outlines. */
function PricesSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse flex-wrap items-start justify-between gap-x-16 gap-y-8 pt-[30px] lg:pl-5">
      <div className="flex flex-col gap-4 pt-1">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-12 w-[190px] rounded-full border border-cream/10 bg-surface" />
        ))}
      </div>
      <div className="min-w-0 flex-[0_1_600px]">
        <div className="mb-[22px] h-[26px]" />
        <div className="border-t border-cream/18">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[59px] border-b border-cream/18" />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * The gallery, read from the backend when the page is requested: the zones
 * its filter offers, then the photos the zone in the address keeps (a zone
 * not on offer, from an old link, say, is left out).
 */
async function Works({
  lang,
  t,
  clearLabel,
  searchParams,
}: Copy & { clearLabel: string; searchParams: PageProps<"/[lang]/piercing">["searchParams"] }) {
  const query = await searchParams;
  const zones = await getPiercingFilters();
  const zone = zones.find((z) => z.id === oneParam(query.zone))?.id;
  const piercings = await getPiercings({ zone });
  if (piercings.length === 0 && !zone) {
    return <EmptyNote lang={lang} title={t.worksEmptyTitle} text={t.worksEmptyText} className="mt-9" />;
  }
  return <PiercingWorks lang={lang} t={t} clearLabel={clearLabel} piercings={piercings} zones={zones} zone={zone} />;
}

/** Shown while the photos load: a few empty tiles. */
function WorksSkeleton() {
  return (
    <div aria-hidden className="work-grid mt-[26px] animate-pulse pt-[78px]">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] rounded-[14px] border border-cream/10 bg-surface" />
      ))}
    </div>
  );
}

export default async function PiercingPage({ searchParams }: PageProps<"/[lang]/piercing">) {
  const { lang, dict } = await getDictionary();
  const t = dict.piercing;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="piercing" />
      <JsonLd
        data={[
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: dict.nav.piercing, path: "/piercing" },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <PageIntro lang={lang} eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} lead={t.lead} />

          <Reveal>
            <Suspense fallback={<PricesSkeleton />}>
              <Prices lang={lang} t={t} />
            </Suspense>
          </Reveal>

          <section id="works" aria-labelledby="works-title" className="scroll-mt-6 pt-16 lg:pt-[84px]">
            <Reveal>
              <SectionDivider />
              <h2
                id="works-title"
                className="display mt-5 text-balance text-center text-[length:calc(clamp(42px,5vw,64px)*var(--display-scale))] leading-[1.04] tracking-[1px] text-cream"
              >
                {displayCase(t.worksTitle, lang)}
              </h2>
              <p className="mx-auto mt-3.5 max-w-[470px] text-center text-[17px] font-light leading-[25px] text-body">
                {t.worksLead}
              </p>
            </Reveal>

            <Suspense fallback={<WorksSkeleton />}>
              <Works lang={lang} t={t} clearLabel={dict.common.clearFilters} searchParams={searchParams} />
            </Suspense>
          </section>

          <ServiceNotes lang={lang} id="kinds" notes={t.notes} />

          <CtaPanel
            lang={lang}
            titleLine1={t.ctaTitleLine1}
            titleLine2={t.ctaTitleLine2}
            text={t.ctaText}
            className="mt-11"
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
