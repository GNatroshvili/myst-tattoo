"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { displayCase, localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { tourPublished } from "@/lib/tour";
import { Reveal } from "./motion/Reveal";
import { SectionDivider } from "./SectionDivider";
import { ArrowRightIcon } from "./ui/Icons";

const BodyFigure = dynamic(() => import("./BodyFigure").then((module) => module.BodyFigure), { ssr: false });

/** The 3D pages, in the order the section lists them; the tour joins once it has the studio's photos. */
const pages = [
  { key: "tryOn", href: "/try-on" },
  { key: "painMap", href: "/pain-map" },
  { key: "piercingMap", href: "/piercing-map" },
  ...(tourPublished ?([{ key: "tour", href: "/tour" }] as const) : []),
] as const;

/**
 * The home page's way into the site's 3D pages: the figure of the pain map
 * beside a line for each page. The figure is a picture here: it cannot be
 * touched, and it turns as the page is scrolled.
 *
 * three.js is fetched only when the section comes near the screen, so the
 * top of the home page does not wait for it.
 */
export function Explore3d({ lang, t }: { lang: Locale; t: Dictionary["explore3d"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const target = box.current;
    if (!target) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        watch.disconnect();
      },
      { rootMargin: "500px" },
    );
    watch.observe(target);
    return () => watch.disconnect();
  }, []);

  return (
    <section aria-labelledby="explore3d-title" className="pt-16 lg:pt-[84px]">
      <Reveal>
        <SectionDivider />
      </Reveal>
      <div className="mt-8 grid items-center gap-x-12 gap-y-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pl-5">
        <div ref={box} className="h-[340px] md:h-[440px]">
          {near && !failed && <BodyFigure tint="pain" still label={t.figureAria} onFail={() => setFailed(true)} />}
        </div>

        <Reveal className="min-w-0">
          <p className="caps eyebrow">{displayCase(t.eyebrow, lang)}</p>
          <h2
            id="explore3d-title"
            className="display mt-5 text-balance text-[length:calc(clamp(38px,4.6vw,58px)*var(--display-scale))] leading-[1.04] tracking-[0.5px] text-cream"
          >
            {displayCase(t.title, lang)}
          </h2>
          <p className="mt-4 max-w-[520px] text-[18px] font-light leading-[26px] text-body">{t.lead}</p>

          <ul className="mt-7 border-t border-cream/18">
            {pages.map((page) => (
              <li key={page.key} className="border-b border-cream/18">
                <Link href={localePath(lang, page.href)} className="link-arrow min-h-[72px] w-full justify-between gap-5 py-3.5">
                  <span className="min-w-0">
                    <span className="block text-[18px]">{t.items[page.key].title}</span>
                    <span className="mt-0.5 block text-[15px] font-light leading-[21px] text-muted">
                      {t.items[page.key].text}
                    </span>
                  </span>
                  <ArrowRightIcon className="h-3 w-[18px] shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
