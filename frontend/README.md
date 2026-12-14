# Myst Tattoo - Frontend

Next.js (App Router, TypeScript, Tailwind CSS v4) website of Myst Tattoo Studio, in English (`/en`) and
Georgian (`/ka`), with the admin panel at `/admin`. The pages read their content (artists, tattoos,
piercings, blog, course, FAQ…) from the backend in `../backend`.

## Setup

```bash
cp .env.example .env.local   # set NEXT_PUBLIC_WHATSAPP_NUMBER and API_URL
npm install
npm run dev                  # http://localhost:3000
```

## Structure

```
proxy.ts              # an address without a language (/, /artists) goes to its /en one, for good (308)
app/
  fonts.ts            # the typefaces: Outfit + Italiana, and the Noto Georgian pair for /ka
  globals.css         # design tokens (@theme) + component classes
  sitemap.ts          # /sitemap.xml: every public page in both languages, with its photos
  robots.ts           # /robots.txt: what crawlers may open, and where the sitemap is
  [lang]/
    layout.tsx        # <html lang>, fonts, what every page's <head> starts from, the studio described to search engines
    page.tsx          # home page composition
    not-found.tsx     # styled 404, in the page's language
    [...rest]/        # any other address under /en or /ka: answers "not found"
    about/            # "About us": sections (photo, optional title, text) from the admin panel
    artists/          # the artists; artists/[id] is one artist's profile with their work
    tattoos/          # the portfolio, filtered by artist and style
    piercing/         # zones and prices, and the piercing gallery
    blog/             # the articles; blog/[id] is one article
    course/           # the tattoo course: title, date, photos and text from the admin panel
    book/             # the booking form on a page of its own: where "Book" leads from every page but home (not in the menu, sitemap or search)
    privacy/          # the privacy policy: the admin panel's text, or the standard one in lib/privacy.ts
  admin/              # the admin panel (Georgian only, kept out of search engines)
    status/           # what this deployment is and whether it reaches its backend
    refresh/          # called by the panel after the studio's number is saved: the pages read the new one
components/
  Header.tsx          # nav + mobile menu (client)
  Hero.tsx            # headline + CTA over the studio film, which fills the section
  HeroVideo.tsx       # the film itself (public/videos): a still at first, the film once the page is up (client)
  QuickLinks.tsx      # Tattoos / Piercing / Our Artists / Info & Care (the blog)
  StudioStats.tsx     # the row of figures ("700+ reviews on Google") from the admin panel; left out while there are none (server)
  StatNumber.tsx      # one figure, counting up when scrolled to (client)
  useCountUp.ts       # the counting itself, shared with the review count
  StudioServices.tsx  # what the studio does, in words: tattoos, piercing, consultation, artists, each linking to its page
  FeaturedWorks.tsx   # the tattoos picked for the home page in the admin panel
  GiftVouchers.tsx    # voucher banner
  StudioReviews.tsx   # Google rating, reviews and the map's frame (server)
  StudioMap.tsx       # the Google map itself, loaded when scrolled to (client)
  Faq.tsx             # frequently asked questions from the admin panel; left out while there are none (server)
  FaqList.tsx         # the questions, each opening its answer (client)
  IdeaSection.tsx     # "Tell us your idea" layout (server)
  IdeaForm.tsx        # booking form -> WhatsApp deep link (client): to the artist's own number when the admin panel gives them one, else the studio's
  CourseSignup.tsx    # the /course page's sign-up card -> WhatsApp deep link (client)
  WhatsAppLink.tsx    # a link that opens a WhatsApp chat with the studio, on its number of the moment (server)
  PageIntro.tsx       # the opening of an inner page: eyebrow, title and subtitle (one h1), lead
  PhotoFrame.tsx      # a framed photo, or the placeholder that holds its place
  WorkTile.tsx        # one piece in a gallery; WorkModal.tsx is the window it opens
  JsonLd.tsx          # puts schema.org data (lib/seo.ts) on a page
  Footer.tsx          # the studio's address, Instagram, contact, privacy link
  motion/MotionProvider.tsx  # around every public page: loads the animation code after the page is up (client)
  motion/Reveal.tsx   # a part that fades in and rises the first time it is scrolled to (client)
  motion/features.ts  # what the motion library needs, kept in a file of its own so it loads late
  admin/              # the admin panel's panels and its API client
  ui/Icons.tsx
lib/
  site.ts             # studio details: name, address, hours, phone, Instagram, navigation
  studio.ts           # the studio's phone number: the one saved in the admin panel ("Contact"), or site.ts's while none is (server only)
  site-url.ts         # the site's public address (SITE_URL), for canonical addresses, the sitemap and robots.txt
  seo.ts              # a page's <head> (title, description, canonical, hreflang, link preview) and its schema.org data
  i18n/               # the two languages: config.ts (paths, labels) and dictionaries/en.ts, ka.ts (every word a visitor reads)
  api.ts              # reads from the backend (server only)
  google-place.ts     # the studio on Google Maps: rating, reviews, coordinates (Places API)
  privacy.ts          # the privacy policy's standard text, and how its text becomes headings and paragraphs
  dates.ts            # upcoming days in the studio's time zone
  cascade.ts          # the wait that makes a row of revealing parts arrive one after another
  whatsapp.ts         # message + wa.me URL builders
scripts/
  make-icons.mjs      # `npm run icons`: the site's icons from the logo
  make-og.mjs         # `npm run og`: the picture a shared link shows (public/images/og.jpg)
```

