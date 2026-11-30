import { useId } from "react";
import Link from "next/link";
import { displayCase, localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { JumpLink } from "./JumpLink";
import { Reveal } from "./motion/Reveal";
import { StarRule } from "./StarRule";
import { ArrowRightIcon } from "./ui/Icons";

/**
 * The section's lines, in the order they are shown: which of the dictionary's
 * `studio.items` each one is, and where it leads. "#idea" is the form further
 * down this page.
 */
const lines = [
  { key: "tattoos", to: "/tattoos" },
  { key: "piercing", to: "/piercing" },
  { key: "consultation", to: "#idea" },
  { key: "artists", to: "/artists" },
] as const;
/** stretched over the whole line, so the line itself can be pressed */
const lineLink =
  "link-arrow min-h-11 shrink-0 gap-2.5 self-start text-[15px] after:absolute after:inset-0 sm:self-center";

/**
 * What the studio does, in words, on the home page: a heading with a line
 * about where it is and when it is open, and beside it one line for each
 * thing a visitor comes for (tattoos, piercing, a consultation, the artists),
 * each leading to the page that shows it. The rest of the home page shows the
 * studio in pictures and figures; this is where it says so, for a visitor in a
 * hurry and for a search engine alike.
 *
 * The heading stands on the left (above, on narrower screens) and the lines
 * beside it, like the questions further down. A whole line can be pressed:
 * its link is stretched over it.
 */
export function StudioServices({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.studio;
  const titleId = useId();

  return (
    <section
      id="studio"
      aria-labelledby={titleId}
      className="grid scroll-mt-6 grid-cols-[minmax(0,1fr)] gap-y-9 pt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16 lg:pl-5 lg:pt-[84px]"
    >
      <Reveal>
        <p className="caps eyebrow">{displayCase(t.eyebrow, lang)}</p>
        <h2
          id={titleId}
          className="display mt-5 text-balance text-[length:calc(clamp(34px,3.7vw,48px)*var(--display-scale))] leading-[1.06] tracking-[0.5px] text-cream"
        >
          {displayCase(t.title, lang)}
        </h2>
        <StarRule className="-ml-[5px] mt-5" star="h-[26px] w-[26px]" />
        <p className="mt-6 max-w-[400px] text-[17px] font-light leading-[25px] text-body">{t.lead}</p>
      </Reveal>

      <Reveal delay={0.12} className="min-w-0">
        <ul className="border-t border-cream/18">
          {lines.map(({ key, to }) => {
            const item = t.items[key];
            const href = localePath(lang, to);
            const label = (
              <>
                {item.link} <ArrowRightIcon className="h-3 w-[18px]" />
              </>
            );
            return (
              <li
                key={key}
                className="group relative flex flex-col gap-x-8 gap-y-1 border-b border-cream/18 px-1 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <h3 className="text-[18px] font-medium leading-[26px] text-cream transition-colors group-hover:text-gold sm:text-[20px]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 max-w-[460px] text-[16px] font-light leading-[25px] text-body sm:text-[17px] sm:leading-[26px]">
                    {item.text}
                  </p>
                </div>
                {to.startsWith("#") ? (
                  <JumpLink href={href} className={lineLink}>
                    {label}
                  </JumpLink>
                ) : (
                  <Link href={href} className={lineLink}>
                    {label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </Reveal>
    </section>
  );
}
