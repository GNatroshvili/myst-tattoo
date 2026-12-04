import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArtistWorks } from "@/components/ArtistWorks";
import { Backdrop } from "@/components/Backdrop";
import { CtaPanel } from "@/components/CtaPanel";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { JumpLink } from "@/components/JumpLink";
import { Reveal } from "@/components/motion/Reveal";
import { PhotoFrame } from "@/components/PhotoFrame";
import { PiercingWorks } from "@/components/PiercingWorks";
import { SectionDivider } from "@/components/SectionDivider";
import { StarRule } from "@/components/StarRule";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  InstagramIcon,
  PersonIcon,
} from "@/components/ui/Icons";
import { getArtist } from "@/lib/api";
import { excerpt } from "@/lib/blog";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { bookPath, displayCase, hasLocale, localePath } from "@/lib/i18n/config";
import { oneParam } from "@/lib/params";
import { artistData, breadcrumbData, pageMetadata, photoImage } from "@/lib/seo";
import { instagramHandle, localized, type Artist } from "@/lib/types";

/**
 * The profile is read from the backend on every request, and the page waits
 * for it rather than showing a placeholder first.
 *
 * An address with no artist behind it shows the "not found" page. To a
 * browser the response has already begun by then, so it goes out as 200
 * marked "noindex"; a search engine's crawler is answered with the whole page
 * at once (`htmlLimitedBots` in next.config.ts) and gets a real 404. In the
 * same way a crawler gets a real redirect for an address the profile used to
 * have, and a 500 when the backend could not be read (lib/api.ts), which
 * tells it to come back later rather than to forget the page.
 */
export const instant = false;

/** A piercer has piercings to show and no tattoos; everyone else is a tattoo artist. */
const isPiercer = (artist: Artist) => (artist.tattooCount ?? 0) === 0 && (artist.piercingCount ?? 0) > 0;

/** The profile's filters from its address: `?style=` for the tattoos, `?zone=` for the piercings. */
async function profileFilters(searchParams: PageProps<"/[lang]/artists/[id]">["searchParams"]) {
  const query = await searchParams;
  return { style: oneParam(query.style), zone: oneParam(query.zone) };
}
/** what "Clear filters" empties on a profile: both its filters */
const PROFILE_FILTERS = ["style", "zone"];

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[lang]/artists/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  if (!hasLocale(lang)) return {};
  const dict = dictionaryFor(lang);
  const t = dict.artist;
  // the same filters as the page, so the two share one read (getArtist is cached per request)
  const { style, zone } = await profileFilters(searchParams);
  const artist = await getArtist(id, style, zone);
  // nobody behind the address: the page answers "not found"
  if (!artist) return { title: dict.notFound.title, robots: { index: false, follow: false } };
  const name = localized(artist.nickname, lang);
  return pageMetadata({
    lang,
    // the profile's own address, whichever one led here (an id, a name it used to have)
    path: `/artists/${artist.slug}`,
    title: (isPiercer(artist) ? t.metaTitlePiercer : t.metaTitleTattoo).replace("{name}", name),
    description: excerpt(localized(artist.bio, lang), 160) || t.metaDescription.replace("{name}", name),
    image: artist.photo ? photoImage(artist.photo, dict.artists.photoAlt.replace("{name}", name)) : null,
    kind: "profile",
  });
}

