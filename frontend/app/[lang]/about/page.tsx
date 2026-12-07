import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { Backdrop } from "@/components/Backdrop";
import { EmptyNote } from "@/components/EmptyNote";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { Reveal } from "@/components/motion/Reveal";
import { PageIntro } from "@/components/PageIntro";
import { getAboutSections } from "@/lib/api";
import { paragraphs } from "@/lib/blog";
import { dictionaryFor, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";
import { displayCase, hasLocale } from "@/lib/i18n/config";
import { breadcrumbData, pageMetadata } from "@/lib/seo";
import { localized } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = dictionaryFor(lang).about;
  return pageMetadata({ lang, path: "/about", title: t.metaTitle, description: t.metaDescription });
}

type Copy = { lang: Locale; t: Dictionary["about"] };

const list = "flex flex-col gap-16 pt-14 sm:pt-[72px] lg:gap-24";
/**
 * A section's two halves: stacked, and on wide screens the photo floats to one
 * side with the text beside it. `flow-root` keeps the photo inside its section
 * when the text is the shorter of the two.
 */
const row = "flex flex-col gap-6 lg:flow-root";
/**
 * The photo's frame: wide while it sits over the text, nearer square beside
 * it. Beside the text it takes half the width less half of the 64px between
 * the two, and the margin under it keeps the lines that run on below it clear.
 */
const frame =
  "relative aspect-[4/3] overflow-hidden rounded-[14px] border border-cream/16 bg-[linear-gradient(160deg,#24131b_0%,#150e11_55%,#0e0b0c_100%)] sm:aspect-[16/9] lg:mb-5 lg:aspect-[5/4] lg:w-[calc(50%-2rem)]";
/** the skeleton's two halves, which have no text to run around a photo */
const skeletonRow = "flex flex-col gap-6 lg:gap-16";

/**
 * The page's sections, read from the backend when the page is requested: each
 * a photo with its number, its title (if it has one) and its text. On wide
 * screens the text runs around the photo as in a newspaper: beside it first,
 * and across the whole width once it is past the photo's lower edge. The photo
 * swaps sides from one section to the next. On narrow screens the photo comes
 * first and the text under it.
 */
async function Sections({ lang, t }: Copy) {
  const sections = await getAboutSections();

  if (sections.length === 0) {
    return <EmptyNote lang={lang} title={t.emptyTitle} text={t.emptyText} className="mt-[60px]" />;
  }

  return (
    <section aria-label={t.sectionsAria} className={list}>
      {sections.map((section, i) => {
        const title = localized(section.title, lang);
        return (
          <Reveal
            as="article"
            key={section.id}
            // the first section is at the top of the page: it enters as the page appears
            atOnce={i === 0}
            className={row}
          >
            <div className={`${frame} ${i % 2 ? "lg:float-right lg:ml-16" : "lg:float-left lg:mr-16"}`}>
              {/* Already sized and compressed by the backend. A section's
                  title, right beside the photo, introduces it; a photo of a
                  section without one is counted, like the number beside it. */}
              <Image
                src={section.image.full}
                alt={title ? "" : t.photoAria.replace("{number}", String(i + 1))}
                fill
                unoptimized
                preload={i === 0}
                className="object-cover"
                draggable={false}
              />
            </div>

            {/* not a box of its own beside the photo: its lines are what the
                photo pushes aside, so they take the full width below it */}
            <div className="min-w-0">
              <div aria-hidden className="flex items-center gap-3.5">
                <span className="font-display text-[34px] leading-none text-gold sm:text-[40px]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="block h-px w-[110px] bg-gradient-to-r from-gold to-gold/0" />
              </div>
              {title && (
                <h2 className="display mt-5 text-balance break-words text-[length:calc(clamp(29px,3.4vw,36px)*var(--display-scale))] leading-[1.22] tracking-[0.5px] text-cream">
                  {displayCase(title, lang)}
                </h2>
              )}
              {paragraphs(localized(section.body, lang)).map((paragraph, n) => (
                <p
                  key={n}
                  className={`whitespace-pre-line break-words text-[17px] font-light leading-7 text-body sm:text-[18px] sm:leading-[30px] ${
                    n > 0 ? "mt-[22px]" : title ? "mt-[18px]" : "mt-5"
                  }`}
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </Reveal>
        );
      })}
    </section>
  );
}

/** Shown while the sections load: two of them, in the page's shape. */
function SectionsSkeleton() {
  return (
    <div aria-hidden className={`${list} animate-pulse`}>
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className={`${skeletonRow} ${i % 2 ? "lg:flex-row-reverse" : "lg:flex-row"}`}>
          <div className="aspect-[4/3] rounded-[14px] border border-cream/10 bg-surface sm:aspect-[16/9] lg:aspect-[5/4] lg:flex-1" />
          {/* from the top, where the text of a section starts */}
          <div className="lg:flex-1">
            <div className="h-9 w-40 rounded bg-cream/[0.07]" />
            <div className="mt-5 h-8 w-[min(320px,80%)] rounded bg-cream/[0.07]" />
            {Array.from({ length: 4 }).map((_, n) => (
              <div key={n} className="mt-4 h-5 rounded bg-cream/[0.05]" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function AboutPage() {
  const { lang, dict } = await getDictionary();
  const t = dict.about;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="about" />
      <JsonLd
        data={[
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: dict.nav.about, path: "/about" },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <PageIntro lang={lang} eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} lead={t.lead} />

          <Suspense fallback={<SectionsSkeleton />}>
            <Sections lang={lang} t={t} />
          </Suspense>
        </main>
        <Footer lang={lang} dict={dict} />
      </div>
    </div>
  );
}
