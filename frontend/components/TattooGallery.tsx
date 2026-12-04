"use client";

import { useId, useState } from "react";
import { displayCase, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { tattooAlt, tattooStyles } from "@/lib/tattoos";
import { localized, type ArtistBrief, type Style, type Tattoo } from "@/lib/types";
import { ClearFilters } from "./ClearFilters";
import { EmptyNote } from "./EmptyNote";
import { FilterChip } from "./FilterChip";
import { TattooModal } from "./TattooModal";
import { useFilterNav } from "./useFilterNav";
import { WorkTile } from "./WorkTile";

type Props = {
  lang: Locale;
  t: Dictionary["tattoos"];
  /** "Clear filters" */
  clearLabel: string;
  /** the tattoos the filters keep, in the admin panel's order, as the backend sent them */
  tattoos: Tattoo[];
  /** what the filters offer: the artists and the styles that have tattoos */
  artists: ArtistBrief[];
  styles: Style[];
  /** the filters in the page's address: an artist's slug, a style's id */
  artist?: string;
  style?: string;
};

/**
 * The tattoos page's portfolio: artist and style filters, a count of what is
 * showing, the masonry gallery, and a prompt when a combination has no work.
 * Picking a tattoo opens its details, which step through what is showing.
 *
 * The filters live in the page's address (useFilterNav): picking one asks the
 * backend for the tattoos it keeps, and a reload keeps the choice.
 */
export function TattooGallery({ lang, t, clearLabel, tattoos, artists, styles, artist, style }: Props) {
  const filters = useFilterNav({ artist, style });
  const picked = { artist: filters.values.artist ?? "all", style: filters.values.style ?? "all" };
  /** position, among the tattoos showing, of the one whose details are open */
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();

  if (tattoos.length === 0 && !filters.active && styles.length === 0) {
    return <EmptyNote lang={lang} title={t.noneTitle} text={t.noneText} className="mt-[52px]" />;
  }

  const shown = tattoos;
  // the gallery's first four tattoos, which enter as the page appears (WorkTile's `top`)
  const top = new Set(tattoos.slice(0, 4).map((tattoo) => tattoo.id));
  const countLabel =
    shown.length === 1 ? t.countOne : t.countMany.replace("{count}", String(shown.length));
  const opened = open !== null && open < shown.length ? shown[open] : null;
  const pick = (changes: { artist?: string; style?: string }) => {
    setOpen(null);
    filters.go(changes);
  };

  // Georgian labels are longer, so their column is a little wider
  const label = `caps label-caps ${lang === "ka" ? "flex-[0_0_88px]" : "flex-[0_0_66px]"}`;
  const row = "flex flex-wrap items-center gap-x-[18px] gap-y-2.5";
  const chips = "flex flex-[1_1_300px] flex-wrap gap-2.5";

  return (
    <>
      <section
        aria-label={t.filtersAria}
        className="mt-[52px] flex flex-col gap-3.5 border-y border-cream/18 py-[22px]"
      >
        {artists.length > 0 && (
          <div className={row}>
            <span id={`${id}-artist`} className={label}>
              {displayCase(t.artistLabel, lang)}
            </span>
            <div role="group" aria-labelledby={`${id}-artist`} className={chips}>
              <FilterChip on={picked.artist === "all"} onPick={() => pick({ artist: undefined })}>
                {t.allArtists}
              </FilterChip>
              {artists.map((a) => (
                <FilterChip key={a.id} on={picked.artist === a.slug} onPick={() => pick({ artist: a.slug })}>
                  {localized(a.nickname, lang)}
                </FilterChip>
              ))}
            </div>
          </div>
        )}

        <div className={row}>
          <span id={`${id}-style`} className={label}>
            {displayCase(t.styleLabel, lang)}
          </span>
          <div role="group" aria-labelledby={`${id}-style`} className={chips}>
            <FilterChip on={picked.style === "all"} onPick={() => pick({ style: undefined })}>
              {t.allStyles}
            </FilterChip>
            {styles.map((s) => (
              <FilterChip key={s.id} on={picked.style === s.id} onPick={() => pick({ style: s.id })}>
                {localized(s.name, lang)}
              </FilterChip>
            ))}
          </div>
        </div>

        {filters.active && (
          <div className="-mb-1.5 flex justify-end">
            <ClearFilters label={clearLabel} onClear={() => { setOpen(null); filters.clear(); }} />
          </div>
        )}
      </section>

      <p aria-live="polite" className="ml-1 mt-[22px] text-[14px] leading-5 text-muted">
        {countLabel}
      </p>

      <section
        aria-label={t.galleryAria}
        aria-busy={filters.pending}
        className={`work-grid mt-3.5 transition-opacity ${filters.pending ? "opacity-50" : ""}`}
      >
        {shown.map((tattoo, position) => (
          <WorkTile
            key={tattoo.id}
            order={position}
            top={top.has(tattoo.id)}
            photo={tattoo.image}
            aria={`${t.modal.open}: ${tattooAlt(tattoo, t, lang)}`}
            alt={tattooAlt(tattoo, t, lang)}
            title={tattooStyles(tattoo, lang)}
            note={tattoo.artist ? localized(tattoo.artist.nickname, lang) : undefined}
            onOpen={() => setOpen(position)}
          />
        ))}
      </section>

      {shown.length === 0 && !filters.pending && (
        <EmptyNote lang={lang} title={t.emptyTitle} text={t.emptyText} className="mt-1.5">
          <button type="button" onClick={() => filters.clear()} className="btn btn-outline px-7">
            {t.showAll}
          </button>
        </EmptyNote>
      )}

      {opened && open !== null && (
        <TattooModal
          lang={lang}
          t={t}
          tattoo={opened}
          position={`${open + 1} / ${shown.length}`}
          onClose={() => setOpen(null)}
          onPrev={() => setOpen((at) => (at === null ? at : (at - 1 + shown.length) % shown.length))}
          onNext={() => setOpen((at) => (at === null ? at : (at + 1) % shown.length))}
        />
      )}
    </>
  );
}
