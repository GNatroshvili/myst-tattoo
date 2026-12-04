"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { tattooAlt, tattooStyles } from "@/lib/tattoos";
import { localized, type Style, type Tattoo } from "@/lib/types";
import { ClearFilters } from "./ClearFilters";
import { FilterChip } from "./FilterChip";
import { TattooModal } from "./TattooModal";
import { useFilterNav } from "./useFilterNav";
import { WorkTile } from "./WorkTile";

type Props = {
  lang: Locale;
  t: Dictionary["artist"];
  tattoosCopy: Dictionary["tattoos"];
  /** "Clear filters" */
  clearLabel: string;
  /** what this artist has tattooed that the style filter keeps, in the admin panel's order */
  tattoos: Tattoo[];
  /** what the filter offers: the styles this artist has tattooed */
  styles: Style[];
  /** the style in the page's address */
  style?: string;
  /** every filter on the page, which "Clear filters" empties (useFilterNav) */
  pageKeys: string[];
};

/**
 * An artist's own work on their profile: one row of style filters (only the
 * styles this artist has tattooed), a count, and the masonry gallery. Picking
 * a tattoo opens its details, as in the tattoo gallery, which step through
 * what is showing. The style lives in the page's address (`?style=`,
 * useFilterNav): picking one asks the backend again, and a reload keeps it.
 */
export function ArtistWorks({ lang, t, tattoosCopy, clearLabel, tattoos, styles, style, pageKeys }: Props) {
  const filters = useFilterNav({ style }, pageKeys);
  const picked = filters.values.style ?? "all";
  /** position, among the tattoos showing, of the one whose details are open */
  const [open, setOpen] = useState<number | null>(null);

  if (tattoos.length === 0 && !filters.active) {
    return <p className="mt-9 text-center text-[16px] font-light leading-6 text-muted">{t.noWorks}</p>;
  }

  const shown = tattoos;
  const pick = (next: string | undefined) => {
    setOpen(null);
    filters.go({ style: next });
  };
  const opened = open !== null && open < shown.length ? shown[open] : null;
  const countLabel =
    shown.length === 1 ? t.countOne : t.countMany.replace("{count}", String(shown.length));

  return (
    <>
      <div role="group" aria-label={t.filterAria} className="mt-7 flex flex-wrap justify-center gap-2.5">
        <FilterChip on={picked === "all"} onPick={() => pick(undefined)}>
          {t.allWorks}
        </FilterChip>
        {styles.map((s) => (
          <FilterChip key={s.id} on={picked === s.id} onPick={() => pick(s.id)}>
            {localized(s.name, lang)}
          </FilterChip>
        ))}
        {filters.active && (
          <ClearFilters
            label={clearLabel}
            onClear={() => {
              setOpen(null);
              filters.clear();
            }}
          />
        )}
      </div>

      <p aria-live="polite" className="ml-1 mt-6 text-[14px] leading-5 text-muted">
        {countLabel}
      </p>

      <div
        aria-busy={filters.pending}
        className={`work-grid mt-3.5 transition-opacity ${filters.pending ? "opacity-50" : ""}`}
      >
        {shown.map((tattoo, i) => (
          <WorkTile
            key={tattoo.id}
            order={i}
            photo={tattoo.image}
            aria={`${tattoosCopy.modal.open}: ${tattooAlt(tattoo, tattoosCopy, lang)}`}
            alt={tattooAlt(tattoo, tattoosCopy, lang)}
            title={tattooStyles(tattoo, lang)}
            onOpen={() => setOpen(i)}
          />
        ))}
      </div>

      {opened && open !== null && (
        <TattooModal
          lang={lang}
          t={tattoosCopy}
          tattoo={opened}
          position={`${open + 1} / ${shown.length}`}
          noProfileLink
          onClose={() => setOpen(null)}
          onPrev={() => setOpen((at) => (at === null ? at : (at - 1 + shown.length) % shown.length))}
          onNext={() => setOpen((at) => (at === null ? at : (at + 1) % shown.length))}
        />
      )}
    </>
  );
}
