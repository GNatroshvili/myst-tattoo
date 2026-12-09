"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useFigureSex } from "@/lib/figure-sex";
import { bookPath, displayCase, localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { painColors, painLevels } from "@/lib/pain-map";
import { zonesOn, type MapZone } from "@/lib/piercing-map";
import { FigureSwitch } from "./FigureSwitch";
import { ListSelect } from "./ListSelect";
import { ArrowUpRightIcon } from "./ui/Icons";

/** The 3D figure and three.js with it are fetched in the browser, after the page. */
const PiercingFigure = dynamic(() => import("./PiercingFigure").then((module) => module.PiercingFigure), {
  ssr: false,
  loading: () => <div aria-hidden className="h-full w-full animate-pulse bg-cream/[0.03]" />,
});

type Props = {
  lang: Locale;
  t: Dictionary["piercingMap"];
  /** the words of the pain scale, shared with the pain map */
  pain: Pick<Dictionary["painMap"], "levelLabel" | "levelOf" | "levels">;
  bookLabel: string;
  /** the zones on the map, each with its places: what the admin panel marked on the figure */
  zones: MapZone[];
};

/**
 * The piercing map: the 3D figure on the left, with a button for each zone
 * of the body over it; on the right what the picked piercing is, how long it
 * heals, how it feels and what it costs, and under it every placement of the
 * zone as a button. The zones, the places and their marks come from the
 * admin panel; there is at least one zone (the page shows a note otherwise). The
 * buttons pick the same marks as a tap on the figure, so the map works from
 * the keyboard, with a screen reader, and where the browser cannot draw in 3D.
 *
 * The figure is the man's or the woman's, as the visitor chose; each shows
 * the places the admin panel marked on it.
 *
 * On a narrow screen the two stand one under the other, and the buttons
 * would be a screen below the figure. There every placement, zone by zone,
 * is in a drop-down over the figure instead (the site's own, as in the
 * booking form): picking one opens its zone too.
 */
export function PiercingMap({ lang, t, pain, bookLabel, zones }: Props) {
  const [sex] = useFigureSex();
  const [zoneId, setZone] = useState(zones[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  /** what is marked on the figure shown */
  const shown = useMemo(() => zonesOn(zones, sex), [zones, sex]);
  // none where the admin panel has marked the other figure only
  const zone = shown.find((known) => known.id === zoneId) ?? shown.at(0);
  const point = zone?.places.find((known) => known.id === selected);

  return (
    <section
      aria-label={t.title}
      className="grid items-start gap-x-12 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:pl-5 lg:pt-14"
    >
      <div className="overflow-hidden rounded-[18px] border border-cream/12 bg-surface">
        <div className="border-b border-cream/12 px-5 py-4">
          <div role="group" aria-label={t.zonesAria} className="flex flex-wrap gap-2.5">
            {shown.map((known) => (
              <button
                key={known.id}
                type="button"
                aria-pressed={known.id === zone?.id}
                onClick={() => {
                  setZone(known.id);
                  setSelected(null);
                }}
                // a long zone name takes two lines on a phone: the button grows with it
                className={`min-h-10 rounded-[20px] border px-4 py-1.5 text-[14.5px] leading-[19px] transition-colors ${
                  known.id === zone?.id ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
                }`}
              >
                {known.name}
              </button>
            ))}
            {/* keeps the row's height where this figure has no zones */}
            {shown.length === 0 && <span aria-hidden className="h-10" />}
          </div>
          {shown.length > 0 && (
            <div className="mt-3 lg:hidden">
              <ListSelect
                id="piercing-map-place"
                label={t.promptTitle}
                placeholder={t.promptTitle}
                value={point?.id ?? ""}
                options={shown.flatMap((known) =>
                  known.places.map((place) => ({ value: place.id, label: place.name, group: displayCase(known.name, lang) })),
                )}
                onChange={(id) => {
                  const home = shown.find((known) => known.places.some((place) => place.id === id));
                  if (home) setZone(home.id);
                  setSelected(home ? id : null);
                }}
                long
              />
            </div>
          )}
        </div>
        <div className="relative h-[440px] sm:h-[560px]">
          {!failed && (
            <FigureSwitch
              label={t.figureChoice}
              names={{ male: t.figureMale, female: t.figureFemale }}
              className="absolute left-4 top-4 z-[1] bg-surface/80"
            />
          )}
          {failed || !zone ? (
            <p className="flex h-full items-center justify-center px-8 text-center text-[17px] font-light leading-[25px] text-body">
              {zone ? t.noWebgl : t.figureEmpty}
            </p>
          ) : (
            <PiercingFigure
              zones={zones}
              zone={zone.id}
              selected={selected}
              onSelect={setSelected}
              onFail={() => setFailed(true)}
              label={t.figureAria}
            />
          )}
        </div>
        <p className="border-t border-cream/12 px-5 py-4 text-[14px] font-light text-muted">{t.hint}</p>
      </div>

      <div className="min-w-0">
        {/* read out when a piercing is picked; as tall as what it says, with no room kept for the longer text */}
        <div aria-live="polite">
          {point ? (
            <>
              <h2 className="display text-[length:calc(clamp(34px,4vw,46px)*var(--display-scale))] leading-[1.05] tracking-[0.5px] text-cream">
                {displayCase(point.name, lang)}
              </h2>
              <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-4">
                {point.healing && (
                  <div>
                    <dt className="caps label-caps">{displayCase(t.healing, lang)}</dt>
                    <dd className="mt-2 text-[17px] text-cream">{point.healing}</dd>
                  </div>
                )}
                <div>
                  <dt className="caps label-caps">{displayCase(pain.levelLabel, lang)}</dt>
                  <dd className="mt-2 flex items-center gap-3 text-[17px] text-cream">
                    <span aria-hidden className="flex gap-1">
                      {painLevels.map((level) => (
                        <span
                          key={level}
                          className="h-2.5 w-6 rounded-full bg-cream/12"
                          style={level <= point.level ? { backgroundColor: painColors[point.level] } : undefined}
                        />
                      ))}
                    </span>
                    {pain.levels[point.level - 1]}
                    <span className="sr-only">, {pain.levelOf.replace("{level}", String(point.level))}</span>
                  </dd>
                </div>
                <div>
                  <dt className="caps label-caps">{displayCase(t.price, lang)}</dt>
                  <dd className="mt-2 text-[17px] text-cream">{point.price}</dd>
                </div>
              </dl>
              {point.text && <p className="mt-5 text-[18px] font-light leading-[27px] text-body">{point.text}</p>}
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={bookPath(lang, { service: "piercing" })} className="btn btn-gold">
                  {bookLabel} <ArrowUpRightIcon className="h-[13px] w-[13px]" />
                </Link>
                <Link href={localePath(lang, "/piercing")} className="btn btn-outline">
                  {t.prices}
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="display text-[length:calc(clamp(34px,4vw,46px)*var(--display-scale))] leading-[1.05] tracking-[0.5px] text-cream">
                {displayCase(t.promptTitle, lang)}
              </h2>
              <p className="mt-5 text-[18px] font-light leading-[27px] text-body">{t.promptText}</p>
            </>
          )}
        </div>

        {/* on a narrow screen the drop-down over the figure stands for these */}
        {zone && (
          <h3 className="caps label-caps mt-9 border-t border-cream/12 pt-7 max-lg:hidden">{displayCase(zone.name, lang)}</h3>
        )}
        <ul className="mt-4 flex flex-wrap gap-2.5 max-lg:hidden">
          {zone?.places.map((known) => {
            const on = known.id === selected;
            return (
              <li key={known.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelected(on ? null : known.id)}
                  className={`h-11 rounded-full border px-4 text-[15px] transition-colors ${
                    on ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
                  }`}
                >
                  {known.name}
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-7 text-[14px] font-light leading-[21px] text-muted">{t.disclaimer}</p>
      </div>
    </section>
  );
}
