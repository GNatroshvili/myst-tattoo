"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Artist, ArtistBrief, Photo } from "@/lib/types";
import { PersonIcon } from "../ui/Icons";
import type { PanelProps } from "./AdminApp";
import { ApiError, api, form } from "./api";
import { Arranger } from "./Arranger";
import { shrinkPhoto } from "./shrink";
import { Card, CardTitle, ConfirmDelete, Hint, Notice, PHOTO_TYPES, Thumb, usePreview } from "./ui";

const chip = (on: boolean) =>
  `h-11 rounded-full border px-5 text-[15px] transition-colors ${
    on ? "border-gold bg-raised text-gold" : "border-cream/28 text-cream hover:border-cream/60"
  }`;

/** One tattoo or piercing as the picker shows it. */
type Work = { id: string; image: Photo; caption: string; artist: ArtistBrief | null };

/**
 * What the person changed in a picker: the works they ticked and the ones
 * they unticked. Only the changes are kept, not the whole set of ticks, so
 * the picker can follow the list as it is now (see `ticksIn`).
 */
type Picks = { ticked: ReadonlySet<string>; unticked: ReadonlySet<string> };

const noPicks: Picks = { ticked: new Set(), unticked: new Set() };

/** Flips one work: unticks it if it is `on` now, ticks it if it is not. */
function flip(picks: Picks, id: string, on: boolean): Picks {
  const ticked = new Set(picks.ticked);
  const unticked = new Set(picks.unticked);
  (on ? ticked : unticked).delete(id);
  (on ? unticked : ticked).add(id);
  return { ticked, unticked };
}

/**
 * The works ticked in a picker: the ones the list attaches to the artist
 * now, with the person's own changes on top. Following the list matters,
 * because the form stays open while other sections are used: a photo
 * uploaded for this artist meanwhile is ticked here too, and a deleted one
 * is simply gone.
 *
 * `changed` says whether the ticks differ from what the list has. The backend
 * makes a list it is sent the artist's exact set, so the list is sent only
 * then: left out, the artist's works stay as they are, including any that
 * were attached somewhere this panel has not read yet.
 */
function ticksIn(works: Work[], artistId: string | undefined, picks: Picks) {
  const attached = (work: Work) => artistId !== undefined && work.artist?.id === artistId;
  const picked = new Set(
    works
      .filter((work) => (attached(work) || picks.ticked.has(work.id)) && !picks.unticked.has(work.id))
      .map((work) => work.id)
  );
  return { picked, changed: works.some((work) => attached(work) !== picked.has(work.id)) };
}

/**
 * A grid of photos to tick: the works that belong to the artist being edited.
 * A work already attached to someone else says so, and ticking it moves it.
 */
