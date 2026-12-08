"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { tourPublished, tourScenes } from "@/lib/tour";

/** The viewer and three.js with it are fetched in the browser, after the page. */
const TourViewer = dynamic(() => import("./TourViewer").then((module) => module.TourViewer), {
  ssr: false,
  loading: () => <div aria-hidden className="h-full w-full animate-pulse bg-cream/[0.03]" />,
});

/**
 * The studio's 360° tour: one room at a time to look around in, and a button
 * for each room where there are several (lib/tour.ts lists them). Until the
 * studio's photos are added it shows a drawn demo panorama, and says so.
 */
export function Tour({ t }: { t: Dictionary["tour"] }) {
  const [room, setRoom] = useState(tourScenes[0]?.id ?? null);
  const [failed, setFailed] = useState(false);
  const scene = tourScenes.find((known) => known.id === room);
  const names: Record<string, string> = t.scenes;

  return (
    <section aria-label={t.title} className="pt-10 lg:pl-5 lg:pt-14">
      <div className="overflow-hidden rounded-[18px] border border-cream/12 bg-surface">
        <div className="h-[62vh] max-h-[640px] min-h-[380px]">
          {failed ? (
            <p className="flex h-full items-center justify-center px-8 text-center text-[17px] font-light leading-[25px] text-body">
              {t.noWebgl}
            </p>
          ) : (
            <TourViewer
              image={scene?.image ?? null}
              demoLabels={t.demoLabels}
              onFail={() => setFailed(true)}
              label={t.viewerAria}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-cream/12 px-5 py-4">
          <p className="text-[14px] font-light text-muted">{t.hint}</p>
          {tourScenes.length > 1 && (
            <div role="group" aria-label={t.scenesAria} className="flex flex-wrap gap-2.5">
              {tourScenes.map((known) => (
                <button
                  key={known.id}
                  type="button"
                  aria-pressed={known.id === room}
                  onClick={() => setRoom(known.id)}
                  className={`h-10 rounded-full border px-4 text-[14.5px] transition-colors ${
                    known.id === room ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
                  }`}
                >
                  {names[known.id] ?? known.id}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {!tourPublished && (
        <p className="mt-5 text-[15px] font-light leading-[22px] text-muted">{t.demoNote}</p>
      )}
    </section>
  );
}
