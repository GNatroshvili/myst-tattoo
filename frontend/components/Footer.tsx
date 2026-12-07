import { cacheLife } from "next/cache";
import Link from "next/link";
import { bookPath, localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { site } from "@/lib/site";
import { getStudioContact } from "@/lib/studio";
import { ConsentSettings } from "./Analytics";
import { JumpLink } from "./JumpLink";
import { ArrowRightIcon, CalendarIcon, InstagramIcon, MapPinIcon } from "./ui/Icons";

const column = "flex min-w-0 items-center gap-6 py-1.5";
const divided = "md:border-l md:border-cream/18 md:pl-7 lg:pl-16";
const icon = "h-[34px] w-[34px] shrink-0";
const link = "transition-colors hover:text-gold";

/**
 * The year beside the copyright sign, on the studio's own clock. Worked out
 * again once a day, so pages built last year turn the year by themselves and
 * do not wait for the site to be deployed again.
 */
async function Year() {
  "use cache";
  cacheLife("days");
  return new Intl.DateTimeFormat("en", { timeZone: site.timeZone, year: "numeric" }).format(new Date());
}

/** The studio's phone number, as a link that calls it: the one set in the admin panel, or the site's own. */
async function Phone({ aria }: { aria: string }) {
  const { tel, display } = await getStudioContact();
  return (
    <a href={`tel:${tel}`} aria-label={aria.replace("{phone}", display)} className={`whitespace-nowrap ${link}`}>
      {display}
    </a>
  );
}

/**
 * Three columns. On wide screens their widths follow the design exactly: it
 * sizes each column by its content (260 / 320 / 260px) and adds the left inset
 * (and the 1px divider) on top, so the starting widths here include both.
 * Under them, on a hairline, the studio's name, the link to the privacy policy
 * and "Cookie settings", which asks again whether analytics may run.
 *
 * The first column is the studio's address, the same on every page and the
 * same as on Google Maps (lib/site.ts), which it opens, with the opening hours
 * and the phone number under it.
 *
 * "Contact us" scrolls to the form on the home page (`home`), and opens the
 * booking page from every other one.
 */
export function Footer({ lang, dict, home = false }: { lang: Locale; dict: Dictionary; home?: boolean }) {
  const t = dict.footer;
  // the hours' sentence around the time range, which is kept on one line
  const [hoursBefore, hoursAfter = ""] = t.hours.split("{hours}");

  return (
    <footer className="pb-10 pt-[72px] text-[16px] font-light leading-[22px] text-cream">
      <div className="flex flex-col gap-y-6 md:flex-row md:items-center">
        <div className={`${column} md:flex-[1_1_260px] md:gap-5 md:pl-2 lg:basis-[304px] lg:gap-6 lg:pl-11`}>
          <MapPinIcon className={icon} />
          <address className="not-italic">
            <a href={site.mapUrl} target="_blank" rel="noopener noreferrer" className={link}>
              {site.address.street[lang]}
              <br />
              {t.city}
            </a>
            <span className="mt-1.5 block text-[14px] leading-5 text-muted">
              {hoursBefore}
              <span className="whitespace-nowrap">
                {site.hours.opens}–{site.hours.closes}
              </span>
              {hoursAfter}
              <br />
              <Phone aria={t.phoneAria} />
            </span>
          </address>
        </div>

        <div className={`${column} ${divided} md:flex-[1.3_1_320px] lg:basis-[385px]`}>
          <InstagramIcon className={icon} />
          <p>
            {t.follow}
            <br />
            <span className="flex flex-wrap gap-x-[14px]">
              {site.instagram.map((acc) => (
                <a
                  key={acc.handle}
                  href={acc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={link}
                >
                  {acc.handle}
                </a>
              ))}
            </span>
          </p>
        </div>

        <div className={`${column} ${divided} md:flex-[1_1_260px] lg:basis-[325px]`}>
          <CalendarIcon className={icon} />
          <p>
            {t.question}
            <br />
            {home ? (
              <JumpLink href={localePath(lang, "#idea")} className="link-arrow min-h-6 gap-3">
                {t.contact} <ArrowRightIcon className="h-3 w-[18px]" />
              </JumpLink>
            ) : (
              <Link href={bookPath(lang)} className="link-arrow min-h-6 gap-3">
                {t.contact} <ArrowRightIcon className="h-3 w-[18px]" />
              </Link>
            )}
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-cream/12 pt-5 text-[14px] leading-5 text-muted md:px-2 lg:px-11">
        {/* on a phone the line breaks between its two halves, not inside one */}
        <p>
          <span className="inline-block">
            © <Year /> {site.name}.
          </span>{" "}
          <span className="inline-block">{t.rights}</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-6">
          <Link href={localePath(lang, "/privacy")} className={`flex min-h-11 items-center ${link}`}>
            {t.privacy}
          </Link>
          <ConsentSettings label={t.cookieSettings} className={`flex min-h-11 items-center ${link}`} />
        </div>
      </div>
    </footer>
  );
}
