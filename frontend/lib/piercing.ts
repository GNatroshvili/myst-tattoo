import type { Locale } from "./i18n/config";
import type { Dictionary } from "./i18n/dictionaries/en";
import { localized, type Piercing } from "./types";

/** What a piercing's photo shows, in words: "Nose piercing by Nino". */
export function piercingAlt(piercing: Piercing, t: Dictionary["piercing"], lang: Locale) {
  const artist = piercing.artist ? localized(piercing.artist.nickname, lang) : "";
  // a place can be gone from under an old photo: then it is simply a piercing
  if (!piercing.place) return artist ? t.photoAltPlainBy.replace("{artist}", artist) : t.photoAltPlain;
  const place = localized(piercing.place.name, lang);
  return artist
    ? t.photoAltBy.replace("{place}", place).replace("{artist}", artist)
    : t.photoAlt.replace("{place}", place);
}
