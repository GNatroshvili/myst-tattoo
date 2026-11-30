/**
 * Makes the picture a shared link shows (public/images/og.jpg): `npm run og`.
 *
 * Messengers and social networks draw a card for a link to the site: this
 * picture with the page's title under it. It is the hero film's first frame
 * (public/videos/hero-desktop.jpg), cut to the card's 1200×630, darkened on
 * the left the way the hero darkens it, with the studio's mark and two lines
 * saying what and where the studio is. Run it again when the still or the logo
 * changes; the file it writes is committed. Look at it at the size a phone
 * shows such a card (about 300px wide): the two lines must still read there.
 *
 * The line is set in a font this machine has (see FONT), so the picture can
 * differ a little from one machine to the next; look at it after running.
 * `sharp` comes with Next.js, which uses it for its own image work.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STILL = path.join(root, "public/videos/hero-desktop.jpg");
const LOGO = path.join(root, "public/images/logo.png");
const OUT = path.join(root, "public/images/og.jpg");

const W = 1200;
const H = 630;
const CREAM = "#ebd5cd"; // --color-cream
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
/** two short lines, large enough to read on a card a phone shows about 300px wide */
const LINES = ["TATTOO & PIERCING", "STUDIO · TBILISI"];

/** the still's 1920×1200, cut to the card's shape: full width, the band that holds the machine */
const still = await sharp(STILL)
  .extract({ left: 0, top: 110, width: 1920, height: 1008 })
  .resize(W, H)
  .toBuffer();

/** dark towards the left, under the mark; a touch darker along the bottom, under the line */
const veil = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="left" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#090808" stop-opacity="0.94"/>
      <stop offset="0.34" stop-color="#090808" stop-opacity="0.8"/>
      <stop offset="0.56" stop-color="#090808" stop-opacity="0.38"/>
      <stop offset="0.8" stop-color="#090808" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="foot" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0.6" stop-color="#090808" stop-opacity="0"/>
      <stop offset="1" stop-color="#090808" stop-opacity="0.7"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#left)"/>
  <rect width="${W}" height="${H}" fill="url(#foot)"/>
</svg>`);

/** the mark without the empty space around it, 330px tall */
const mark = await sharp(LOGO).trim().resize({ height: 330 }).png().toBuffer();
const { width: markWidth } = await sharp(mark).metadata();
const left = 96;

const line = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect x="${left}" y="474" width="64" height="2" fill="#f7d54a"/>
  ${LINES.map(
    (text, i) =>
      `<text x="${left}" y="${528 + i * 46}" font-family="${FONT}" font-size="36" font-weight="400" letter-spacing="3" fill="${CREAM}">${text.replace(/&/g, "&amp;")}</text>`,
  ).join("")}
</svg>`);

await sharp(still)
  .composite([
    { input: veil },
    { input: mark, left, top: 112 },
    { input: line },
  ])
  .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: "4:4:4" })
  .toFile(OUT);

const { size } = await fs.stat(OUT);
console.log(`${path.relative(root, OUT)}  ${W}×${H}  mark ${markWidth}px wide  ${Math.round(size / 1024)} KB`);
