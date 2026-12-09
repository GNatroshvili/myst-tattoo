import { useSyncExternalStore } from "react";

/**
 * Which of the site's two 3D figures a visitor looks at: the man or the woman
 * (components/three/body.ts). The pain map, the try-on, the piercing map and
 * the booking form's placement window all show the one picked, and the choice
 * is kept in the browser, so it follows the visitor from page to page.
 */
export type FigureSex = "male" | "female";

export const figureSexes: readonly FigureSex[] = ["male", "female"];

/** The figure a visitor sees until they pick one. */
export const FIRST_FIGURE: FigureSex = "male";

const KEY = "myst-figure";
const EVENT = "myst-figure-change";
/** the choice, for a browser that does not let the site keep it (it lasts the visit) */
let remembered: FigureSex | null = null;

function readFigureSex(): FigureSex {
  try {
    const value = localStorage.getItem(KEY);
    if (value === "male" || value === "female") return value;
  } catch {
    // kept in `remembered` for this visit
  }
  return remembered ?? FIRST_FIGURE;
}

export function saveFigureSex(sex: FigureSex) {
  remembered = sex;
  try {
    localStorage.setItem(KEY, sex);
  } catch {
    // kept in `remembered` for this visit
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Told when the choice changes, here or in another tab. */
function onFigureSexChange(callback: () => void) {
  const fromStorage = (event: StorageEvent) => {
    if (event.key === KEY) callback();
  };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", fromStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", fromStorage);
  };
}

/** The figure picked, and a way to pick the other. The page as the server sends it shows the first figure. */
export function useFigureSex(): [FigureSex, (sex: FigureSex) => void] {
  const sex = useSyncExternalStore(onFigureSexChange, readFigureSex, () => FIRST_FIGURE);
  return [sex, saveFigureSex];
}
