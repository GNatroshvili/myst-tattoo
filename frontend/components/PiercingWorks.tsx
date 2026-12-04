"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { inZone, piercingAlt, piercingPlaces, piercingZones } from "@/lib/piercing";
import { localized, type Piercing } from "@/lib/types";
import { FilterChip } from "./FilterChip";
import { PiercingModal } from "./PiercingModal";
import { WorkTile } from "./WorkTile";

/**
 * Piercings done at the studio: one row of zone filters (only the zones that
 * have photos), a count, and the masonry gallery. Each tile names the places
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
  onProfile = false,
  className = "mt-[26px]",
}: {
  lang: Locale;
  t: Dictionary["piercing"];
  piercings: Piercing[];
  onProfile?: boolean;
  /** the filters' distance from what is above them */
  className?: string;
}) {
  const [zone, setZone] = useState("all");
  /** position, among the piercings showing, of the one whose details are open */
  const [open, setOpen] = useState<number | null>(null);

  const zones = new Map<string, string>();
  for (const { places } of piercings) {
    for (const { zone } of places) if (zone) zones.set(zone.id, localized(zone.name, lang));
  }
  const shown = piercings.filter((piercing) => inZone(piercing, zone));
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
        <FilterChip on={zone === "all"} onPick={() => setZone("all")}>
          {t.all}
        </FilterChip>
        {[...zones].map(([id, name]) => (
          <FilterChip key={id} on={zone === id} onPick={() => setZone(id)}>
            {name}
          </FilterChip>
        ))}
      </div>

      <p aria-live="polite" className="ml-1 mt-6 text-[14px] leading-5 text-muted">
        {countLabel}
      </p>

      <div className="work-grid mt-3.5">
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
