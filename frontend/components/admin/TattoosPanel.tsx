"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Style, Tattoo } from "@/lib/types";
import type { PanelProps } from "./AdminApp";
import { api, form, json } from "./api";
import { shrinkPhoto } from "./shrink";
import { ChevronDownIcon, StarIcon } from "../ui/Icons";
import { Card, CardTitle, ConfirmDelete, Hint, Notice, PHOTO_TYPES, Select, Thumb } from "./ui";
import { sendPicked } from "./upload";

/**
 * A drop-down of the styles with a tick box for each: a tattoo can have
 * several. Closed, it shows the picked ones. `onToggle` gets the ids that
 * would be picked after the click, in the order of the style list. With
 * `keepOne`, the last picked style cannot be unticked.
 */
function StylePicker({
  styles,
  picked,
  onToggle,
  disabled,
  keepOne,
  label,
}: {
  styles: Style[];
  picked: ReadonlySet<string>;
  onToggle: (ids: string[]) => void;
  disabled?: boolean;
  keepOne?: boolean;
  /** what the field is, for screen readers */
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useId();
  const names = styles.filter((s) => picked.has(s.id)).map((s) => s.name.ka);

  // a click anywhere else, or Escape, closes it
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={list}
        aria-label={`${label}: ${names.join(", ") || "არჩეული არ არის"}`}
        onClick={() => setOpen((o) => !o)}
        className="field flex min-h-[46px] items-center py-2.5 pl-3.5 pr-10 text-left"
      >
        <span className={names.length ? "" : "text-faint"}>{names.length ? names.join(", ") : "აირჩიე სტილები"}</span>
        <ChevronDownIcon
          className={`pointer-events-none absolute right-4 top-[19px] h-2 w-[11px] text-cream transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          id={list}
          role="group"
          aria-label={label}
          className="absolute left-0 right-0 z-20 mt-1.5 max-h-72 min-w-[200px] overflow-y-auto rounded-[10px] border border-cream/22 bg-ink p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
        >
          {styles.map((style) => {
            const on = picked.has(style.id);
            const locked = on && keepOne && picked.size === 1;
            return (
              <label
                key={style.id}
                title={locked ? "ტატუს ერთი სტილი მაინც უნდა ჰქონდეს" : undefined}
                className={`flex min-h-11 items-center gap-2.5 rounded-[8px] px-2.5 text-[15px] leading-5 text-cream ${
                  disabled || locked ? "cursor-default" : "cursor-pointer hover:bg-raised"
                }`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  disabled={disabled || locked}
                  onChange={() =>
                    onToggle(styles.filter((s) => (s.id === style.id ? !on : picked.has(s.id))).map((s) => s.id))
                  }
                  className="h-[18px] w-[18px] shrink-0 accent-gold disabled:opacity-60"
                />
                {style.name.ka}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * One tattoo in the grid: its photo, with its styles, its artist and whether
 * the home page features it, all changeable in place.
 */
function TattooCard({
  tattoo,
  styles,
  artists,
  reload,
  explain,
}: { tattoo: Tattoo } & Pick<PanelProps, "styles" | "artists" | "reload" | "explain">) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await reload();
    } catch (err) {
      setError(explain(err));
    }
    setBusy(false);
  }
  const change = (fields: { styles?: string[]; artist?: string; featured?: boolean }) =>
    run(() => api(`/tattoos/${tattoo.id}`, json("PATCH", fields)));
  // shown at once while the change is on its way, so a quick second click builds on the first
  const [pending, setPending] = useState<string[] | null>(null);
  const picked = new Set(pending ?? tattoo.styles.map((style) => style.id));

  return (
    <li className="flex flex-col gap-2.5 rounded-[14px] border border-cream/14 bg-ink p-2.5">
      <a
        href={tattoo.image.full}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="ფოტოს გახსნა სრული ზომით"
        className="relative block aspect-[3/4] overflow-hidden rounded-[10px] bg-surface"
      >
        <Thumb photo={tattoo.image} />
        {tattoo.featured && (
          <span className="absolute left-2 top-2 flex h-7 items-center gap-1.5 rounded-full bg-gold px-2.5 text-[12px] font-medium leading-none text-on-gold">
            <StarIcon className="h-3 w-3" />
            რჩეული
          </span>
        )}
      </a>
      <FeaturedCheck
        checked={tattoo.featured}
        disabled={busy}
        onChange={(featured) => void change({ featured })}
      />
      {tattoo.styles.length === 0 && <Notice kind="error">სტილი არ აქვს: აირჩიე ერთი მაინც.</Notice>}
      <StylePicker
        keepOne
        label="სტილები"
        styles={styles}
        picked={picked}
        disabled={busy}
        onToggle={(ids) => {
          setPending(ids);
          void change({ styles: ids }).finally(() => setPending(null));
        }}
      />
      <Select
        aria-label="არტისტი"
        disabled={busy}
        value={tattoo.artist?.id ?? ""}
        onChange={(e) => void change({ artist: e.target.value })}
      >
        <option value="">— არტისტის გარეშე —</option>
        {artists.map((artist) => (
          <option key={artist.id} value={artist.id}>
            {artist.nickname.ka}
          </option>
        ))}
      </Select>
      <ConfirmDelete disabled={busy} onConfirm={() => void run(() => api(`/tattoos/${tattoo.id}`, { method: "DELETE" }))} />
      {error && <Notice kind="error">{error}</Notice>}
    </li>
  );
}

/** The tick that puts a tattoo into the home page's "Featured projects". */
function FeaturedCheck({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-1 text-[14.5px] leading-5 text-cream">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-[18px] w-[18px] shrink-0 accent-gold disabled:opacity-60"
      />
      რჩეული (მთავარ გვერდზე)
    </label>
  );
}

/**
 * Tattoos: upload photos, tag each with one or more styles and an artist, pick the ones
 * the home page features, and manage the gallery. A tattoo is added once and
 * shows on both of the site's languages.
 */
export function TattoosPanel({ tattoos, styles, artists, reload, explain }: PanelProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [artist, setArtist] = useState("");
  const [featured, setFeatured] = useState(false);
  /** "2 / 5" while photos are going up */
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  /** which tattoos the grid shows: all, the featured, those attached to nobody, or one artist's */
  const [show, setShow] = useState("all");
  const picker = useRef<HTMLInputElement>(null);
  const photoHint = useId();

  // A choice whose option is no longer in its list (the style or the artist
  // was deleted meanwhile) counts as not made. The fields are given these
  // values, so they show what the form really holds, not their first option
  // standing in for a choice that is gone.
  const chosenStyles = styles.filter((s) => picked.includes(s.id)).map((s) => s.id);
  const chosenArtist = artists.some((a) => a.id === artist) ? artist : "";
  const filter =
    show === "all" || show === "featured" || show === "none" || artists.some((a) => a.id === show) ? show : "all";

  async function upload(event: FormEvent) {
    event.preventDefault();
    setError("");
    setDone("");
    if (chosenStyles.length === 0) {
      setError("აირჩიე ერთი სტილი მაინც.");
      return;
    }
    const { sent, left, problem } = await sendPicked(
      picker,
      files,
      async (file) => {
        const body = new FormData();
        body.set("photo", await shrinkPhoto(file));
        body.set("styles", JSON.stringify(chosenStyles));
        body.set("artist", chosenArtist);
        body.set("featured", String(featured));
        await api("/tattoos", form("POST", body));
      },
      explain,
      setProgress
    );
    setProgress("");
    setFiles(left);
    if (sent > 0) setDone(sent === 1 ? "ტატუ დაემატა." : `დაემატა ${sent} ტატუ.`);
    setError(problem);
    await reload();
  }

  const featuredCount = tattoos.filter((tattoo) => tattoo.featured).length;
  const shown = tattoos.filter((tattoo) => {
    if (filter === "all") return true;
    if (filter === "featured") return tattoo.featured;
    return filter === "none" ? !tattoo.artist : tattoo.artist?.id === filter;
  });

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardTitle>ტატუს დამატება</CardTitle>
        {styles.length === 0 ? (
          <Hint className="mt-2">
            ტატუს დასამატებლად ჯერ ერთი სტილი მაინც დაამატე „სტილები“ ჩანართში.
          </Hint>
        ) : (
          <form onSubmit={upload} className="mt-4 flex flex-col gap-4">
            {/* the hint stands beside the label, not in it: it is not part of the field's name */}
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
                ყველას ქვემოთ არჩეული სტილები და არტისტი მიენიჭება. ტატუ ერთხელ ემატება და საიტის ორივე
                ენაზე ჩანს.
              </Hint>
            </div>

            <div>
              <span className="field-label mb-2">
                სტილები * <span className="font-light text-muted">(ერთი ან რამდენიმე)</span>
              </span>
              <StylePicker styles={styles} picked={new Set(chosenStyles)} onToggle={setPicked} label="სტილები" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="field-label mb-2">არტისტი</span>
                <Select value={chosenArtist} onChange={(e) => setArtist(e.target.value)}>
                  <option value="">— არტისტის გარეშე —</option>
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nickname.ka}
                    </option>
                  ))}
                </Select>
              </label>
            </div>

            <FeaturedCheck checked={featured} onChange={setFeatured} />

            {/* one line per photo that did not go up */}
            {error && (
              <Notice kind="error">
                <span className="whitespace-pre-line">{error}</span>
              </Notice>
            )}
            {done && <Notice kind="ok">{done}</Notice>}

            <button type="submit" disabled={Boolean(progress)} className="btn btn-gold self-start disabled:opacity-60">
              {progress ? `იტვირთება ${progress}…` : files.length > 1 ? `${files.length} ფოტოს ატვირთვა` : "ატვირთვა"}
            </button>
          </form>
        )}
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>ტატუები</CardTitle>
          {tattoos.length > 0 && (
            <Select aria-label="რომელი ტატუები ჩანს" value={filter} onChange={(e) => setShow(e.target.value)} className="w-full sm:w-[240px]">
              <option value="all">ყველა ({tattoos.length})</option>
              <option value="featured">რჩეულები ({featuredCount})</option>
              <option value="none">არტისტის გარეშე</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nickname.ka}
                </option>
              ))}
            </Select>
          )}
        </div>

        {tattoos.length > 0 && (
          <Hint className="mt-2">
            „რჩეულად“ მონიშნული ტატუები მთავარი გვერდის „რჩეული პროექტები“ სექციაში ჩანს. ახლა
            მონიშნულია {featuredCount}
            {featuredCount === 0 ? " — სანამ ერთს მაინც არ მონიშნავ, ეს სექცია მთავარ გვერდზე არ გამოჩნდება." : "."}
          </Hint>
        )}

        {shown.length === 0 ? (
          <Hint className="mt-3">
            {tattoos.length === 0 ? "ტატუები ჯერ არ არის დამატებული." : "ამ ფილტრით ტატუ არ მოიძებნა."}
          </Hint>
        ) : (
          <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3.5">
            {shown.map((tattoo) => (
              <TattooCard
                key={tattoo.id}
                tattoo={tattoo}
                styles={styles}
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
