"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import type { FigureMarks, Piercing, PiercingPlace, PiercingZone } from "@/lib/types";
import type { PanelProps } from "./AdminApp";
import { api, form, json } from "./api";
import { CheckPicker, type CheckOption } from "./CheckPicker";
import { PlaceMap, draftOf, mapOf, sameMap } from "./PlaceMap";
import { shrinkPhoto } from "./shrink";
import { Card, CardTitle, ConfirmDelete, Hint, Notice, PHOTO_TYPES, Select, Thumb } from "./ui";
import { sendPicked } from "./upload";
import { Arranger } from "./Arranger";

type Actions = Pick<PanelProps, "reload" | "explain">;

/** Runs a change, re-reads the data, and keeps the "busy" and error states for it. */
function useAction({ reload, explain }: Actions) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** Resolves to whether the change went through. */
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    let ok = true;
    try {
      await action();
      await reload();
    } catch (err) {
      setError(explain(err));
      ok = false;
    }
    setBusy(false);
    return ok;
  }
  return { busy, error, run };
}

/** Every place as CheckPicker's choices, grouped under its zone. */
const placeOptions = (zones: PiercingZone[]): CheckOption[] =>
  zones.flatMap((zone) => zone.places.map((place) => ({ id: place.id, label: place.name.ka, group: zone.name.ka })));

const input = "field h-[46px] min-w-0 px-3.5";
/** two names side by side, then the price, then the buttons; they wrap on a phone */
const row = "flex flex-wrap items-end gap-2.5";
const nameCell = "min-w-0 flex-[1_1_150px]";
const priceCell = "min-w-0 flex-[0_1_120px]";

/** What a zone's card and its places need to open one place's part on the piercing map at a time. */
type MapShown = {
  /** the id of the place whose map is open, in any zone; null when none is */
  mapShown: string | null;
  onMapShown: (place: string | null) => void;
};

/**
 * One line of a zone's price list: a place's names, price and notes, editable
 * in place, and under them its part on the piercing map, opened by a button.
 */
function PlaceRow({
  place,
  others,
  mapShown,
  onMapShown,
  reload,
  explain,
}: { place: PiercingPlace; /** the marks of the zone's other places, on each figure */ others: FigureMarks } & MapShown & Actions) {
  const [nameKa, setNameKa] = useState(place.name.ka);
  const [nameEn, setNameEn] = useState(place.name.en);
  const [price, setPrice] = useState(place.price);
  const [noteKa, setNoteKa] = useState(place.note.ka);
  const [noteEn, setNoteEn] = useState(place.note.en);
  const [map, setMap] = useState(() => draftOf(place.map));
  const { busy, error, run } = useAction({ reload, explain });
  const open = mapShown === place.id;
  /** how many points the place has on the man's figure and on the woman's */
  const [onMale, onFemale] = [place.map.marks.male.length, place.map.marks.female.length];
  const onMap = onMale + onFemale;
  const changed =
    !sameMap(map, place.map) ||
    nameKa.trim() !== place.name.ka ||
    nameEn.trim() !== place.name.en ||
    price.trim() !== place.price ||
    noteKa.trim() !== place.note.ka ||
    noteEn.trim() !== place.note.en;

  return (
    <li className="border-b border-cream/12 py-3.5 last:border-b-0">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run(() =>
            api(
              `/piercing/places/${place.id}`,
              json("PATCH", {
                name: { ka: nameKa, en: nameEn },
                note: { ka: noteKa, en: noteEn },
                price,
                map: mapOf(map),
              })
            )
          );
        }}
        className="flex flex-col gap-2.5"
      >
        <div className={row}>
          <input
            aria-label="ადგილის სახელი ქართულად"
            required
            maxLength={60}
            value={nameKa}
            onChange={(e) => setNameKa(e.target.value)}
            className={`${input} ${nameCell}`}
          />
          <input
            aria-label="ადგილის სახელი ინგლისურად"
            required
            maxLength={60}
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className={`${input} ${nameCell}`}
          />
          <input
            aria-label="ფასი"
            required
            maxLength={40}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={`${input} ${priceCell}`}
          />
          <button type="submit" disabled={busy || !changed} className="btn btn-outline btn-sm disabled:opacity-40">
            შენახვა
          </button>
          <ConfirmDelete
            disabled={busy}
            onConfirm={() => void run(() => api(`/piercing/places/${place.id}`, { method: "DELETE" }))}
          />
        </div>
        <div className={row}>
          <input
            aria-label="შენიშვნა ქართულად"
            maxLength={160}
            value={noteKa}
            onChange={(e) => setNoteKa(e.target.value)}
            placeholder="შენიშვნა ქართულად"
            className={`${input} ${nameCell} h-[40px] text-[14px]`}
          />
          <input
            aria-label="შენიშვნა ინგლისურად"
            maxLength={160}
            value={noteEn}
            onChange={(e) => setNoteEn(e.target.value)}
            placeholder="Note in English"
            className={`${input} ${nameCell} h-[40px] text-[14px]`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => onMapShown(open ? null : place.id)}
            className={`flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13.5px] transition-colors ${
              open ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
            }`}
          >
            <span aria-hidden className={`h-2 w-2 rounded-full ${onMap ? "bg-gold" : "border border-cream/40"}`} />
            {open ? "რუკის დახურვა" : onMap ? "რუკაზე ჩასწორება" : "რუკაზე დამატება"}
          </button>
          <span className="text-[13px] font-light text-muted">
            {onMap
              ? `პირსინგის რუკაზე ჩანს · კაცზე: ${onMale || "არ არის"}, ქალზე: ${onFemale || "არ არის"}`
              : "პირსინგის რუკაზე არ ჩანს"}
          </span>
        </div>
        {open && (
          <>
            <PlaceMap draft={map} onChange={setMap} others={others} name={place.name.ka} />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={busy || !changed} className="btn btn-gold btn-sm disabled:opacity-40">
                {busy ? "ინახება…" : "შენახვა"}
              </button>
              {changed && <span className="text-[13px] font-light text-muted">შეუნახავი ცვლილებები გაქვს.</span>}
            </div>
          </>
        )}
      </form>
      {error && (
        <div className="mt-2.5">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
    </li>
  );
}

