"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { bookPath, displayCase, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { painColors, painLevels, painZones, type PainZoneId, type PainZoneWords } from "@/lib/pain-map";
import { FigureSwitch } from "./FigureSwitch";
import { ListSelect } from "./ListSelect";
import { ArrowUpRightIcon } from "./ui/Icons";

/**
 * The 3D figure and three.js with it are fetched in the browser, after the
 * page: the text, the list of placements and everything else on the page are
 * there without them.
 */
const BodyFigure = dynamic(() => import("./BodyFigure").then((module) => module.BodyFigure), {
  ssr: false,
  loading: () => <div aria-hidden className="h-full w-full animate-pulse bg-cream/[0.03]" />,
});

type Props = {
  lang: Locale;
  t: Dictionary["painMap"];
  /** the booking button's words */
  bookLabel: string;
  /** every zone's level, name and text: the site's own, with what the admin panel changed */
  zones: PainZoneWords;
};

/**
 * The pain map: the 3D figure on the left; on the right what the picked
 * placement feels like, and under it every placement as a button. The
 * buttons pick the same zones as a tap on the figure, so the map works from
 * the keyboard, with a screen reader, and where the browser cannot draw in 3D.
 *
 * On a narrow screen the two stand one under the other, and the buttons
 * would be a screen below the figure. There the placements are a drop-down
 * over the figure instead (the site's own, as in the booking form), so one is
 * picked with the figure in view.
 */
export function PainMap({ lang, t, bookLabel, zones }: Props) {
  const [selected, setSelected] = useState<PainZoneId | null>(null);
  const [failed, setFailed] = useState(false);
  const zone = selected ? { id: selected, ...zones[selected] } : null;
  const levels = Object.fromEntries(painZones.map((known) => [known.id, zones[known.id].level]));

  return (
    <section
      aria-label={t.title}
      className="grid items-start gap-x-12 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:pl-5 lg:pt-14"
    >
      <div className="overflow-hidden rounded-[18px] border border-cream/12 bg-surface">
        <div className="border-b border-cream/12 px-5 py-4 lg:hidden">
          <ListSelect
            id="pain-map-place"
            label={t.promptTitle}
            placeholder={t.promptTitle}
            value={selected ?? ""}
            options={painZones.map((known) => ({
              value: known.id,
              label: zones[known.id].name,
              dot: painColors[zones[known.id].level],
            }))}
            onChange={(id) => setSelected(painZones.find((known) => known.id === id)?.id ?? null)}
            long
          />
        </div>
        <div className="relative h-[440px] sm:h-[560px]">
          {!failed && (
            <FigureSwitch
              label={t.figureChoice}
              names={{ male: t.figureMale, female: t.figureFemale }}
              className="absolute left-4 top-4 z-[1] bg-surface/80"
            />
          )}
          {failed ? (
            <p className="flex h-full items-center justify-center px-8 text-center text-[17px] font-light leading-[25px] text-body">
              {t.noWebgl}
            </p>
          ) : (
            <BodyFigure
              tint="pain"
              levels={levels}
              selected={selected}
              onSelect={setSelected}
              onFail={() => setFailed(true)}
              label={t.figureAria}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-cream/12 px-5 py-4">
          <p className="text-[14px] font-light text-muted">{t.hint}</p>
          <div role="img" aria-label={`${t.legendAria}: ${t.legendLow} – ${t.legendHigh}`} className="flex items-center gap-2.5">
            <span className="text-[13px] text-muted">{t.legendLow}</span>
            <span className="flex gap-1">
              {painLevels.map((level) => (
                <span key={level} className="h-2.5 w-6 rounded-full" style={{ backgroundColor: painColors[level] }} />
              ))}
            </span>
            <span className="text-[13px] text-muted">{t.legendHigh}</span>
          </div>
        </div>
      </div>

      <div className="min-w-0">
        {/* read out when a placement is picked; as tall as what it says, with no room kept for the longer text */}
        <div aria-live="polite">
          {zone ? (
            <>
              <p className="caps label-caps">{displayCase(t.levelLabel, lang)}</p>
              <h2 className="display mt-3 text-[length:calc(clamp(34px,4vw,46px)*var(--display-scale))] leading-[1.05] tracking-[0.5px] text-cream">
                {displayCase(zone.name, lang)}
              </h2>
              <div className="mt-5 flex items-center gap-4">
                <span aria-hidden className="flex gap-1.5">
                  {painLevels.map((level) => (
                    <span
                      key={level}
                      className="h-3 w-9 rounded-full bg-cream/12"
                      style={level <= zone.level ? { backgroundColor: painColors[zone.level] } : undefined}
                    />
                  ))}
                </span>
                <p className="text-[17px] text-cream">
                  {t.levels[zone.level - 1]}{" "}
                  <span className="text-[15px] font-light text-muted">
                    · {t.levelOf.replace("{level}", String(zone.level))}
                  </span>
                </p>
              </div>
              {zone.text && <p className="mt-5 text-[18px] font-light leading-[27px] text-body">{zone.text}</p>}
              <Link href={bookPath(lang, { placement: zone.id })} className="btn btn-gold mt-7">
                {bookLabel} <ArrowUpRightIcon className="h-[13px] w-[13px]" />
              </Link>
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
        <h3 className="caps label-caps mt-9 border-t border-cream/12 pt-7 max-lg:hidden">{displayCase(t.zonesTitle, lang)}</h3>
        <ul className="mt-4 flex flex-wrap gap-2.5 max-lg:hidden">
          {painZones.map((known) => {
            const on = known.id === selected;
            return (
              <li key={known.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelected(on ? null : known.id)}
                  className={`flex h-11 items-center gap-2.5 rounded-full border px-4 text-[15px] transition-colors ${
                    on ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
                  }`}
                >
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: painColors[zones[known.id].level] }}
                  />
                  {zones[known.id].name}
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
