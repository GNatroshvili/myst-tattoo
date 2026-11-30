# Deploying to Vercel

The site runs on Vercel as **two projects from this one repository**: the
backend (`backend/`, an Express app that Vercel runs as a function) and the
site (`frontend/`, Next.js). Two things a server normally keeps on its own disk
live elsewhere, because a Vercel function has no lasting disk:

| What | Where |
| --- | --- |
| The database | MongoDB Atlas |
| Uploaded photos | Vercel Blob |

Nothing changes for local development: with no Blob store configured, photos
still go to `backend/uploads/` and the database is the local MongoDB.

## 1. Database: MongoDB Atlas

1. Create a cluster at <https://www.mongodb.com/atlas> (the free tier is enough),
   in a region close to your visitors (for Georgia, Frankfurt).
2. **Database Access**: add a user with a password.
3. **Network Access**: allow access from anywhere (`0.0.0.0/0`). Vercel's
   functions have no fixed address, so a narrower list would lock them out.
4. **Connect → Drivers**: copy the connection string and put the database name
   before the `?`:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/myst-tattoo?...`

## 2. Backend project

1. In Vercel: **Add New → Project**, import this repository, and set
   **Root Directory** to `backend`. Vercel detects Express; no other build
   settings are needed.
2. **Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `MONGODB_URI` | The Atlas connection string from step 1 |
   | `ADMIN_PASSWORD` | The password for `/admin`: long and hard to guess |
   | `SESSION_SECRET` | A long random string (see `backend/.env.example`) |
   | `CLIENT_ORIGIN` | The site's address, once you know it (step 4) |

   The sign-in cookie is signed with `ADMIN_PASSWORD` and `SESSION_SECRET`
   together. Changing either one later, and redeploying, signs every browser
   out of `/admin`. Signing out in the panel only removes the cookie from that
   browser, so this is also how to end a session on a device you no longer
   have.

3. **Storage → Create → Blob**: create a store with **public** access, in the
   same region as the database. Neither can be changed later. Then, on the
   store's **Projects** tab, **Connect to Project** and choose this project.
   Vercel adds the store's id (`BLOB_STORE_ID`) to the project, which is all
   the backend needs there. Also tick **Add a read-write token env var to this
   connection** if you plan to move existing photos from your machine (step 5):
   that script needs `BLOB_READ_WRITE_TOKEN`.
4. In **Settings → Functions**, set the region to the one nearest the
   database (Frankfurt is `fra1`).
5. Deploy, then open `https://<backend>.vercel.app/api/health`. It should say
   `"db":"connected"` and `"photos":"blob"`. If the database cannot be reached
   it says `"db":"unreachable"` with the reason in `dbProblem`: a wrong user
   name or password, an address that is not valid, or no answer (Network
   Access).

## 3. Site project

1. **Add New → Project** again, the same repository, **Root Directory**
   `frontend`.
2. **Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `API_URL` | The backend's production address, e.g. `https://<backend>.vercel.app` (no trailing slash) |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | The studio's WhatsApp number, digits only |
   | `SITE_URL` | The site's public address, exactly as visitors should see it: `https://` and the domain, e.g. `https://myststudio.net`. Every page tells search engines its own address with it (the canonical link, the other-language links, link previews, `/sitemap.xml`, `/robots.txt`). Without it Vercel's production domain for the project is used; set it as soon as the project has more than one domain (with and without `www`), so the one you want listed is the one named |
   | `GOOGLE_SITE_VERIFICATION` | Optional. The code Google Search Console gives under "HTML tag" (only the value of `content`), to prove the site is yours |
   | `BING_SITE_VERIFICATION` | Optional. The same for Bing Webmaster Tools (the `msvalidate.01` value) |
   | `GOOGLE_PLACES_API_KEY` | Optional. Google key for the Places API (New): the rating and reviews on the home page |
   | `GOOGLE_PLACE_ID` | Optional. The studio's place ID on Google Maps |
   | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional. Google key for the Maps JavaScript API: the map on the home page |
   | `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Optional. A map ID styled in Google Cloud; without it the map uses the site's built-in dark style |

3. In **Settings → Functions**, set the region to the backend's (step 2,
   item 4: `fra1`). Every page reads the backend while it is being sent, so the two
   should sit side by side: a site left in Vercel's default region (`iad1`,
   Washington) crosses the Atlantic for each of those reads.
4. Deploy. The admin panel is at `https://<site>/admin`.

The four Google settings are explained in `frontend/.env.example`. Without
them the home page has no "Reviews & Location" section. The two `NEXT_PUBLIC_`
ones are read when the site is built, so redeploy after changing them.

