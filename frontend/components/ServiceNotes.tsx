import { useId } from "react";
import { displayCase, type Locale } from "@/lib/i18n/config";
import { Reveal } from "./motion/Reveal";
import { StarRule } from "./StarRule";

type Notes = {
  eyebrow: string;
  title: string;
  lead: string;
  items: readonly { title: string; text: string }[];
};

/**
 * What a gallery page shows, in words: a heading with a sentence beside it,
 * and one short note for each thing the page is about (the tattoo styles the
 * studio is asked for, the kinds of piercing it does).
 *
 * The galleries themselves are photographs with one-word labels. These notes
 * say what the photographs cannot: which styles and services there are and how
 * each begins, for a visitor deciding what to ask for and for a search engine
 * reading the page.
 *
 * It is laid out like the home page's "what the studio does" section
 * (StudioServices): the heading on the left, the notes beside it.
 */
export function ServiceNotes({ lang, id, notes }: { lang: Locale; id: string; notes: Notes }) {
  const titleId = useId();

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="grid scroll-mt-6 grid-cols-[minmax(0,1fr)] gap-y-9 pt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16 lg:pl-5 lg:pt-[84px]"
    >
      <Reveal>
        <p className="caps eyebrow">{displayCase(notes.eyebrow, lang)}</p>
        <h2
          id={titleId}
          className="display mt-5 text-balance text-[length:calc(clamp(34px,3.7vw,48px)*var(--display-scale))] leading-[1.06] tracking-[0.5px] text-cream"
        >
          {displayCase(notes.title, lang)}
        </h2>
        <StarRule className="-ml-[5px] mt-5" star="h-[26px] w-[26px]" />
        <p className="mt-6 max-w-[400px] text-[17px] font-light leading-[25px] text-body">{notes.lead}</p>
      </Reveal>

      <Reveal delay={0.12} className="min-w-0">
        <ul className="border-t border-cream/18">
          {notes.items.map((item) => (
            <li key={item.title} className="border-b border-cream/18 px-1 py-5">
              <h3 className="text-[18px] font-medium leading-[26px] text-cream sm:text-[20px]">{item.title}</h3>
              <p className="mt-1.5 max-w-[560px] text-[16px] font-light leading-[25px] text-body sm:text-[17px] sm:leading-[26px]">
                {item.text}
              </p>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
