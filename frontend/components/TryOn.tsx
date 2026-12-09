"use client";

import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { bookPath, displayCase, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { design, inkFrom, sampleDesigns, type Design } from "@/lib/sketch";
import { FigureSwitch } from "./FigureSwitch";
import type { BodyZone } from "./three/body";
import { TryOnFigure } from "./TryOnFigure";
import { TryOnSkin } from "./TryOnSkin";
import { ArrowUpRightIcon } from "./ui/Icons";

/** The skin colours the figure is offered in, lightest first; any other can be picked beside them. */
const TONES = ["#f0d8c8", "#e0bfa8", "#cfa283", "#b07f5f", "#855a40", "#4d3326"];

export type TryOnProps = {
  lang: Locale;
  t: Dictionary["tryOn"];
  /** the names of the parts of the body, as the pain map has them */
  zoneNames: Record<BodyZone, string>;
  bookLabel: string;
};

/**
 * The try-on: a design (one of ours, or the visitor's own drawing) seen on
 * the body before it is tattooed. On the 3D figure it follows the body's
 * curve where the visitor taps; on their own photo, or in front of their
 * camera, they drag it to its place.
 *
 * It is loaded in the browser only (components/TryOnLoader.tsx): the designs
 * are drawn there, and nothing a visitor brings ever leaves it.
 */
export default function TryOn({ lang, t, zoneNames, bookLabel }: TryOnProps) {
  const [samples] = useState(sampleDesigns);
  const [own, setOwn] = useState<Design | null>(null);
  const [chosen, setChosen] = useState<Design>(samples[0]);
  const [unread, setUnread] = useState(false);
  const [mode, setMode] = useState<"figure" | "skin">("figure");
  /** 0 to 100: how large the design is, from a small piece to a large one */
  const [scale, setScale] = useState(35);
  const [angle, setAngle] = useState(0);
  const [opacity, setOpacity] = useState(90);
  const [zone, setZone] = useState<BodyZone | null>(null);
  const [tone, setTone] = useState(TONES[1]);
  const [failed, setFailed] = useState(false);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const drawing = await createImageBitmap(file);
      const mine = design(inkFrom(drawing, drawing.width, drawing.height));
      drawing.close();
      setOwn(mine);
      setChosen(mine);
      setUnread(false);
    } catch {
      setUnread(true);
    }
  }

  const tab = (value: typeof mode, label: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
      className={`h-10 rounded-full border px-4 text-[14.5px] transition-colors ${
        mode === value ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
      }`}
    >
      {label}
    </button>
  );

  const slider = (label: string, value: number, set: (value: number) => void, min: number, max: number, unit: string) => (
    <label className="block">
      <span className="flex justify-between text-[14.5px] text-cream">
        {label}
        <span className="font-light text-muted">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => set(Number(event.target.value))}
        className="mt-2 h-6 w-full accent-gold"
      />
    </label>
  );

  const thumb = (item: Design, label: string) => (
    <button
      key={item.url}
      type="button"
      aria-label={label}
      aria-pressed={chosen === item}
      onClick={() => setChosen(item)}
      className={`h-[76px] w-[76px] rounded-[12px] border-2 bg-cream p-2 transition-colors ${
        chosen === item ? "border-gold" : "border-transparent hover:border-cream/60"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn in the browser */}
      <img src={item.url} alt="" className="h-full w-full object-contain" />
    </button>
  );

  return (
    <section
      aria-label={t.title}
      className="grid items-start gap-x-12 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:pl-5 lg:pt-14"
    >
      <div className="overflow-hidden rounded-[18px] border border-cream/12 bg-surface">
        <div role="group" aria-label={t.modesAria} className="flex flex-wrap gap-2.5 border-b border-cream/12 px-5 py-4">
          {tab("figure", t.modeFigure)}
          {tab("skin", t.modeSkin)}
        </div>

        {mode === "skin" ? (
          <TryOnSkin designUrl={chosen.url} width={12 + scale * 0.6} angle={angle} opacity={opacity / 100} t={t} />
        ) : (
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
              <TryOnFigure
                design={chosen.canvas}
                size={0.05 + scale * 0.0033}
                angle={angle}
                opacity={opacity / 100}
                tone={tone}
                onPlace={setZone}
                onFail={() => setFailed(true)}
                label={t.figureAria}
              />
            )}
          </div>
        )}

        <p className="border-t border-cream/12 px-5 py-4 text-[14px] font-light text-muted">
          {mode === "figure" ? t.figureHint : t.skinHint}
        </p>
      </div>

      <div className="min-w-0">
        <h2 className="caps label-caps">{displayCase(t.designTitle, lang)}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {samples.map((item, i) => thumb(item, t.samples[i]))}
          {own && thumb(own, t.ownDesign)}
        </div>
        <label className="btn btn-outline btn-sm mt-4 cursor-pointer focus-within:border-gold">
          {t.upload}
          <input type="file" accept="image/*" className="sr-only" onChange={upload} />
        </label>
        <p role="status" className="mt-3 text-[14px] font-light leading-[21px] text-muted">
          {unread ? t.uploadError : t.uploadHint}
        </p>

        <h2 className="caps label-caps mt-9 border-t border-cream/12 pt-7">{displayCase(t.adjustTitle, lang)}</h2>
        <div className="mt-4 flex flex-col gap-4">
          {slider(t.size, scale, setScale, 0, 100, "")}
          {slider(t.rotation, angle, setAngle, -180, 180, "°")}
          {slider(t.opacity, opacity, setOpacity, 30, 100, "%")}
        </div>

        {mode === "figure" && (
          <div className="mt-6">
            <p className="text-[14.5px] text-cream">{t.skinTone}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              {TONES.map((colour, i) => (
                <button
                  key={colour}
                  type="button"
                  aria-label={`${t.skinTone} ${i + 1}`}
                  aria-pressed={tone === colour}
                  onClick={() => setTone(colour)}
                  className={`h-9 w-9 rounded-full border-2 transition-colors ${
                    tone === colour ? "border-gold" : "border-cream/25 hover:border-cream/60"
                  }`}
                  style={{ backgroundColor: colour }}
                />
              ))}
              {/* any other colour, from the browser's own picker */}
              <label className="relative flex h-9 cursor-pointer items-center gap-2 rounded-full border border-cream/28 px-3.5 text-[13.5px] text-cream transition-colors focus-within:border-gold hover:border-cream/60">
                {!TONES.includes(tone) && (
                  <span aria-hidden className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: tone }} />
                )}
                {t.skinToneOther}
                <input
                  type="color"
                  value={tone}
                  onChange={(event) => setTone(event.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>
        )}

        {mode === "figure" && zone && (
          <p aria-live="polite" className="mt-6 text-[16px] text-cream">
            <span className="font-light text-muted">{t.placedOn}:</span> {zoneNames[zone]}
          </p>
        )}

        <Link
          href={bookPath(lang, mode === "figure" && zone ? { placement: zone } : {})}
          className="btn btn-gold mt-7"
        >
          {bookLabel} <ArrowUpRightIcon className="h-[13px] w-[13px]" />
        </Link>
        <p className="mt-6 text-[14px] font-light leading-[21px] text-muted">{t.privacy}</p>
      </div>
    </section>
  );
}