`API_URL` is read when the site is built, so redeploy the site after changing
it. Use the backend's production address: its preview deployments are behind
Vercel's sign-in and the site could not reach them.

## 4. Finish the backend

Set `CLIENT_ORIGIN` on the backend project to the site's address
(`https://<site>`, plus your own domain if you add one, comma-separated) and
redeploy it.

## 5. Data

Run these on your own machine, in `backend/`, with `MONGODB_URI` in `.env`
temporarily set to the Atlas connection string. Put the local value back
afterwards.

**Starting clean** (recommended while the content is still demo data):

```bash
npm run seed        # the five starting tattoo styles
```

Then add the real artists, tattoos and prices in the admin panel.

**Bringing the local data along:**

```bash
npm run db:copy          # copies the local database into the (empty) Atlas one
npm run photos:to-blob   # uploads backend/uploads/ to Blob and updates the records
```

**Photos added from your machine by mistake.** If records were created locally
while `.env` pointed at Atlas (for example with `npm run seed:demo`), their
photos are in `backend/uploads/` and the live site shows none of them. Send
them through the site itself, which stores them in Blob. It asks for the
site's admin password and needs no token:

```bash
npm run photos:to-site -- https://<site>
```

`photos:to-blob` also needs `BLOB_READ_WRITE_TOKEN` in `.env`. It exists only
if you ticked the read-write token option when connecting the store (step 2);
copy its value from the backend project's **Settings → Environment
Variables**. Both scripts are safe to run again, and neither deletes anything
locally.

## 6. Search engines

The pages describe themselves to search engines (titles, descriptions, the
address each is known by, the studio's address and hours); see "Search
engines" in `frontend/README.md`. Once the site is live at its own domain:

1. Set `SITE_URL` on the site project to that domain and redeploy. The build
   log says which address the pages name (`[config] search engines are told the
   site lives at …`); `https://<site>/sitemap.xml` should list only addresses
   that start with it.
2. In [Google Search Console](https://search.google.com/search-console) add the
   site (a "Domain" property through DNS, or a "URL prefix" property with the
   code in `GOOGLE_SITE_VERIFICATION`), then under **Sitemaps** submit
   `https://<site>/sitemap.xml`. Do the same in
   [Bing Webmaster Tools](https://www.bing.com/webmasters).
3. In the studio's Google Business Profile set the website to the same
   `https://` address. The name, address, phone and opening hours shown there
   are repeated on the site from `frontend/lib/site.ts`: when one changes,
   change the other, so a search for the studio and the site agree.
4. In Vercel's **Domains** settings make the other domains (the `www` twin,
   the `*.vercel.app` address) redirect to the main one.

## Good to know

- **Photo size.** Vercel refuses requests over 4.5 MB. The admin panel shrinks
  large photos in the browser before sending them, so this is not something to
  think about when uploading.
- **Plan.** Vercel's Hobby plan is for personal, non-commercial use; a
  studio's site needs Pro. Check the current terms and prices.
- **Sign-in attempts** are counted in the database, so the limit (eight wrong
  passwords, then a 15-minute wait) holds across the function's copies.
- **Cold starts.** After a quiet spell the first request takes a moment
  longer while the function starts and connects to the database.
- **Another host.** The backend still runs as an ordinary server
  (`npm start`) on any host with a disk; leave the Blob store out and photos
  stay in `uploads/`. Two things Vercel sees to are then yours:
  - **HTTPS.** Set `NODE_ENV=production` for the backend and serve the site
    over HTTPS: the sign-in cookie is then sent over HTTPS only. (Over plain
    HTTP a browser does not keep such a cookie, so signing in would not
    stick.)
  - **The visitor's address.** Sign-in attempts are counted per address, and
    the backend can learn that address only from the `X-Forwarded-For` header:
    the site passes `/api` requests on to it, adds no address of its own and
    hands the header on exactly as it arrived. So run the site and the backend
    on the same machine, put a reverse proxy (nginx, Caddy) in front of the
    site, and have it **overwrite** that header with the visitor's address
    (nginx: `proxy_set_header X-Forwarded-For $remote_addr;`). Keep the site's
    own port closed to the outside, or the proxy can be walked around. Without
    this every visitor counts as one address, so eight wrong passwords by
    anyone lock sign-in for everybody for 15 minutes, and a visitor who writes
    the header themselves gets a fresh count for every guess. (The backend
    believes the header only when the request comes from its own machine. If
    the site runs somewhere else, the backend sees the site's address for
    every visitor and counts them all together.)