export default async function ArtistPage({ params, searchParams }: PageProps<"/[lang]/artists/[id]">) {
  const { id } = await params;
  // the backend keeps only the works the filters choose; one it does not offer filters nothing
  const filters = await profileFilters(searchParams);
  const artist = await getArtist(id, filters.style, filters.zone);
  if (!artist) notFound();

  const { lang, dict } = await getDictionary();
  const t = dict.artist;
  // A profile has one address, the one made from the artist's name today. Any
  // other that still finds them (their id, a name they had before) leads there.
  if (artist.slug !== id) permanentRedirect(localePath(lang, `/artists/${artist.slug}`));

  // the same artist on both sites: the nickname and the bio in the page's language
  const name = localized(artist.nickname, lang);
  const bio = localized(artist.bio, lang);
  const tattoos = artist.tattoos ?? [];
  const piercings = artist.piercings ?? [];
  const tattooStyles = artist.tattooStyles ?? [];
  const piercingZones = artist.piercingZones ?? [];
  // a filter the backend did not offer (an old link) is not shown as picked
  const style = tattooStyles.some((s) => s.id === filters.style) ? filters.style : undefined;
  const zone = piercingZones.some((z) => z.id === filters.zone) ? filters.zone : undefined;
  const hasPiercings = (artist.piercingCount ?? 0) > 0;
  // A piercer's profile shows their piercings in place of the (empty) tattoo
  // section; an artist with both gets both, tattoos first.
  const showTattoos = (artist.tattooCount ?? 0) > 0 || !hasPiercings;
  const tags = artist.styles.map((style) => localized(style.name, lang));
  if (hasPiercings) tags.push(dict.artists.piercingTag);
  const styles = tags.join(" / ");
  // Next.js keeps a page in the document while another is shown, so two
  // profiles (or a profile and the piercing page) can be there together: the
  // names "See works" jumps to are this artist's own.
  const worksId = `works-${artist.slug}`;
  const piercingsId = `piercings-${artist.slug}`;

  return (
    <div className="page-ground relative isolate min-h-dvh overflow-hidden">
      <Backdrop scope="artist" />
      <JsonLd
        data={[
          artistData({
            lang,
            path: `/artists/${artist.slug}`,
            name,
            otherName: lang === "en" ? artist.nickname.ka : artist.nickname.en,
            jobTitle: isPiercer(artist) ? t.jobPiercer : t.jobTattoo,
            description: bio,
            photo: artist.photo,
            instagramUrl: artist.instagramUrl,
            styles: artist.styles.map((style) => localized(style.name, lang)),
          }),
          breadcrumbData(lang, [
            { name: dict.nav.home, path: "/" },
            { name: dict.nav.artists, path: "/artists" },
            { name, path: `/artists/${artist.slug}` },
          ]),
        ]}
      />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <Link
            href={localePath(lang, "/artists")}
            className="link-arrow link-back mt-7 h-11 gap-3 text-[15px] lg:ml-5"
          >
            <ArrowLeftIcon className="h-3 w-[18px]" />
            {t.back}
          </Link>

          {/* Side by side while both fit (from 898px). Below that the photo is
              centred above the text, as wide as the page allows while the
              screen still shows it whole together with the name and styles
              under it (the 400px are the header above and those lines below).
              Never narrower than 240px, for phones held sideways. */}
          <section className="flex flex-col gap-y-9 pt-[18px] min-[898px]:flex-row min-[898px]:items-center min-[898px]:gap-x-16 lg:pl-5">
            <PhotoFrame
              ratio="3 / 4"
              aria={artist.photo ? dict.artists.photoAlt.replace("{name}", name) : dict.artists.photoAria}
              photo={artist.photo}
              size="full"
              eager
              label={displayCase(dict.artists.photoLabel, lang)}
              icon={<PersonIcon strokeWidth={1.2} className="h-[52px] w-[52px] text-rose" />}
              className="enter mx-auto w-[min(100%,max(240px,(100svh_-_400px)_*_0.75))] min-[898px]:mx-0 min-[898px]:w-auto min-[898px]:min-w-[240px] min-[898px]:flex-[0_1_350px]"
            />

            <div className="enter enter-1 min-w-0 min-[898px]:flex-[1_1_420px]">
              <p className="caps eyebrow">{displayCase(t.eyebrow, lang)}</p>
              <h1 className="display mt-[22px] break-words text-[length:calc(clamp(44px,5.2vw,66px)*var(--display-scale))] leading-[1.02] tracking-[0.5px] text-cream">
                {displayCase(name, lang)}
              </h1>
              {styles && (
                <p className="caps mt-5 text-[17px] font-light leading-[22px] tracking-[5px] text-cream sm:tracking-[7px]">
                  {displayCase(styles, lang)}
                </p>
              )}

              <StarRule className="-ml-1.5 mt-6" star="h-[30px] w-[30px]" />

              {bio && (
                <p className="mt-6 max-w-[520px] whitespace-pre-line text-[18px] font-light leading-[27px] text-body">
                  {bio}
                </p>
              )}
              {artist.instagramUrl && (
                <a
                  href={artist.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3.5 inline-flex min-h-11 items-center gap-3.5 text-[17px] text-cream transition-colors hover:text-gold"
                >
                  <InstagramIcon className="h-7 w-7" />
                  {instagramHandle(artist.instagramUrl)}
                </a>
              )}

              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3.5">
                <Link href={bookPath(lang, { artist: artist.slug })} className="btn btn-gold">
                  {t.book} <ArrowUpRightIcon className="h-[13px] w-[13px]" />
                </Link>
                <JumpLink href={`#${worksId}`} className="btn btn-outline">
                  {t.seeWorks}
                </JumpLink>
              </div>
            </div>
          </section>

          {showTattoos && (
            <section id={worksId} aria-labelledby={`${worksId}-title`} className="scroll-mt-6 pt-[72px]">
              <Reveal>
                <SectionDivider />
                <h2
                  id={`${worksId}-title`}
                  className="display mt-[22px] text-center text-[length:calc(clamp(36px,4vw,52px)*var(--display-scale))] leading-[1.04] tracking-[0.5px] text-cream"
                >
                  {displayCase(t.worksTitle, lang)}
                </h2>
                <p className="mx-auto mt-3.5 max-w-[470px] text-center text-[17px] font-light leading-[25px] text-body">
                  {t.worksLead}
                </p>
              </Reveal>

              <ArtistWorks
                lang={lang}
                t={t}
                tattoosCopy={dict.tattoos}
                clearLabel={dict.common.clearFilters}
                tattoos={tattoos}
                styles={tattooStyles}
                style={style}
                pageKeys={PROFILE_FILTERS}
              />
            </section>
          )}

          {hasPiercings && (
            // "See works" above jumps to the works: that is this section when there are no tattoos
            <section
              id={showTattoos ? piercingsId : worksId}
              aria-labelledby={`${piercingsId}-title`}
              className="scroll-mt-6 pt-[72px]"
            >
              <Reveal>
                <SectionDivider />
                <h2
                  id={`${piercingsId}-title`}
                  className="display mt-[22px] text-center text-[length:calc(clamp(36px,4vw,52px)*var(--display-scale))] leading-[1.04] tracking-[0.5px] text-cream"
                >
                  {displayCase(t.piercingsTitle, lang)}
                </h2>
                <p className="mx-auto mt-3.5 max-w-[470px] text-center text-[17px] font-light leading-[25px] text-body">
                  {t.piercingsLead}
                </p>
              </Reveal>

              <PiercingWorks
                lang={lang}
                t={dict.piercing}
                clearLabel={dict.common.clearFilters}
                piercings={piercings}
                zones={piercingZones}
                zone={zone}
                pageKeys={PROFILE_FILTERS}
                onProfile
                className="mt-7"
              />
            </section>
          )}

          <CtaPanel
            lang={lang}
            titleLine1={t.ctaTitleLine1}
            titleLine2={t.ctaTitleLine2}
            text={t.ctaText}
            className="mt-11"
          >
            <div className="relative flex flex-wrap gap-x-4 gap-y-3">
              <Link href={localePath(lang, "/tattoos")} className="btn btn-outline">
                {t.allTattoos}
              </Link>
              <Link href={bookPath(lang, { artist: artist.slug })} className="btn btn-gold">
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
