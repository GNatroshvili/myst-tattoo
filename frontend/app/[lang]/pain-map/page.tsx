import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { PainMap } from "@/components/PainMap";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { bookPath, hasLocale } from "@/lib/i18n/config";
import { breadcrumbData, pageMetadata } from "@/lib/seo";

/**
 * The pain map: a 3D figure of the body, coloured by how much a tattoo tends
 * to hurt in each place. A visitor turns it, picks a placement and reads what
 * to expect there (components/PainMap.tsx; the levels are in lib/pain-map.ts).
 *
 * It is not in the menu: it is reached by its address.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/pain-map">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).painMap;
  return pageMetadata({ lang, path: "/pain-map", title: t.metaTitle, description: t.metaDescription });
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

          <PainMap lang={lang} t={t} bookLabel={dict.common.bookAppointment} />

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