/** A zone's two names, editable in place, with the button that deletes the zone. */
function ZoneName({ zone, ...actions }: { zone: PiercingZone } & Actions) {
  const [zoneKa, setZoneKa] = useState(zone.name.ka);
  const [zoneEn, setZoneEn] = useState(zone.name.en);
  const rename = useAction(actions);
  const renamed = zoneKa.trim() !== zone.name.ka || zoneEn.trim() !== zone.name.en;

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void rename.run(() =>
            api(`/piercing/zones/${zone.id}`, json("PATCH", { name: { ka: zoneKa, en: zoneEn } }))
          );
        }}
        className={row}
      >
        <input
          aria-label="ზონის სახელი ქართულად"
          required
          maxLength={40}
          value={zoneKa}
          onChange={(e) => setZoneKa(e.target.value)}
          className={`${input} ${nameCell} text-[17px] font-medium`}
        />
        <input
          aria-label="ზონის სახელი ინგლისურად"
          required
          maxLength={40}
          value={zoneEn}
          onChange={(e) => setZoneEn(e.target.value)}
          className={`${input} ${nameCell} text-[17px] font-medium`}
        />
        <button type="submit" disabled={rename.busy || !renamed} className="btn btn-outline btn-sm disabled:opacity-40">
          შენახვა
        </button>
        <ConfirmDelete
          label="ზონის წაშლა"
          disabled={rename.busy}
          onConfirm={() => void rename.run(() => api(`/piercing/zones/${zone.id}`, { method: "DELETE" }))}
        />
      </form>
      {rename.error && (
        <div className="mt-2.5">
          <Notice kind="error">{rename.error}</Notice>
        </div>
      )}
    </>
  );
}

