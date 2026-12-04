"use client";

import { useOptimistic, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

/** A gallery's filters by name, as in the address: `{ artist: "nika", style: undefined }`. */
export type FilterValues = Record<string, string | undefined>;

/**
 * A gallery's filters, kept in the page's address (`?artist=nika&style=…`),
 * so a reload or a shared link shows the same choice. Picking one changes the
 * address; the page is then made again on the server, which asks the backend
 * for just what the filters keep. Until it arrives the chips show the new
 * choice at once (`values`) and `pending` is true. Other parts of the address
 * are left as they are.
 *
 * `values` are the filters as the server read them. `clear` empties
 * `pageKeys`: every filter on the page, not only this gallery's.
 */
export function useFilterNav(values: FilterValues, pageKeys: string[] = Object.keys(values)) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [shown, show] = useOptimistic(values);

  function go(changes: FilterValues) {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const search = params.toString();
    start(() => {
      show({ ...shown, ...changes });
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    });
  }

  return {
    values: shown,
    go,
    clear: () => go(Object.fromEntries(pageKeys.map((key) => [key, undefined]))),
    /** whether any of this gallery's filters is set */
    active: Object.values(shown).some(Boolean),
    pending,
  };
}
