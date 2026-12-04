import type { Locale } from "./i18n/config";
import type { Dictionary } from "./i18n/dictionaries/en";
import { localized, type Tattoo } from "./types";

/** A tattoo's styles in one line, "Fine line / Blackwork"; "" when it has none. */
export function tattooStyles(tattoo: Tattoo, lang: Locale) {
  return tattoo.styles.map((style) => localized(style.name, lang)).join(" / ");
}

/** Whether a tattoo has the style with this id; "all" matches every tattoo. */
export const hasStyle = (tattoo: Tattoo, styleId: string) =>
  styleId === "all" || tattoo.styles.some((style) => style.id === styleId);

/** What a tattoo's photo shows, in words: "Fine line tattoo by Nino". */
export function tattooAlt(tattoo: Tattoo, t: Dictionary["tattoos"], lang: Locale) {
  const artist = tattoo.artist ? localized(tattoo.artist.nickname, lang) : "";
  // its styles can be gone from under an old tattoo: then it is simply a tattoo
  const style = tattooStyles(tattoo, lang);
  if (!style) return artist ? t.photoAltPlainBy.replace("{artist}", artist) : t.photoAltPlain;
  return artist
    ? t.photoAltBy.replace("{style}", style).replace("{artist}", artist)
    : t.photoAlt.replace("{style}", style);
}
