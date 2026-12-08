import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { PiercingMap } from "@/components/PiercingMap";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { bookPath, hasLocale } from "@/lib/i18n/config";
import { breadcrumbData, pageMetadata } from "@/lib/seo";

/**
 * The piercing map: a 3D figure with a mark at every placement. A visitor
 * chooses a zone of the body, turns the figure, picks a piercing and reads
 * where it sits, how long it heals and how it feels
 * (components/PiercingMap.tsx; the zones and the marks are in
 * lib/piercing-map.ts). Prices stay on the piercing page, which it links to.
 *
 * It is not in the menu: the home page's 3D section leads to it.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/piercing-map">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).piercingMap;
  return pageMetadata({ lang, path: "/piercing-map", title: t.metaTitle, description: t.metaDescription });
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

          <PiercingMap lang={lang} t={t} pain={dict.painMap} bookLabel={dict.common.bookAppointment} />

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
