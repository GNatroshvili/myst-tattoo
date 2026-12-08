"use client";

import dynamic from "next/dynamic";
import type { TryOnProps } from "./TryOn";

/**
 * The try-on, fetched and drawn in the browser, after the page: it draws its
 * designs on canvases and shows a 3D figure, neither of which the server can
 * do. Until it arrives the page shows its outline.
 */
const TryOn = dynamic(() => import("./TryOn"), {
  ssr: false,
  loading: () => (
    <div aria-hidden className="grid animate-pulse gap-x-12 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:pl-5 lg:pt-14">
      <div className="h-[520px] rounded-[18px] border border-cream/10 bg-surface sm:h-[640px]" />
      <div className="h-[360px] rounded-[18px] border border-cream/10 bg-surface" />
    </div>
  ),
});

export function TryOnLoader(props: TryOnProps) {
  return <TryOn {...props} />;
}
