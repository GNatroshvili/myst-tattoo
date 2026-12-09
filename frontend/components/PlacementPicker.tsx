"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { painZones, type PainZoneId } from "@/lib/pain-map";
import { FigureSwitch } from "./FigureSwitch";

/** The 3D figure, fetched when the window is first opened: the form itself does not wait for it. */
const BodyFigure = dynamic(() => import("./BodyFigure").then((module) => module.BodyFigure), {
  ssr: false,
  loading: () => <div aria-hidden className="h-full w-full animate-pulse bg-cream/[0.03]" />,
});

type Props = {
  t: Dictionary["form"]["placementPicker"];
  /** the names of the parts of the body */
  zones: Record<PainZoneId, string>;
  value: PainZoneId | null;
  onPick: (zone: PainZoneId | null) => void;
  /** the words on the button that opens the window */
  label: string;
};

/**
 * Where on the body the tattoo is to go, chosen on the 3D figure: a button
 * in the booking form opens a window with the figure and, beside it, the
 * same places as a list. The place picked goes into the booking message.
 */
export function PlacementPicker({ t, zones, value, onPick, label }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // the figure is drawn only while the window is open
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        className="flex h-9 items-center rounded-full border border-cream/28 px-3.5 text-[13.5px] leading-none text-cream transition-colors hover:border-cream/60"
      >
        {label}
      </button>

      <dialog
        ref={dialog}
        aria-label={t.title}
        onClose={() => setOpen(false)}
        // a press on the veil around the window closes it
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="m-auto max-h-[92dvh] w-[min(92vw,760px)] overflow-y-auto rounded-[18px] border border-cream/16 bg-surface p-0 text-body backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
            <div className="relative h-[300px] sm:h-[500px]">
              {!failed && (
                <FigureSwitch
                  label={t.figureChoice}
                  names={{ male: t.figureMale, female: t.figureFemale }}
                  className="absolute left-3 top-3 z-[1] bg-surface/80"
                />
              )}
              {failed ? (
                <p className="flex h-full items-center justify-center px-8 text-center text-[16px] font-light leading-6">
                  {t.noWebgl}
                </p>
              ) : (
                <BodyFigure
                  tint="plain"
                  selected={value}
                  onSelect={onPick}
                  onFail={() => setFailed(true)}
                  label={t.figureAria}
                />
              )}
            </div>

            <div className="flex min-w-0 flex-col border-cream/12 p-5 max-sm:border-t sm:border-l">
              <h2 className="text-[19px] font-medium text-cream">{t.title}</h2>
              <p className="mt-2 text-[14.5px] font-light leading-[21px] text-muted">{t.hint}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {painZones.map((zone) => {
                  const on = zone.id === value;
                  return (
                    <li key={zone.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => onPick(on ? null : zone.id)}
                        className={`h-9 rounded-full border px-3 text-[13.5px] transition-colors ${
                          on ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
                        }`}
                      >
                        {zones[zone.id]}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="btn btn-gold btn-sm mt-6 self-start" onClick={() => dialog.current?.close()}>
                {t.done}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
