import { cascade } from "@/lib/cascade";
import type { Photo } from "@/lib/types";
import { Reveal } from "./motion/Reveal";
import { PhotoFrame } from "./PhotoFrame";
import { TattooIcon } from "./ui/Icons";

type Props = {
  /** what a screen reader announces: what the photo shows, or what picking it does */
  aria: string;
  /** what the photo shows, when `aria` says what picking it does (see PhotoFrame) */
  alt?: string;
  /** the photo; without one the tile is a placeholder with `photoLabel` in it */
  photo?: Photo | null;
  /** caption inside the placeholder, already in display case */
  photoLabel?: string;
  /** left of the caption: the tattoo's style, or where a piercing sits */
  title: string;
  /** right of the caption: who did it, or the jewellery */
  note?: string;
  /** when set, the photo is a button that opens the piece's details */
  onOpen?: () => void;
  /** when set, the photo is a link (the home page's picks open the gallery) */
  href?: string;
  /** the placeholder's colouring; the piercing gallery uses "wine" */
  tone?: "dark" | "wine";
  /** where the tile stands in its grid, from 0: tiles of one row then arrive one after another */
  order?: number;
  /**
   * One of the first tiles of a gallery at the top of its page: it enters as
   * the page appears, without waiting for scripts (see Reveal's `atOnce`), and
   * the first of them is fetched ahead of the other photos. It must stay the
   * same for a tile while filters move it around, or the tile would be drawn
   * anew and enter again.
   */
  top?: boolean;
};

/**
 * One piece in a gallery: the photo with a two-part caption under it. Every
 * tile is 3:4, whatever the photo's own shape; a photo of another shape is
 * cropped to fit (the details window shows it whole). Under the mouse
 * the whole tile grows a touch, over 0.2s.
 *
 * A tile fades in and rises into place when it is scrolled to. That happens
 * on a wrapper around it, so it does not interfere with the growing.
 */
export function WorkTile({
  aria,
  alt,
  photo,
  photoLabel = "",
  title,
  note,
  onOpen,
  href,
  tone = "dark",
  order = 0,
  top = false,
}: Props) {
  return (
    <Reveal delay={cascade(order, 0.06)} atOnce={top}>
      <figure className="transition-transform duration-200 hover:scale-[1.03]">
        <PhotoFrame
          ratio="3 / 4"
          aria={aria}
          alt={alt}
          photo={photo}
          label={photoLabel}
          icon={<TattooIcon className={`h-10 w-10 ${tone === "wine" ? "text-[#d9a3be]" : "text-rose"}`} />}
          onClick={onOpen}
          href={href}
          tone={tone}
          eager={top && order === 0}
        />
        <figcaption className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5 px-1 pt-2.5">
          <span className="text-[15px] font-medium leading-5 text-cream">{title}</span>
          {note && <span className="text-[13px] leading-5 text-muted">{note}</span>}
        </figcaption>
      </figure>
    </Reveal>
  );
}