/** One zone: its two names, its places with their prices, and the form for adding a place. */
function ZoneCard({ zone, mapShown, onMapShown, ...actions }: { zone: PiercingZone } & MapShown & Actions) {
  const [nameKa, setNameKa] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [price, setPrice] = useState("");
  const [noteKa, setNoteKa] = useState("");
  const [noteEn, setNoteEn] = useState("");
  const add = useAction(actions);

  async function addPlace(event: FormEvent) {
    event.preventDefault();
    const added = await add.run(() =>
      api(
        `/piercing/zones/${zone.id}/places`,
        json("POST", { name: { ka: nameKa, en: nameEn }, note: { ka: noteKa, en: noteEn }, price })
      )
    );
    if (added) {
      setNameKa("");
      setNameEn("");
      setPrice("");
      setNoteKa("");
      setNoteEn("");
    }
  }

  return (
    <li className="rounded-[14px] border border-cream/14 bg-ink p-4 sm:p-5">
      {/* The key is the names, so only the name fields start afresh once a
          rename is saved. The rest of the card stays: an unsaved change in
          one of its places, or a new place half filled in, is not lost. */}
      <ZoneName key={`${zone.name.ka}:${zone.name.en}`} zone={zone} {...actions} />

      <p className="field-label mt-5">
        ადგილები და ფასები <span className="font-normal text-muted">({zone.places.length})</span>
      </p>
      {zone.places.length === 0 ? (
        <Hint className="mt-1.5">ამ ზონაში ადგილები ჯერ არ არის. დაამატე პირველი ქვემოთ.</Hint>
      ) : (
        <ul className="mt-1">
          {/* the key includes the values, so a row starts afresh once its change is saved */}
          {zone.places.map((place) => (
            <PlaceRow
              key={`${place.id}:${place.name.ka}:${place.name.en}:${place.note.ka}:${place.note.en}:${place.price}:${JSON.stringify(place.map)}`}
              place={place}
              others={{
                male: zone.places.filter((other) => other.id !== place.id).flatMap((other) => other.map.marks.male),
                female: zone.places.filter((other) => other.id !== place.id).flatMap((other) => other.map.marks.female),
              }}
              mapShown={mapShown}
              onMapShown={onMapShown}
              {...actions}
            />
          ))}
        </ul>
      )}

      <form onSubmit={addPlace} className="mt-4 flex flex-col gap-2.5 border-t border-cream/12 pt-4">
        <p className="field-label">ახალი ადგილი</p>
        <div className={row}>
          <label className={nameCell}>
            <span className="mb-1.5 block text-[13px] leading-5 text-muted">ქართულად *</span>
            <input
              required
              maxLength={60}
              value={nameKa}
              onChange={(e) => setNameKa(e.target.value)}
              placeholder="მაგ.: წარბი"
              className={`${input} w-full`}
            />
          </label>
          <label className={nameCell}>
            <span className="mb-1.5 block text-[13px] leading-5 text-muted">ინგლისურად *</span>
            <input
              required
              maxLength={60}
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Eyebrow"
              className={`${input} w-full`}
            />
          </label>
          <label className={priceCell}>
            <span className="mb-1.5 block text-[13px] leading-5 text-muted">ფასი *</span>
            <input
              required
              maxLength={40}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="80 ₾"
              className={`${input} w-full`}
            />
          </label>
          <button type="submit" disabled={add.busy} className="btn btn-gold btn-sm h-[46px] disabled:opacity-60">
            + ადგილის დამატება
          </button>
        </div>
        <div className={row}>
          <input
            aria-label="ახალი ადგილის შენიშვნა ქართულად"
            maxLength={160}
            value={noteKa}
            onChange={(e) => setNoteKa(e.target.value)}
            placeholder="შენიშვნა ქართულად"
            className={`${input} ${nameCell} h-[40px] text-[14px]`}
          />
          <input
            aria-label="ახალი ადგილის შენიშვნა ინგლისურად"
            maxLength={160}
            value={noteEn}
            onChange={(e) => setNoteEn(e.target.value)}
            placeholder="Note in English"
            className={`${input} ${nameCell} h-[40px] text-[14px]`}
          />
        </div>
      </form>
      {add.error && (
        <div className="mt-2.5">
          <Notice kind="error">{add.error}</Notice>
        </div>
      )}
    </li>
  );
}

