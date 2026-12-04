"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { piercingAlt, piercingPlaces, piercingZones } from "@/lib/piercing";
import { localized, type Piercing, type ZoneBrief } from "@/lib/types";
import { ClearFilters } from "./ClearFilters";
import { FilterChip } from "./FilterChip";
import { PiercingModal } from "./PiercingModal";
import { useFilterNav } from "./useFilterNav";
import { WorkTile } from "./WorkTile";

/**
 * Piercings done at the studio: one row of zone filters (only the zones that
 * have photos), a count, and the masonry gallery. The zone lives in the
 * page's address (`?zone=`, useFilterNav): picking one asks the backend for
 * its photos, and a reload keeps the choice. Each tile names the places
 * and, when the piercing is attached to one, the artist. Picking a piercing
 * opens its details, which step through what is showing, as the tattoos do.
 *
 * On an artist's profile (`onProfile`) every piercing is theirs: the tiles
 * name the zones instead, and the details do not link back to the profile.
 */
export function PiercingWorks({
  lang,
  t,
  piercings,
  clearLabel,
  zones,
  zone,
  pageKeys,
  onProfile = false,
  className = "mt-[26px]",
}: {
  lang: Locale;
  t: Dictionary["piercing"];
  /** "Clear filters" */
  clearLabel: string;
  /** the piercings the zone filter keeps, in the admin panel's order, as the backend sent them */
  piercings: Piercing[];
  /** what the filter offers: the zones that have photos */
  zones: ZoneBrief[];
  /** the zone in the page's address */
  zone?: string;
  /** every filter on the page, which "Clear filters" empties (useFilterNav) */
  pageKeys?: string[];
  onProfile?: boolean;
  /** the filters' distance from what is above them */
  className?: string;
}) {
  const filters = useFilterNav({ zone }, pageKeys);
  const picked = filters.values.zone ?? "all";
  /** position, among the piercings showing, of the one whose details are open */
  const [open, setOpen] = useState<number | null>(null);

  const shown = piercings;
  const pick = (next: string | undefined) => {
    setOpen(null);
    filters.go({ zone: next });
  };
  const countLabel =
    shown.length === 1 ? t.countOne : t.countMany.replace("{count}", String(shown.length));
  const opened = open !== null && open < shown.length ? shown[open] : null;

  return (
    <>
      <div
        role="group"
        aria-label={t.filterAria}
        className={`${className} flex flex-wrap justify-center gap-2.5`}
      >
        <FilterChip on={picked === "all"} onPick={() => pick(undefined)}>
          {t.all}
        </FilterChip>
        {zones.map((z) => (
          <FilterChip key={z.id} on={picked === z.id} onPick={() => pick(z.id)}>
            {localized(z.name, lang)}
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
        {shown.map((piercing, i) => (
          <WorkTile
            key={piercing.id}
            order={i}
            photo={piercing.image}
            aria={`${t.modal.open}: ${piercingAlt(piercing, t, lang)}`}
            alt={piercingAlt(piercing, t, lang)}
            title={piercingPlaces(piercing, lang)}
            note={
              onProfile
                ? piercingZones(piercing, lang) || undefined
                : piercing.artist
                  ? localized(piercing.artist.nickname, lang)
                  : undefined
            }
            onOpen={() => setOpen(i)}
          />
        ))}
      </div>

      {opened && open !== null && (
        <PiercingModal
          lang={lang}
          t={t}
          piercing={opened}
          noProfileLink={onProfile}
          position={`${open + 1} / ${shown.length}`}
          onClose={() => setOpen(null)}
          onPrev={() => setOpen((at) => (at === null ? at : (at - 1 + shown.length) % shown.length))}
          onNext={() => setOpen((at) => (at === null ? at : (at + 1) % shown.length))}
        />
      )}
    </>
  );
}
