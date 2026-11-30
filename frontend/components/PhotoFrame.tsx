import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Photo } from "@/lib/types";

type Props = {
  /** width / height, as CSS `aspect-ratio` */
  ratio: string;
  /**
   * What a screen reader announces: what the photo shows, or what picking it
   * does, or (with no photo) that one is missing.
   */
  aria: string;
  /**
   * What the photo shows, as the image's own description: what an image search
   * reads. Needed when `aria` says what picking the tile does ("Open tattoo
   * details: …"); a tile that is not picked is described by `aria` already.
   */
  alt?: string;
  /** the photo is the first thing on the page: fetched at once, ahead of the rest */
  eager?: boolean;
  /** The photo. Without one the frame shows `icon` and `label` in its place. */
  photo?: Photo | null;
  /**
   * Which of the photo's two files to load: the small copy unless the frame
   * is large. "auto" leaves it to the browser, for a frame in between: the
   * small copy on an ordinary screen and the photo itself on a sharp one,
   * where the small copy would look soft.
   */
  size?: "thumb" | "full" | "auto";
  /** small caption under the icon, already in display case */
  label: string;
  icon: ReactNode;
  className?: string;
  /** makes the tile a link (an artist's photo opens their profile) */
  href?: string;
  /** makes the tile a button (a tattoo's photo opens its details) */
  onClick?: () => void;
  /** colouring while empty: near-black, or the lighter burgundy of the piercing gallery */
  tone?: keyof typeof tones;
};

const tones = {
  dark: {
    ground: "bg-[linear-gradient(160deg,#1b1116_0%,#120e10_55%,#0e0b0c_100%)]",
    label: "text-muted",
  },
  wine: {
    ground: "bg-[linear-gradient(160deg,#3a1a2a_0%,#2a1420_55%,#1e1017_100%)]",
    label: "text-[#d9c6c9]",
  },
};

const frame =
  "relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-[14px] border border-cream/16";
const pickable = "transition-colors hover:border-cream/45";

/**
 * A framed photo. Until the real photo exists it is a dark tile with an icon
 * and a caption holding its place.
 */
export function PhotoFrame({
  ratio,
  aria,
  alt,
  eager = false,
  photo,
  size = "thumb",
  label,
  icon,
  className = "w-full",
  href,
  onClick,
  tone = "dark",
}: Props) {
  const style = { aspectRatio: ratio };
  const look = `${frame} ${tones[tone].ground}`;
  // A screen reader hears the frame's `aria` and nothing twice: a link's or a
  // button's name replaces what is inside it.
  const described = alt ?? (href || onClick ? "" : aria);
  const content = !photo ? (
    <>
      {icon}
      <span className={`caps text-[10px] leading-[14px] tracking-[3.2px] ${tones[tone].label}`}>
        {label}
      </span>
    </>
  ) : size === "auto" ? (
    // Two files and the browser picks by the screen's sharpness. That takes a
    // plain image: next/image offers one file when it is told not to resize.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.thumb}
      srcSet={`${photo.thumb} 1x, ${photo.full} 2x`}
      alt={described}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="absolute inset-0 h-full w-full object-cover"
    />
  ) : (
    // Uploaded photos are already sized and compressed by the backend, so they
    // are shown as they are.
    <Image
      src={photo[size]}
      alt={described}
      fill
      unoptimized
      {...(eager && { loading: "eager" as const, fetchPriority: "high" as const })}
      className="object-cover"
      draggable={false}
    />
  );

  if (href) {
    return (
      <Link href={href} aria-label={aria} style={style} className={`${look} ${pickable} ${className}`}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        aria-label={aria}
        onClick={onClick}
        style={style}
        className={`${look} ${pickable} p-0 ${className}`}
      >
        {content}
      </button>
    );
  }
  // with a photo the image describes itself; the empty frame needs the words
  return (
    <div {...(!photo && { role: "img", "aria-label": aria })} style={style} className={`${look} ${className}`}>
      {content}
    </div>
  );
}