/** Zones and their price lists: add a zone, then places inside it. */
function ZonesCard({ zones, ...actions }: { zones: PiercingZone[] } & Actions) {
  const [ka, setKa] = useState("");
  const [en, setEn] = useState("");
  // one place's map at a time: each open one is a 3D figure of its own
  const [mapShown, setMapShown] = useState<string | null>(null);
  const { busy, error, run } = useAction(actions);

  async function addZone(event: FormEvent) {
    event.preventDefault();
    if (await run(() => api("/piercing/zones", json("POST", { name: { ka, en } })))) {
      setKa("");
      setEn("");
    }
  }

  return (
    <Card>
      <CardTitle>ზონები და ფასები</CardTitle>
      <Hint className="mt-1.5">
        ჯერ დაამატე ზონა (მაგ.: ყური, სახე), შემდეგ ზონის შიგნით — ადგილები თავისი ფასებით (მაგ.: წარბი,
        ცხვირი, ტუჩი). სახელებს წერ ორივე ენაზე: ქართული ჩანს საიტის ქართულ გვერდზე, ინგლისური —
        ინგლისურზე; ფასი ორივეგან ერთია. საიტზე მარცხნივ ზონები ჩანს, მარჯვნივ კი არჩეული ზონის ადგილები
        და ფასები.
      </Hint>
      <Hint className="mt-1.5">
        პირსინგის 3D რუკაც აქედან ივსება: ადგილის ქვეშ დააჭირე „რუკაზე დამატებას“, დასვი წერტილი ფიგურაზე და
        შეავსე შეხორცების დრო, ტკივილის დონე და ტექსტი. რუკაზე ჩანს მხოლოდ ის ადგილები, რომლებსაც წერტილი
        აქვთ; ზონა, რომლის არც ერთ ადგილს წერტილი არ აქვს, რუკაზე საერთოდ არ გამოჩნდება.
      </Hint>

      <form onSubmit={addZone} className={`${row} mt-4`}>
        <label className={nameCell}>
          <span className="field-label mb-2">ახალი ზონა ქართულად *</span>
          <input
            required
            maxLength={40}
            value={ka}
            onChange={(e) => setKa(e.target.value)}
            placeholder="მაგ.: სახე"
            className={`${input} w-full`}
          />
        </label>
        <label className={nameCell}>
          <span className="field-label mb-2">ინგლისურად *</span>
          <input
            required
            maxLength={40}
            value={en}
            onChange={(e) => setEn(e.target.value)}
            placeholder="e.g. Face"
            className={`${input} w-full`}
          />
        </label>
        <button type="submit" disabled={busy} className="btn btn-gold h-[46px] disabled:opacity-60">
          + ზონის დამატება
        </button>
      </form>
      {error && (
        <div className="mt-3">
          <Notice kind="error">{error}</Notice>
        </div>
      )}

      {zones.length === 0 ? (
        <Hint className="mt-4">ზონები ჯერ არ არის დამატებული.</Hint>
      ) : (
        <ul className="mt-5 flex flex-col gap-3.5">
          {zones.map((zone) => (
            <ZoneCard key={zone.id} zone={zone} mapShown={mapShown} onMapShown={setMapShown} {...actions} />
          ))}
        </ul>
      )}
    </Card>
  );
}

/** One piercing photo in the grid, with its places and artist changeable in place. */
function PiercingCard({
  piercing,
  zones,
  artists,
  ...actions
}: { piercing: Piercing } & Pick<PanelProps, "zones" | "artists"> & Actions) {
  const { busy, error, run } = useAction(actions);
  const change = (fields: { places?: string[]; artist?: string }) =>
    run(() => api(`/piercings/${piercing.id}`, json("PATCH", fields)));
  // shown at once while the change is on its way, so a quick second click builds on the first
  const [pending, setPending] = useState<string[] | null>(null);
  const picked = new Set(pending ?? piercing.places.map((place) => place.id));

  return (
    <li className="flex flex-col gap-2.5 rounded-[14px] border border-cream/14 bg-ink p-2.5">
      <a
        href={piercing.image.full}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="ფოტოს გახსნა სრული ზომით"
        className="relative block aspect-[3/4] overflow-hidden rounded-[10px] bg-surface"
      >
        <Thumb photo={piercing.image} />
      </a>
      {piercing.places.length === 0 && <Notice kind="error">ადგილი არ აქვს: აირჩიე ერთი მაინც.</Notice>}
      <CheckPicker
        keepOne
        keepOneTitle="პირსინგს ერთი ადგილი მაინც უნდა ჰქონდეს"
        label="ადგილები"
        placeholder="აირჩიე ადგილები"
        options={placeOptions(zones)}
        picked={picked}
        disabled={busy}
        onToggle={(ids) => {
          setPending(ids);
          void change({ places: ids }).finally(() => setPending(null));
        }}
      />
      <Select
        aria-label="არტისტი"
        disabled={busy}
        value={piercing.artist?.id ?? ""}
        onChange={(e) => void change({ artist: e.target.value })}
      >
        <option value="">— არტისტის გარეშე —</option>
        {artists.map((artist) => (
          <option key={artist.id} value={artist.id}>
            {artist.nickname.ka}
          </option>
        ))}
      </Select>
      <ConfirmDelete
        disabled={busy}
        onConfirm={() => void run(() => api(`/piercings/${piercing.id}`, { method: "DELETE" }))}
      />
      {error && <Notice kind="error">{error}</Notice>}
    </li>
  );
}

