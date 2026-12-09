# Myst Tattoo - Backend

Express + MongoDB (Mongoose) API. It keeps the studio's artists, tattoos,
tattoo styles, the piercing price list and piercing photos, the blog, the
course, the sections of the "About us" page, the home page's frequently asked questions and the
privacy policy's text, stores the
uploaded photos, and guards changes behind the admin sign-in. The site (`../frontend`) reads from it and hosts the admin panel at
`/admin`.

## Setup

```bash
cp .env.example .env   # then fill in ADMIN_PASSWORD and SESSION_SECRET
npm install
npm run seed           # optional, once: adds five starting tattoo styles
npm run seed:demo      # optional: demo artists, tattoos, piercings, blog articles, a course and the about page
npm run seed:piercing-map  # optional: puts the price list's places on the 3D piercing map (says what it would do; `-- --apply` writes)
npm run dev            # http://localhost:5000
```

MongoDB must be running (`MONGODB_URI`, local by default).

`npm run seed:demo` fills an empty site for trying things out: three tattoo
artists with five tattoos each, one piercer with five piercings, and a
piercing price list, and then six blog articles under four topics
(`npm run seed:demo:blog` adds only those), then a tattoo course with four photos
(`npm run seed:demo:course` adds only that), and last three sections of the "About us" page
(`npm run seed:demo:about` adds only those), all with their texts in both languages. The pictures are drawn by the script and
marked "DEMO". The records are ordinary ones, so they are edited and deleted in
the admin panel like any others; running the script again adds nothing twice.

### Environment

| Variable | What it is |
| --- | --- |
| `PORT` | Port to listen on (5000) |
| `NODE_ENV` | `development` on your own machine, `production` on a real server: the sign-in cookie is then sent over HTTPS only |
| `MONGODB_URI` | MongoDB connection string |
| `CLIENT_ORIGIN` | Site origin(s) allowed by CORS, comma-separated |
| `ADMIN_PASSWORD` | The password that opens `/admin` until one is set in the admin panel (its Password tab), and again after `npm run password:reset`. Sign-in is off while it is empty and none is set. Changing it signs every browser out |
| `SESSION_SECRET` | Long random string that signs the admin session cookie, together with the password. Changing it signs every browser out |
| `UPLOAD_DIR` | Folder for uploaded photos (`uploads`) |
| `BLOB_READ_WRITE_TOKEN` | A Vercel Blob store's token. When set, photos go to Blob instead of the folder |

## How it fits together

- The browser never calls this server directly: the site forwards `/api/*` and
  `/uploads/*` to it, so the admin cookie belongs to the site's own address.
- Signing in (`POST /api/auth/login`) sets an http-only cookie that lasts a
  week. Eight wrong passwords from one address lock sign-in for 15 minutes.
- The admin can change the password in the admin panel (Password tab,
  `POST /api/auth/password`): 8 characters or more, with a capital letter, a
  small letter and a symbol. It is kept in the database as a scrypt hash
  (`AdminPassword`, `src/utils/password.js`) and replaces `ADMIN_PASSWORD`
  from then on; that browser stays signed in, every other one is signed out.
  Forgotten? On the server, `npm run password:reset` removes it, and
  `ADMIN_PASSWORD` opens `/admin` again.
- Signing out removes the cookie from that browser only: nothing about a
  session is kept on the server. The cookie is signed with `SESSION_SECRET`
  and the password (the one set in the panel, else `ADMIN_PASSWORD`)
  together, so changing either one (and restarting the server, for the
  environment ones) signs every browser out at once. That is how to end a session on a
  device you no longer have. Change `SESSION_SECRET` for that if the password
  might ever be set back: an old password brings its unexpired cookies back
  with it.
- Reading is public. Every route that changes data needs the admin cookie.
- A photo is stored as two WebP files: the photo (at most 1600px) and a small
  copy for galleries (at most 640px). They go to `UPLOAD_DIR` and are served
  under `/uploads`; back this folder up together with the database. With a
  Vercel Blob store configured they go there instead (`src/utils/storage.js`).
- The database is connected on the first request and shared after that, so
  the app also runs as a function with no start-up of its own.

## Deploying

The backend runs on Vercel as a function, with MongoDB Atlas and Vercel Blob in
place of the local database and the uploads folder. See
[../DEPLOY.md](../DEPLOY.md) for the steps, and for `npm run db:copy` and
`npm run photos:to-blob`, which move existing data there.

