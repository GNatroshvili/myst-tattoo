import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { Tour } from "@/components/Tour";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { bookPath, hasLocale } from "@/lib/i18n/config";
import { tourPublished } from "@/lib/tour";
import { breadcrumbData, pageMetadata } from "@/lib/seo";

/**
 * The studio's 360° tour: a visitor looks around its rooms by dragging
 * (components/Tour.tsx; the rooms are in lib/tour.ts).
 *
 * Until the studio's own 360° photos are added it shows a drawn demo
 * panorama, and asks search engines not to list it.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/tour">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).tour;
  return pageMetadata({ lang, path: "/tour", title: t.metaTitle, description: t.metaDescription, hidden: !tourPublished });
}

export default async function TourPage() {
  const { lang, dict } = await getDictionary();
  const t = dict.tour;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="tour" />
      <JsonLd
        data={[
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: t.title, path: "/tour" },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <PageIntro lang={lang} eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} lead={t.lead} />

          <Tour t={t} />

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