/**
 * Piercing: the price list (zones, and places with prices inside them), and
 * the photos of piercings done at the studio, each tagged with a place and an
 * artist. Everything is added once and shows on both of the site's languages.
 */
export function PiercingPanel({ zones, piercings, artists, reload, explain }: PanelProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [places, setPlaces] = useState<string[]>([]);
  const [artist, setArtist] = useState("");
  /** "2 / 5" while photos are going up */
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  /** which photos the grid shows: all, those attached to nobody, or one artist's */
  const [show, setShow] = useState("all");
  const picker = useRef<HTMLInputElement>(null);
  const photoHint = useId();
  const artistHint = useId();

  const hasPlaces = zones.some((zone) => zone.places.length > 0);
  // the artist filter offers only artists who have piercings
  const piercers = artists.filter((a) => piercings.some((piercing) => piercing.artist?.id === a.id));

  // A choice whose option is no longer in its list counts as not made: a
  // place was deleted in the price list above, the artist was deleted, or the
  // piercer's last photo went to someone else. The drop-downs are given these
  // values, so they show what the form really holds, not their first option
  // standing in for a choice that is gone.
  const chosenPlaces = placeOptions(zones)
    .filter((option) => places.includes(option.id))
    .map((option) => option.id);
  const chosenArtist = artists.some((a) => a.id === artist) ? artist : "";
  const filter = show === "all" || show === "none" || piercers.some((a) => a.id === show) ? show : "all";
  // and the filter forgets it, or it would switch itself back on with that piercer's next photo
  if (filter !== show) setShow(filter);

  async function upload(event: FormEvent) {
    event.preventDefault();
    setError("");
    setDone("");
    if (chosenPlaces.length === 0) {
      setError("აირჩიე ერთი ადგილი მაინც.");
      return;
    }
    const { sent, left, problem } = await sendPicked(
      picker,
      files,
      async (file) => {
        const body = new FormData();
        body.set("photo", await shrinkPhoto(file));
        body.set("places", JSON.stringify(chosenPlaces));
        body.set("artist", chosenArtist);
        await api("/piercings", form("POST", body));
      },
      explain,
      setProgress
    );
    setProgress("");
    setFiles(left);
    if (sent > 0) setDone(sent === 1 ? "პირსინგი დაემატა." : `დაემატა ${sent} პირსინგი.`);
    setError(problem);
    await reload();
  }

  const shown = piercings.filter(
    (piercing) => filter === "all" || (filter === "none" ? !piercing.artist : piercing.artist?.id === filter)
  );

  return (
    <div className="flex flex-col gap-5">
      <ZonesCard zones={zones} reload={reload} explain={explain} />

      <Card>
        <CardTitle>პირსინგის ფოტოს დამატება</CardTitle>
        <Hint className="mt-1.5">
          სტუდიაში შესრულებული პირსინგების ფოტოები. თითოეულს მიუთითე ადგილი (ერთი ან რამდენიმე) და არტისტი — ფოტო გამოჩნდება
          პირსინგის გვერდზე და არტისტის პროფილზე, საიტის ორივე ენაზე.
        </Hint>
        {!hasPlaces ? (
          <Hint className="mt-3">
            ფოტოს დასამატებლად ჯერ ზემოთ დაამატე ერთი ზონა მაინც და მასში ერთი ადგილი.
          </Hint>
        ) : (
          <form onSubmit={upload} className="mt-4 flex flex-col gap-4">
            {/* the hints stand beside their labels, not in them: they are not part of the fields' names */}
            <div>
              <label className="block">
                <span className="field-label mb-2">ფოტო *</span>
                <input
                  ref={picker}
                  type="file"
                  accept={PHOTO_TYPES}
                  multiple
                  required
                  // not changed under an upload: when it ends, the picker is given what did not go up
                  disabled={Boolean(progress)}
                  aria-describedby={photoHint}
                  onChange={(e) => setFiles([...(e.target.files ?? [])])}
                  className="field px-3.5 py-2.5 file:mr-3.5 file:rounded-full file:border-0 file:bg-raised file:px-4 file:py-1.5 file:text-cream"
                />
              </label>
              <Hint id={photoHint} className="mt-2">
                JPEG, PNG, WebP ან AVIF. რამდენიმე ფოტოს ერთად არჩევაც შეიძლება —
                ყველას ქვემოთ არჩეული ადგილები და არტისტი მიენიჭება.
              </Hint>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="field-label mb-2">ადგილები *</span>
                <CheckPicker
                  options={placeOptions(zones)}
                  picked={new Set(chosenPlaces)}
                  onToggle={setPlaces}
                  label="ადგილები"
                  placeholder="აირჩიე ადგილები"
                />
              </div>
              <div>
                <label className="block">
                  <span className="field-label mb-2">არტისტი</span>
                  <Select
                    value={chosenArtist}
                    aria-describedby={artistHint}
                    onChange={(e) => setArtist(e.target.value)}
                  >
                    <option value="">— არტისტის გარეშე —</option>
                    {artists.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nickname.ka}
                      </option>
                    ))}
                  </Select>
                </label>
                <Hint id={artistHint} className="mt-2">
                  ახალ არტისტს ამატებ „არტისტები“ ჩანართში.
                </Hint>
              </div>
            </div>

            {/* one line per photo that did not go up */}
            {error && (
              <Notice kind="error">
                <span className="whitespace-pre-line">{error}</span>
              </Notice>
            )}
            {done && <Notice kind="ok">{done}</Notice>}

            <button
              type="submit"
              disabled={Boolean(progress)}
              className="btn btn-gold self-start disabled:opacity-60"
            >
              {progress ? `იტვირთება ${progress}…` : files.length > 1 ? `${files.length} ფოტოს ატვირთვა` : "ატვირთვა"}
            </button>
          </form>
        )}
      </Card>

      <Arranger
        title="პირსინგების რიგი"
        hint="ამ თანმიმდევრობით ჩანს პირსინგები საიტზე: პირსინგის გვერდზე და არტისტის გვერდზე. ახლად ატვირთული პირსინგი ყოველთვის თავში ჩნდება."
        items={piercings.map((piercing) => ({
          id: piercing.id,
          photo: piercing.image,
          label: piercing.places.map((place) => place.name.ka).join(" / ") || "პირსინგი",
          note: piercing.artist?.nickname.ka,
        }))}
        path="/piercings/order"
        reload={reload}
        explain={explain}
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>პირსინგის ფოტოები</CardTitle>
          {piercings.length > 0 && (
            <Select
              aria-label="რომელი ფოტოები ჩანს"
              value={filter}
              onChange={(e) => setShow(e.target.value)}
              className="w-full sm:w-[240px]"
            >
              <option value="all">ყველა ({piercings.length})</option>
              <option value="none">არტისტის გარეშე</option>
              {piercers.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nickname.ka}
                </option>
              ))}
            </Select>
          )}
        </div>

        {shown.length === 0 ? (
          <Hint className="mt-3">
            {piercings.length === 0 ? "პირსინგის ფოტოები ჯერ არ არის დამატებული." : "ამ ფილტრით ფოტო არ მოიძებნა."}
          </Hint>
        ) : (
          <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3.5">
            {shown.map((piercing) => (
              <PiercingCard
                key={piercing.id}
                piercing={piercing}
                zones={zones}
                artists={artists}
                reload={reload}
                explain={explain}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
