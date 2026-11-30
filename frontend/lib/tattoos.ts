import type { Locale } from "./i18n/config";
import type { Dictionary } from "./i18n/dictionaries/en";
import { localized, type Tattoo } from "./types";

/** What a tattoo's photo shows, in words: "Fine line tattoo by Nino". */
export function tattooAlt(tattoo: Tattoo, t: Dictionary["tattoos"], lang: Locale) {
  const artist = tattoo.artist ? localized(tattoo.artist.nickname, lang) : "";
  // a style can be gone from under an old tattoo: then it is simply a tattoo
  if (!tattoo.style) return artist ? t.photoAltPlainBy.replace("{artist}", artist) : t.photoAltPlain;
  const style = localized(tattoo.style.name, lang);
  return artist
    ? t.photoAltBy.replace("{style}", style).replace("{artist}", artist)
    : t.photoAlt.replace("{style}", style);
}
