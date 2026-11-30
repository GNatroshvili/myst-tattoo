"use client";

import type { ComponentProps, MouseEvent } from "react";

type Props = Omit<ComponentProps<"a">, "href"> & {
  /** ends in "#" and the name of the part to jump to: "#signup", "/en#idea" */
  href: string;
};

/**
 * A link to a part of the page it stands on: "Book an Appointment" down to the
 * form, "See works" down to the gallery. It scrolls there itself, and leaves
 * the address and the browser's history alone.
 *
 * A plain link (or Next's own) is not enough for these. Once the address ends
 * in "#idea", pressing a link to "#idea" again does nothing, so "Book Now"
 * worked the first time only. And a jump the browser makes by itself leaves a
 * step in the history that the Back button then stops on without showing the
 * page that belongs to it.
 *
 * Without scripts it is an ordinary link and the browser jumps as it always has.
 */
export function JumpLink({ href, onClick, ...rest }: Props) {
  function jump(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    // a click meant for a new tab or window is the browser's to handle
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const at = href.indexOf("#");
    if (at === -1) return;
    const name = decodeURIComponent(href.slice(at + 1));

    // Next.js keeps the pages a visitor has left in the document, hidden, and
    // two pages can have a part of the same name (the form is on the home page
    // and on the booking page). The one wanted is in this link's own page: the
    // nearest one around the link.
    let target: HTMLElement | null = null;
    for (let around = event.currentTarget.parentElement; around && !target; around = around.parentElement) {
      target = around.querySelector<HTMLElement>(`[id="${CSS.escape(name)}"]`);
    }
    // not on this page: the link is followed like any other
    if (!target) return;

    event.preventDefault();
    target.scrollIntoView();
    // What the browser does for such a link: the keyboard goes on from the
    // part jumped to, not from the link. A part that cannot take the focus by
    // itself is allowed to, without the ring a focused control is drawn with.
    if (!target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
      target.style.outline = "none";
    }
    target.focus({ preventScroll: true });
  }

  return <a href={href} onClick={jump} {...rest} />;
}