## Languages

The site has two languages, `ka` and `en`, and every record serves both: an
artist, a tattoo, a piercing zone or a piercing photo is added once.

- What a visitor reads is kept in both languages as `{ en, ka }`: an artist's
  `nickname` and `bio`, a style's `name`, and the `name` and `note` of piercing
  zones and places. The site shows the page's language, and the other one
  where a text was left empty.
- Nicknames and names are needed in both languages; bios and notes are optional.
- Everything else is shared: photos, styles, prices, who did what, and an
  artist's `slug`, so a profile has the same address on both sites
  (`/ka/artists/nika`, `/en/artists/nika`).

Records saved by earlier versions are brought up to date when the server
starts (`src/utils/upgrade.js`). One of those versions kept a separate record
per language; such records lose their language, and two artists that shared a
profile address are joined into one. The work is done once per version of the
data: the server notes the version in the database (the `schema` document of
the `meta` collection) and later starts only read that note. After restoring a
backup into the database by hand, delete that document so the next start
checks the restored records (`npm run db:copy` does that itself).

## Piercing

The piercing page has a price list and a gallery:

- A **zone** is a part of the body ("Ear", "Face"). Inside it are **places**
  ("Eyebrow", "Nose", "Lip"), each with a price and an optional note.
- A **piercing** is a photo of work done at the studio. It sits in one place
  or more (each gives its zone) and can be attached to an artist.
- There is no separate kind of artist for piercing: a piercer is an artist
  with piercings attached, listed with everyone else. An artist's record
  carries `piercingCount`, and their profile their `piercings`.
- Deleting a place takes it off the photos that also sit somewhere else; it
  is refused (409 `place_in_use`) while it is a photo's only place. A zone is
  deleted together with its places, on the same terms (409 `zone_in_use`).

## Endpoints

