import { Italiana, Noto_Sans_Georgian, Noto_Serif_Georgian, Outfit } from "next/font/google";

/** The site's typefaces, shared by the public pages and the admin panel. */

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const italiana = Italiana({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-italiana",
  display: "swap",
});

// Georgian companions: Outfit and Italiana have no Georgian letters, so these
// take over for them. Neither is preloaded: an English page needs the first
// only for the three letters of the language switcher, and never the second.
const georgianSans = Noto_Sans_Georgian({
  subsets: ["georgian"],
  variable: "--font-georgian-sans",
  display: "swap",
  preload: false,
});

// Georgian headings are set in one weight, the light one (globals.css:
// `html:lang(ka) .display`), so that is the only one asked for: a file a third
// the size of the one that holds every weight. (Asking for two weights brings
// that large file back.) A Georgian title shown on the English site, where
// headings are regular, is drawn in this light cut too.
const georgianSerif = Noto_Serif_Georgian({
  subsets: ["georgian"],
  weight: "300",
  variable: "--font-georgian-serif",
  display: "swap",
  preload: false,
});

/** Class names for `<html>`: they define the font variables globals.css reads. */
export const fontVariables = `${outfit.variable} ${italiana.variable} ${georgianSans.variable} ${georgianSerif.variable}`;
