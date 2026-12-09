import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { TryOnLoader } from "@/components/TryOnLoader";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { getPainZones } from "@/lib/api";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { bookPath, hasLocale, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { painZoneWords, zoneNames } from "@/lib/pain-map";
import { breadcrumbData, pageMetadata } from "@/lib/seo";

/**
 * The try-on: a tattoo design seen on the body before it is tattooed, on the
 * 3D figure, on the visitor's own photo or in front of their camera
 * (components/TryOn.tsx). Everything happens in the visitor's browser.
 *
 * It is not in the menu: the home page's 3D section leads to it.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/try-on">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).tryOn;
  return pageMetadata({ lang, path: "/try-on", title: t.metaTitle, description: t.metaDescription });
}

/** The try-on, with the names of the parts of the body as the admin panel has them. */
async function TryOnWithZones({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const zones = painZoneWords(await getPainZones(), dict.painMap.zones, lang);
  return <TryOnLoader lang={lang} t={dict.tryOn} zoneNames={zoneNames(zones)} bookLabel={dict.common.bookAppointment} />;
}

export default async function TryOnPage() {
  const { lang, dict } = await getDictionary();
  const t = dict.tryOn;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="try-on" />
      <JsonLd
        data={[
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: t.title, path: "/try-on" },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <PageIntro lang={lang} eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} lead={t.lead} />

          <Suspense
            fallback={<div aria-hidden className="mt-10 h-[520px] animate-pulse rounded-[18px] border border-cream/10 bg-surface lg:mt-14" />}
          >
            <TryOnWithZones lang={lang} dict={dict} />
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