## Search engines

What a search engine or a link preview is told about a page is written in one place, `lib/seo.ts`:

- **`<head>`**: each page's `generateMetadata` calls `pageMetadata` with its path, title and description
  (from the dictionaries, or from the artist / article it shows). That gives the page its canonical address,
  its `hreflang` pair (`en`, `ka`, and `x-default` = English) and its Open Graph / Twitter card.
- **schema.org data** (`JsonLd`): the studio (`TattooParlor`: address, hours, phone, map, Instagram) and the
  website on every page, the path to the page (`BreadcrumbList`) on inner pages, the home page's questions
  (`FAQPage`), an artist (`Person`) and an article (`BlogPosting`) on their own pages.
- The studio's address, hours and phone are in `lib/site.ts` and must match its Google Business Profile.
  The phone number can also be set in the admin panel ("Contact"); a number saved there replaces
  `lib/site.ts`'s on every page (`lib/studio.ts`), so keep the profile in step with it.
- All addresses start with `SITE_URL` (see `.env.example`). Every page carries the studio's Google Search
  Console code (`app/[lang]/layout.tsx`), which proves ownership there; `GOOGLE_SITE_VERIFICATION` names
  another one, and `BING_SITE_VERIFICATION` does the same for Bing Webmaster Tools.
- For crawlers the answer waits until the page's `<head>` is complete and carries the page's true status
  (`htmlLimitedBots` in `next.config.ts`): a real 404 for an address with nothing behind it, 308 for an old
  one. Visitors get the instant shell first, which always starts as 200.
- The footer shows the address, the opening hours and the phone number on every page, so what the
  schema.org data says about the studio is also on the page.

## The hero film

`public/videos` holds the cuts of one 4K recording that `HeroVideo.tsx` plays. The wide cut is the
recording's picture without its black left band (`crop=2764:1728:1076:216`), in three files:

| File | Picture | Codec | Size | For |
| --- | --- | --- | --- | --- |
| `hero-desktop.mp4` | 1920×1200 | H.264 | 15 MB | every browser |
| `hero-desktop-av1.mp4` | 1920×1200 | AV1, 10-bit | 11 MB | browsers that play AV1 well |
| `hero-desktop-hd-av1.mp4` | 2764×1728 | AV1, 10-bit | 19 MB | the same, on screens wider than 1920 device pixels |

To cut them again from the recording (`-an` drops the sound; add `scale=1920:1200:flags=lanczos`
after the crop for the two smaller files):

```bash
ffmpeg -i recording.mp4 -an -vf "crop=2764:1728:1076:216,scale=1920:1200:flags=lanczos" \
  -c:v libx264 -preset veryslow -refs 5 -level 5.0 -crf 21 -pix_fmt yuv420p -x264-params aq-mode=3 \
  -movflags +faststart hero-desktop.mp4
ffmpeg -i recording.mp4 -an -vf "crop=2764:1728:1076:216,scale=1920:1200:flags=lanczos" \
  -c:v libsvtav1 -preset 3 -crf 30 -g 240 -pix_fmt yuv420p10le \
  -svtav1-params tune=0:enable-variance-boost=1 -movflags +faststart hero-desktop-av1.mp4
ffmpeg -i recording.mp4 -an -vf "crop=2764:1728:1076:216" \
  -c:v libsvtav1 -preset 3 -crf 33 -g 240 -pix_fmt yuv420p10le \
  -svtav1-params tune=0:enable-variance-boost=1 -movflags +faststart hero-desktop-hd-av1.mp4
```

`hero-desktop.jpg` is the first frame of the same crop at 1920×1200, shown until the film starts.