function WorkPicker({
  labelledBy,
  works,
  picked,
  onToggle,
  artistId,
}: {
  /** id of the label above the grid */
  labelledBy: string;
  works: Work[];
  picked: Set<string>;
  onToggle: (id: string) => void;
  /** the artist being edited; undefined for a new one */
  artistId?: string;
}) {
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3"
    >
      {works.map((work) => {
        const on = picked.has(work.id);
        const other = work.artist && work.artist.id !== artistId ? work.artist : null;
        return (
          <button
            key={work.id}
            type="button"
            aria-pressed={on}
            aria-label={`${work.caption}${other ? `, ახლა: ${other.nickname.ka}` : ""}`}
            onClick={() => onToggle(work.id)}
            className={`relative block overflow-hidden rounded-[12px] border-2 p-0 text-left transition-colors ${
              on ? "border-gold" : "border-cream/14 hover:border-cream/45"
            }`}
          >
            <span className="relative block aspect-[3/4] bg-ink">
              <Thumb photo={work.image} />
            </span>
            <span
              aria-hidden
              className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border text-[14px] font-semibold leading-none ${
                on ? "border-gold bg-gold text-on-gold" : "border-cream/60 bg-ink/70 text-transparent"
              }`}
            >
              ✓
            </span>
            <span className="block truncate px-2 py-1.5 text-[12.5px] leading-4 text-body">
              {work.caption}
              {other && <span className="block truncate text-muted">ახლა: {other.nickname.ka}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type FormProps = Pick<PanelProps, "styles" | "tattoos" | "piercings" | "reload" | "explain"> & {
  /** the artist being edited, or null for a new one */
  artist: Artist | null;
  onDone: (message: string) => void;
  onCancel: () => void;
};

/**
 * Add or edit an artist. There is one artist for both sites: the nickname and
 * the bio are filled in in Georgian and in English, and everything else
 * (styles, Instagram, photo, tattoos, piercings) is shared. A tattoo artist
 * gets tattoos, a piercer gets piercings; both are the same kind of artist.
 */
function ArtistForm({ artist: opened, styles, tattoos, piercings, reload, explain, onDone, onCancel }: FormProps) {
  // The record the form was opened for, kept for as long as the form lives.
  // If the artist is deleted elsewhere and the list is re-read under the open
  // form, the form must not turn into "new artist" and add the record again:
  // it still saves to the same artist, and is told that the artist is gone.
  const [artist] = useState(opened);
  const [nicknameKa, setNicknameKa] = useState(artist?.nickname.ka ?? "");
  const [nicknameEn, setNicknameEn] = useState(artist?.nickname.en ?? "");
  const [picked, setPicked] = useState(() => new Set(artist?.styles.map((style) => style.id)));
  const [bioKa, setBioKa] = useState(artist?.bio.ka ?? "");
  const [bioEn, setBioEn] = useState(artist?.bio.en ?? "");
  const [instagram, setInstagram] = useState(artist?.instagramUrl ?? "");
  const [phone, setPhone] = useState(artist?.phone ? `+${artist.phone}` : "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  /** what the person ticked and unticked among the tattoos, and among the piercings */
  const [tattooPicks, setTattooPicks] = useState(noPicks);
  const [piercingPicks, setPiercingPicks] = useState(noPicks);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const preview = usePreview(photo);
  const current = removePhoto ? null : (artist?.photo ?? null);
  const tattooWorks: Work[] = tattoos.map((tattoo) => ({
    id: tattoo.id,
    image: tattoo.image,
    caption: tattoo.styles.map((style) => style.name.ka).join(" / ") || "ტატუ",
    artist: tattoo.artist,
  }));
  const piercingWorks: Work[] = piercings.map((piercing) => ({
    id: piercing.id,
    image: piercing.image,
    caption: piercing.places.map((place) => place.name.ka).join(" / ") || "პირსინგი",
    artist: piercing.artist,
  }));
  /** the tattoos and the piercings ticked for this artist, as the lists are now */
  const attached = ticksIn(tattooWorks, artist?.id, tattooPicks);
  const pierced = ticksIn(piercingWorks, artist?.id, piercingPicks);

  const toggle = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");

    const body = new FormData();
    body.set("nicknameKa", nicknameKa);
    body.set("nicknameEn", nicknameEn);
    // only styles that still exist: one deleted in "styles" while this form was open would be refused
    body.set("styles", JSON.stringify(styles.filter((style) => picked.has(style.id)).map((style) => style.id)));
    body.set("bioKa", bioKa);
    body.set("bioEn", bioEn);
    body.set("instagramUrl", instagram);
    body.set("phone", phone);
    // for a new artist always; for an existing one only when changed here (see `ticksIn`)
    if (!artist || attached.changed) body.set("tattoos", JSON.stringify([...attached.picked]));
    if (!artist || pierced.changed) body.set("piercings", JSON.stringify([...pierced.picked]));
    if (!photo && removePhoto) body.set("removePhoto", "true");

    try {
      if (photo) body.set("photo", await shrinkPhoto(photo));
      await api(artist ? `/artists/${artist.id}` : "/artists", form(artist ? "PATCH" : "POST", body));
      await reload();
      onDone(artist ? "ცვლილებები შენახულია." : "არტისტი დაემატა და ჩანს საიტის ორივე ენაზე.");
    } catch (err) {
      // "not found" for the artist being edited: deleted somewhere else while the form was open
      const gone = artist !== null && err instanceof ApiError && err.status === 404;
      setError(
        gone
          ? "ეს არტისტი აღარ არსებობს: სხვაგან წაიშალა. რაც აქ ჩაწერე, თუ გჭირდება, დააკოპირე და ფორმა დახურე."
          : explain(err)
      );
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle>{artist ? `რედაქტირება: ${artist.nickname.ka}` : "ახალი არტისტი"}</CardTitle>
      <Hint className="mt-1.5">
        არტისტი ერთია საიტის ორივე ენისთვის: ნიქნეიმსა და ბიოს ავსებ ქართულად და ინგლისურად, დანარჩენი
        (სტილები, ფოტო, ნამუშევრები) საერთოა.
      </Hint>

      <form onSubmit={save} className="mt-5 flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="field-label mb-2">ნიქნეიმი ქართულად *</span>
            <input
              required
              maxLength={60}
              value={nicknameKa}
              onChange={(e) => setNicknameKa(e.target.value)}
              placeholder="მაგ.: ნიკა"
              className="field h-[46px] px-3.5"
            />
          </label>
          <label>
            <span className="field-label mb-2">ნიქნეიმი ინგლისურად *</span>
            <input
              required
              maxLength={60}
              value={nicknameEn}
              onChange={(e) => setNicknameEn(e.target.value)}
              placeholder="e.g. Nika"
              className="field h-[46px] px-3.5"
            />
          </label>
          <Hint className="sm:col-span-2">
            ქართული ვერსია ჩანს საიტის ქართულ გვერდებზე (/ka), ინგლისური — ინგლისურზე (/en). თუ ნიქნეიმი
            ორივეგან ერთნაირად იწერება, ორივე ველში იგივე ჩაწერე.
          </Hint>
        </div>

        <div>
          <span id="artist-styles" className="field-label mb-2">
            სტილები
          </span>
          {styles.length === 0 ? (
            <Hint>სტილები ჯერ არ არის. დაამატე „სტილები“ ჩანართში.</Hint>
          ) : (
            <div role="group" aria-labelledby="artist-styles" className="flex flex-wrap gap-2.5">
              {styles.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  aria-pressed={picked.has(style.id)}
                  onClick={() => setPicked((set) => toggle(set, style.id))}
                  className={chip(picked.has(style.id))}
                >
                  {style.name.ka}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="field-label mb-2">ბიო ქართულად</span>
            <textarea
              rows={6}
              maxLength={1200}
              value={bioKa}
              onChange={(e) => setBioKa(e.target.value)}
              className="field px-3.5 py-3 font-light leading-[22px]"
            />
          </label>
          <label>
            <span className="field-label mb-2">ბიო ინგლისურად</span>
            <textarea
              rows={6}
              maxLength={1200}
              value={bioEn}
              onChange={(e) => setBioEn(e.target.value)}
              className="field px-3.5 py-3 font-light leading-[22px]"
            />
          </label>
          <Hint className="sm:col-span-2">
            არასავალდებულო. თუ ბიოს მხოლოდ ერთ ენაზე შეავსებ, საიტის ორივე ვერსიაზე ის გამოჩნდება.
          </Hint>
        </div>

        <label>
          <span className="field-label mb-2">Instagram</span>
          <input
            maxLength={200}
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@nickname ან https://instagram.com/nickname"
            className="field h-[46px] px-3.5"
          />
        </label>

        <div>
          <label>
            <span className="field-label mb-2">ტელეფონის ნომერი (WhatsApp)</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="off"
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="მაგ.: 599 12 34 56 ან +995 599 12 34 56"
              className="field h-[46px] px-3.5"
            />
          </label>
          <Hint className="mt-2">
            არასავალდებულო. თუ ნომერს ჩაწერ, ამ არტისტთან გაკეთებული ჯავშანი (მისი ბარათიდან ან მისი
            გვერდიდან) პირდაპირ ამ ნომრის WhatsApp-ზე მივა. თუ ცარიელს დატოვებ, ჯავშანი ჩვეულებრივად,
            სტუდიის ნომერზე გაიგზავნება.
          </Hint>
        </div>

        <div>
          <span className="field-label mb-2">ფოტო</span>
          <div className="flex flex-wrap items-start gap-4">
            <div className="relative flex aspect-[3/4] w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-cream/16 bg-ink">
              {preview ? (
                <Image src={preview} alt="" fill unoptimized className="object-cover" />
              ) : current ? (
                <Thumb photo={current} />
              ) : (
                <PersonIcon className="h-9 w-9 text-rose" />
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <input
                type="file"
                aria-label="არტისტის ფოტო"
                accept={PHOTO_TYPES}
                onChange={(e) => {
                  setPhoto(e.target.files?.[0] ?? null);
                  setRemovePhoto(false);
                }}
                className="field px-3.5 py-2.5 file:mr-3.5 file:rounded-full file:border-0 file:bg-raised file:px-4 file:py-1.5 file:text-cream"
              />
              <Hint>არასავალდებულო. JPEG, PNG, WebP ან AVIF. საუკეთესოა ვერტიკალური ფოტო (3:4).</Hint>
              {artist?.photo && !photo && (
                <label className="inline-flex min-h-11 items-center gap-2.5 self-start text-[14.5px] text-cream">
                  <input
                    type="checkbox"
                    checked={removePhoto}
                    onChange={(e) => setRemovePhoto(e.target.checked)}
                    className="h-[18px] w-[18px] accent-[#f7d54a]"
                  />
                  არსებული ფოტოს წაშლა
                </label>
              )}
            </div>
          </div>
        </div>

        <div>
          <span id="artist-tattoos" className="field-label mb-1.5">
            ამ არტისტის ტატუები ({attached.picked.size})
          </span>
          <Hint className="mb-3">
            მონიშნე ტატუები, რომლებიც ამ არტისტმა შეასრულა — ისინი მის გვერდზე გამოჩნდება. ახალი ფოტოს
            ასატვირთად გადადი „ტატუები“ ჩანართზე.
          </Hint>
          {tattooWorks.length === 0 ? (
            <Hint>ბაზაში ტატუები ჯერ არ არის.</Hint>
          ) : (
            <WorkPicker
              labelledBy="artist-tattoos"
              works={tattooWorks}
              picked={attached.picked}
              onToggle={(id) => setTattooPicks((picks) => flip(picks, id, attached.picked.has(id)))}
              artistId={artist?.id}
            />
          )}
        </div>

        <div>
          <span id="artist-piercings" className="field-label mb-1.5">
            ამ არტისტის პირსინგები ({pierced.picked.size})
          </span>
          <Hint className="mb-3">
            თუ არტისტი პირსინგს აკეთებს, მონიშნე მისი შესრულებული პირსინგები — ისინი მის გვერდზე
            გამოჩნდება, თვითონ კი არტისტების გვერდზე „პირსინგის“ ნიშნით ჩანს. ახალი ფოტოს ასატვირთად
            გადადი „პირსინგი“ ჩანართზე.
          </Hint>
          {piercingWorks.length === 0 ? (
            <Hint>ბაზაში პირსინგის ფოტოები ჯერ არ არის.</Hint>
          ) : (
            <WorkPicker
              labelledBy="artist-piercings"
              works={piercingWorks}
              picked={pierced.picked}
              onToggle={(id) => setPiercingPicks((picks) => flip(picks, id, pierced.picked.has(id)))}
              artistId={artist?.id}
            />
          )}
        </div>

        {error && <Notice kind="error">{error}</Notice>}

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn btn-gold disabled:opacity-60">
            {busy ? "ინახება…" : "შენახვა"}
          </button>
          <button type="button" onClick={onCancel} disabled={busy} className="btn btn-outline">
            გაუქმება
          </button>
        </div>
      </form>
    </Card>
  );
}

/** Artists: the list, and the form for adding or editing one. */
export function ArtistsPanel({ artists, styles, tattoos, piercings, reload, explain }: PanelProps) {
  /** which artist the form is open for: an id, "new", or null for the list */
  const [editing, setEditing] = useState<string | null>(null);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function remove(artist: Artist) {
    setBusy(true);
    setError("");
    setDone("");
    try {
      await api(`/artists/${artist.id}`, { method: "DELETE" });
      await reload();
      setDone(`„${artist.nickname.ka}“ წაიშალა. მისი ტატუები და პირსინგები გალერეებში დარჩა, არტისტის გარეშე.`);
    } catch (err) {
      setError(explain(err));
    }
    setBusy(false);
  }

  if (editing) {
    const artist = artists.find((a) => a.id === editing) ?? null;
    return (
      <ArtistForm
        // a fresh form for each artist
        key={editing}
        artist={artist}
        styles={styles}
        tattoos={tattoos}
        piercings={piercings}
        reload={reload}
        explain={explain}
        onDone={(message) => {
          setDone(message);
          setEditing(null);
        }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>არტისტები</CardTitle>
          <button
            type="button"
            onClick={() => {
              setDone("");
              setError("");
              setEditing("new");
            }}
            className="btn btn-gold btn-sm"
          >
            + არტისტის დამატება
          </button>
        </div>

        {(done || error) && (
          <div className="mt-4">
            <Notice kind={error ? "error" : "ok"}>{error || done}</Notice>
          </div>
        )}

        {artists.length === 0 ? (
          <Hint className="mt-4">არტისტები ჯერ არ არის დამატებული.</Hint>
        ) : (
          <ul className="mt-3">
            {artists.map((artist) => (
              <li
                key={artist.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-cream/12 py-4 last:border-b-0"
              >
                <span className="relative flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-cream/16 bg-ink">
                  {artist.photo ? <Thumb photo={artist.photo} /> : <PersonIcon className="h-6 w-6 text-rose" />}
                </span>
                <div className="min-w-[160px] flex-1">
                  <p className="text-[17px] font-medium leading-6 text-cream">
                    {artist.nickname.ka}
                    {artist.nickname.en !== artist.nickname.ka && (
                      <span className="font-normal text-muted"> · {artist.nickname.en}</span>
                    )}
                  </p>
                  <p className="text-[13.5px] leading-5 text-muted">
                    {[
                      artist.styles.map((s) => s.name.ka).join(" / "),
                      `${artist.tattooCount ?? 0} ტატუ`,
                      `${artist.piercingCount ?? 0} პირსინგი`,
                      // where this artist's bookings go, when not to the studio's number
                      artist.phone && `ჯავშანი: +${artist.phone}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/ka/artists/${artist.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    გვერდი
                  </Link>
                  {/* Not while a delete is running: the list is re-read when it
                      ends, and a form opened for the artist being deleted would
                      be left without its record. */}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(artist.id)}
                    className="btn btn-outline btn-sm disabled:opacity-40"
                  >
                    რედაქტირება
                  </button>
                  <ConfirmDelete disabled={busy} onConfirm={() => void remove(artist)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Arranger
        title="არტისტების რიგი"
        hint="ამ თანმიმდევრობით ჩანან არტისტები საიტზე: არტისტების გვერდზე და ტატუების გვერდის ფილტრში. ახალი არტისტი სიის ბოლოში ემატება."
        items={artists.map((artist) => ({
          id: artist.id,
          photo: artist.photo,
          label: artist.nickname.ka,
          note: artist.styles.map((s) => s.name.ka).join(" / ") || undefined,
        }))}
        path="/artists/order"
        reload={reload}
        explain={explain}
      />
    </div>
  );
}
