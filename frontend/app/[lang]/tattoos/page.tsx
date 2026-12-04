import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { ServiceNotes } from "@/components/ServiceNotes";
import { TattooGallery } from "@/components/TattooGallery";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { getTattooFilters, getTattoos } from "@/lib/api";
import { dictionaryFor, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";
import { bookPath, hasLocale, localePath } from "@/lib/i18n/config";
import { breadcrumbData, pageMetadata } from "@/lib/seo";
import { oneParam } from "@/lib/params";

export async function generateMetadata({ params }: PageProps<"/[lang]/tattoos">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).tattoos;
  return pageMetadata({ lang, path: "/tattoos", title: t.metaTitle, description: t.metaDescription });
}

/**
 * The gallery, read from the backend when the page is requested: first what
 * its filters offer, then the tattoos the filters in the address keep (a
 * filter that names nothing on offer, from an old link, say, is left out).
 */
async function Gallery({
  lang,
  t,
  clearLabel,
  searchParams,
}: {
  lang: Locale;
  t: Dictionary["tattoos"];
  clearLabel: string;
  searchParams: PageProps<"/[lang]/tattoos">["searchParams"];
}) {
  const query = await searchParams;
  const { artists, styles } = await getTattooFilters();
  const artist = artists.find((a) => a.slug === oneParam(query.artist))?.slug;
  const style = styles.find((s) => s.id === oneParam(query.style))?.id;
  const tattoos = await getTattoos({ artist, style });
  return (
    <TattooGallery
      lang={lang}
      t={t}
      clearLabel={clearLabel}
      tattoos={tattoos}
      artists={artists}
      styles={styles}
      artist={artist}
      style={style}
    />
  );
}

/** Shown while the tattoos load: the filter bar's outline and a few empty tiles. */
function GallerySkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="mt-[52px] h-[146px] border-y border-cream/18" />
      <div className="work-grid mt-[56px]">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] rounded-[14px] border border-cream/10 bg-surface" />
        ))}
      </div>
    </div>
  );
}

export default async function TattoosPage({ searchParams }: PageProps<"/[lang]/tattoos">) {
  const { lang, dict } = await getDictionary();
  const t = dict.tattoos;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="tattoos" />
      <JsonLd
        data={[
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: dict.nav.tattoos, path: "/tattoos" },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <PageIntro
            lang={lang}
            eyebrow={t.eyebrow}
            title={t.title}
            subtitle={t.subtitle}
            lead={t.lead}
          />

          <Suspense fallback={<GallerySkeleton />}>
            <Gallery lang={lang} t={t} clearLabel={dict.common.clearFilters} searchParams={searchParams} />
          </Suspense>

          <ServiceNotes lang={lang} id="styles" notes={t.notes} />

          <CtaPanel
            lang={lang}
            titleLine1={t.ctaTitleLine1}
            titleLine2={t.ctaTitleLine2}
            text={t.ctaText}
            className="mt-11"
          >
            <div className="relative flex flex-wrap gap-x-4 gap-y-3">
              <Link href={localePath(lang, "/artists")} className="btn btn-outline">
                {dict.common.ourArtists}
              </Link>
              <Link href={bookPath(lang)} className="btn btn-gold">
                {dict.common.bookAppointment} <ArrowUpRightIcon className="h-[13px] w-[13px]" />
              </Link>
            </div>
          </CtaPanel>
        </main>
        <Footer lang={lang} dict={dict} />
      </div>
    </div>
  );
}