| Method | Path | Admin | What it does |
| --- | --- | --- | --- |
| GET | `/api/health` | | Service and database status |
| POST | `/api/auth/login` | | `{ password }` → starts the admin session |
| POST | `/api/auth/logout` | | Ends it |
| GET | `/api/auth/me` | | `{ admin: true \| false }` |
| POST | `/api/auth/password` | yes | `{ current, password }` → changes the admin password; counted like sign-in tries |
| GET | `/api/styles` | | All styles |
| POST | `/api/styles` | yes | `{ name: { en, ka } }` |
| PATCH | `/api/styles/:id` | yes | Rename |
| DELETE | `/api/styles/:id` | yes | Takes the style off the tattoos and artists that have it; refused (409) while it is some tattoo's only style |
| GET | `/api/artists` | | All artists in the admin panel's order, each with `tattooCount` and `piercingCount` |
| PUT | `/api/artists/order` | yes | `{ ids }`: every artist's id once, first to last → the list in that order |
| GET | `/api/artists/:key` | | One artist by id or slug, with their `tattoos` and `piercings`, `tattooCount`, `piercingCount`, and what their profile's filters offer: `tattooStyles` and `piercingZones`. `?style=` keeps only their tattoos in that style, `?zone=` only their piercings in that zone (one they have none in filters nothing). A slug the artist had before a rename still finds them; `slug` in the answer is the current one |
| POST | `/api/artists` | yes | Form: `nicknameKa`, `nicknameEn`, `bioKa`, `bioEn`, `styles`, `instagramUrl`, `phone`, `photo`, `tattoos`, `piercings`. `phone` is the artist's own WhatsApp number (kept as digits with the country code; a local Georgian mobile number gets 995): bookings made from their card or profile go to it, and with none they go to the studio's |
| PATCH | `/api/artists/:key` | yes | Same fields, only those sent change; `removePhoto=true` drops the photo. A new `nicknameEn` gives the profile a new slug, and the old one keeps leading to it |
| DELETE | `/api/artists/:key` | yes | Their tattoos and piercings stay, attached to nobody |
| GET | `/api/tattoos` | | All tattoos in the admin panel's order; `?artist=` (an id or slug) and `?style=` (an id) keep only theirs (an unknown one: none); `?featured=1` only those picked for the home page; `?limit=4` |
| GET | `/api/tattoos/filters` | | What the tattoo gallery's filters offer: `{ artists, styles }`, the artists with tattoos and the styles tattooed (`?artist=` narrows the styles to theirs) |
| PUT | `/api/tattoos/order` | yes | `{ ids }`: every tattoo's id once, first to last → the list in that order |
| POST | `/api/tattoos` | yes | Form: `photo`, `styles` (one or more), `artist` (optional), `featured` (optional, `true`/`false`) |
| PATCH | `/api/tattoos/:id` | yes | `styles` (one or more), `artist` ("" detaches), `featured`, `photo` |
| DELETE | `/api/tattoos/:id` | yes | Also deletes the photo files |
| GET | `/api/piercing/zones` | | All zones, each with its `places` (name, note, price, and `map`: its part on the site's 3D piercing map) |
| POST | `/api/piercing/zones` | yes | `{ name: { en, ka } }` |
| PATCH | `/api/piercing/zones/:id` | yes | `{ name: { en, ka } }` |
| DELETE | `/api/piercing/zones/:id` | yes | With its places; refused (409) while a photo sits only in them |
| POST | `/api/piercing/zones/:id/places` | yes | `{ name: { en, ka }, note: { en, ka }, price }` → the zone with its places |
| PATCH | `/api/piercing/places/:id` | yes | Any of `name`, `note`, `price`, `map` (`{ healing: { en, ka }, text: { en, ka }, level: 1–5, marks: { male: [{ x, y, z, nx, ny, nz }] (0–2), female: […] (0–2) }, bar }`: the place's marks on each of the site's two 3D figures; a place with no marks on either is not on the map) |
| DELETE | `/api/piercing/places/:id` | yes | Refused (409) while it is a photo's only place |
| GET | `/api/pain-zones` | | The tattoo pain map's zones the admin panel changed (`key`, `level`, `name`, `text`); the site shows the rest as it carries them |
| PUT | `/api/pain-zones/:key` | yes | `{ level: 1–5, name: { en, ka }, text: { en, ka } }`; `:key` is a zone's id on the figure (`head`, `ribs`, …) |
| DELETE | `/api/pain-zones/:key` | yes | Forgets what was saved: the zone is shown as the site carries it again |
| GET | `/api/blog/topics` | | Blog topics in the order they were added, each with `postCount` |
| POST | `/api/blog/topics` | yes | JSON: `name: { ka, en }` |
| PATCH | `/api/blog/topics/:id` | yes | JSON: `name: { ka, en }` |
| DELETE | `/api/blog/topics/:id` | yes | Refused (409) while articles use the topic |
| GET | `/api/blog/posts` | | All articles, newest first |
| GET | `/api/blog/posts/:key` | | One article by id or slug |
| POST | `/api/blog/posts` | yes | Form: `titleKa`, `titleEn`, `bodyKa`, `bodyEn` (at least one), `topic`, `photo`. `createdAt` is the date the site shows |
| PATCH | `/api/blog/posts/:key` | yes | Any of the same fields; the address and the date stay as they are |
| DELETE | `/api/blog/posts/:key` | yes | Also deletes the image files |
| GET | `/api/course` | | The tattoo course (title, text, photos, `createdAt`); 404 while none is posted |
| PUT | `/api/course` | yes | JSON: `title: { ka, en }`, `body: { ka, en }` (at least one), optional `photos`: ids of the photos to keep, in order. Posts the course or changes it; the date stays |
| POST | `/api/course/photos` | yes | Form: `photo`. Adds one photo (four at most) to the end |
| DELETE | `/api/course` | yes | Takes the course off the site and deletes its photo files |
| GET | `/api/stats` | | The figures the home page shows about the studio, in the order the site shows them |
| POST | `/api/stats` | yes | JSON: `value` (the figure as the site shows it: "700+"), `label: { ka, en }`. Goes to the end of the row; refused (409) once there are four |
| PATCH | `/api/stats/:id` | yes | The same fields |
| PUT | `/api/stats/order` | yes | JSON: `ids`: every figure's id once, first to last. Refused (400) if one is missing |
| DELETE | `/api/stats/:id` | yes | |
| GET | `/api/faqs` | | The home page's frequently asked questions, in the order the site shows them |
| POST | `/api/faqs` | yes | JSON: `question: { ka, en }`, `answer: { ka, en }` (at least one). Goes to the end of the list |
| PATCH | `/api/faqs/:id` | yes | The same fields |
| PUT | `/api/faqs/order` | yes | JSON: `ids`: every question's id once, first to last. Refused (400) if one is missing |
| DELETE | `/api/faqs/:id` | yes | |
| GET | `/api/about/sections` | | The /about page's sections (photo, title, text), in the order the page shows them |
| POST | `/api/about/sections` | yes | Form: `photo`, `titleKa`, `titleEn` (both optional), `bodyKa`, `bodyEn` (at least one). Goes to the end of the page |
| PATCH | `/api/about/sections/:id` | yes | Any of the same fields; a new `photo` replaces the old one |
| PUT | `/api/about/sections/order` | yes | JSON: `ids`: every section's id once, first to last. Refused (400) if one is missing |
| DELETE | `/api/about/sections/:id` | yes | Also deletes the photo files |
| GET | `/api/privacy` | | The privacy policy's text as saved in the admin panel (`body`, `updatedAt`); 404 while none is saved, and the site then shows its standard text |
| PUT | `/api/privacy` | yes | JSON: `body: { ka, en }` (at least one). An empty line separates paragraphs; a line that begins with `#` is a heading |
| DELETE | `/api/privacy` | yes | Drops the saved text: the page goes back to the standard one |
| GET | `/api/studio` | | The studio's phone number as set in the admin panel: `phone` (digits with the country code; `""` while none is saved, and the site then uses the number it carries) and `updatedAt` |
| PUT | `/api/studio` | yes | JSON: `phone`. Typed as people write numbers; kept as digits with the country code (a local Georgian mobile number gets 995). `""` drops the saved number |
| GET | `/api/piercings` | | All piercing photos in the admin panel's order; `?zone=` (an id) keeps those in one of its places, `?artist=` an artist's (an unknown one: none); `?limit=4` |
| GET | `/api/piercings/filters` | | What the piercing gallery's filter offers: `{ zones }`, the zones that have photos, in the price list's order |
| PUT | `/api/piercings/order` | yes | `{ ids }`: every piercing's id once, first to last → the list in that order |
| POST | `/api/piercings` | yes | Form: `photo`, `places`, `artist` (optional) |
| PATCH | `/api/piercings/:id` | yes | `places`, `artist` ("" detaches), `photo` |
| DELETE | `/api/piercings/:id` | yes | Also deletes the photo files |

`styles`, `places`, `tattoos` and `piercings` are lists of ids, sent as a JSON array in one
form field. `tattoos` and `piercings` set exactly which works belong to the artist. A
tattoo can have several styles: the API sends them as `styles`. Each tattoo
also keeps `style`, the first of them, which is all that tattoos saved before
this change have (they count as having that one style); a single `style` is
still accepted in place of `styles`. A piercing's places work the same way:
`places`, with `place` the first of them (and all that older piercings have),
and a single `place` accepted in place of `places`. The admin panel sets the order of artists, tattoos and piercings (each
record's `position`, `src/utils/order.js`); an order list that leaves one out
or names one twice is refused with `artists_bad_order`, `tattoos_bad_order` or
`piercings_bad_order`. Until an order is set, tattoos and piercings come
newest first and artists oldest first. A new tattoo or piercing has no
position and comes first; a new artist goes to the end. Errors come back as
`{ message, code }`. A save that meets another save of the same thing at the same
moment is answered 409 with the code `conflict`; it goes through when made again.

## Structure

```
src/
  server.js          # entry: starts HTTP server, connects to MongoDB
  app.js             # express app, middleware, route mounting
  config/            # environment values, mongoose connection
  routes/index.js    # every route and who may call it
  controllers/       # request handlers: auth, styles, artists, tattoos, piercing zones, piercings, blog topics, blog posts, the course, the about page's sections, the home page's figures, the FAQ, the privacy policy, the studio's phone number
  models/            # mongoose schemas: Style, Artist, Tattoo, PiercingZone, PiercingPlace, Piercing, BlogTopic, BlogPost, Course, AboutSection, Stat, Faq, Privacy, Studio
  middleware/        # admin session (auth.js), photo upload (upload.js)
  utils/             # photo storage, slugs, input checks, API output, upgrading older records
  scripts/           # starting styles, demo data, moving data to Atlas and Blob
uploads/             # uploaded photos (not in git)
```
