import type { Locale } from "./config";

/**
 * The words of the page shown when a page could not be drawn
 * (app/[lang]/error.tsx). They are kept apart from the dictionaries on
 * purpose: that page is drawn in the browser, which should not have to
 * download every other word of the site to say four things.
 */
export const errorCopy: Record<Locale, { title: string; text: string; retry: string; home: string }> = {
  en: {
    title: "Something went wrong",
    text: "This page could not be loaded just now. Please try again in a moment.",
    retry: "Try again",
    home: "Back home",
  },
  ka: {
    title: "რაღაც შეფერხდა",
    text: "გვერდი ახლა ვერ ჩაიტვირთა. სცადე ხელახლა ცოტა ხანში.",
    retry: "ხელახლა ცდა",
    home: "მთავარზე დაბრუნება",
  },
};
