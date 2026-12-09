"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { en } from "@/lib/i18n/dictionaries/en";
import { ka } from "@/lib/i18n/dictionaries/ka";
import { asPainLevel, painColors, painZones, type PainZoneId } from "@/lib/pain-map";
import type { SavedPainZone } from "@/lib/types";
import type { PanelProps } from "./AdminApp";
import { api, json } from "./api";
import { Card, CardTitle, ConfirmDelete, Hint, Notice, Select } from "./ui";

/** The 3D figure and three.js with it are fetched when this section is first opened. */
const BodyFigure = dynamic(() => import("../BodyFigure").then((module) => module.BodyFigure), {
  ssr: false,
  loading: () => <div aria-hidden className="h-full w-full animate-pulse bg-cream/[0.03]" />,
});

type Actions = Pick<PanelProps, "reload" | "explain">;

/** A zone as the section shows it: what was saved for it, or what the site starts with. */
type Zone = Omit<SavedPainZone, "key"> & { id: PainZoneId; /** something was saved for it */ saved: boolean };

/** Every zone of the figure: the site's own level and words, with what was saved over them. */
function zonesOf(saved: SavedPainZone[]): Zone[] {
  const changed = new Map(saved.map((zone) => [zone.key, zone]));
  return painZones.map((zone) => {
    const mine = changed.get(zone.id);
    return mine
      ? { id: zone.id, saved: true, level: asPainLevel(mine.level, zone.level), name: mine.name, text: mine.text }
      : {
          id: zone.id,
          saved: false,
          level: zone.level,
          name: { ka: ka.painMap.zones[zone.id].name, en: en.painMap.zones[zone.id].name },
          text: { ka: ka.painMap.zones[zone.id].text, en: en.painMap.zones[zone.id].text },
        };
  });
}

const input = "field h-[44px] w-full min-w-0 px-3.5";
const area = "field min-h-[92px] w-full resize-y px-3.5 py-2.5 text-[14.5px] leading-[21px]";
const label = "mb-1.5 block text-[13px] leading-5 text-muted";

/** One zone's level, names and texts, editable in place. */
function ZoneRow({
  zone,
  picked,
  onPick,
  reload,
  explain,
}: { zone: Zone; picked: boolean; onPick: () => void } & Actions) {
  const [level, setLevel] = useState<number>(zone.level);
  const [nameKa, setNameKa] = useState(zone.name.ka);
  const [nameEn, setNameEn] = useState(zone.name.en);
  const [textKa, setTextKa] = useState(zone.text.ka);
  const [textEn, setTextEn] = useState(zone.text.en);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const changed =
    level !== zone.level ||
    nameKa.trim() !== zone.name.ka ||
    nameEn.trim() !== zone.name.en ||
    textKa.trim() !== zone.text.ka ||
    textEn.trim() !== zone.text.en;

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

  return (
    <li
      id={`pain-zone-${zone.id}`}
      // the figure shows the zone that is being worked on
      onFocus={onPick}
      className={`scroll-mt-6 rounded-[14px] border bg-ink p-4 transition-colors sm:p-5 ${
        picked ? "border-gold/70" : "border-cream/14"
      }`}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run(() =>
            api(
              `/pain-zones/${zone.id}`,
              json("PUT", { level, name: { ka: nameKa, en: nameEn }, text: { ka: textKa, en: textEn } })
            )
          );
        }}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-end gap-2.5">
          <label className="min-w-0 flex-[1_1_150px]">
            <span className={label}>სახელი ქართულად *</span>
            <input required maxLength={40} value={nameKa} onChange={(e) => setNameKa(e.target.value)} className={input} />
          </label>
          <label className="min-w-0 flex-[1_1_150px]">
            <span className={label}>ინგლისურად *</span>
            <input required maxLength={40} value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={input} />
          </label>
          <label className="min-w-0 flex-[0_1_210px]">
            <span className={label}>
              <span
                aria-hidden
                className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-[-1px]"
                style={{ backgroundColor: painColors[asPainLevel(level)] }}
              />
              ტკივილის დონე
            </span>
            <Select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {ka.painMap.levels.map((words, index) => (
                <option key={words} value={index + 1}>
                  {index + 1} — {words}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="min-w-0">
            <span className={label}>ტექსტი ქართულად</span>
            <textarea maxLength={500} rows={3} value={textKa} onChange={(e) => setTextKa(e.target.value)} className={area} />
          </label>
          <label className="min-w-0">
            <span className={label}>ტექსტი ინგლისურად</span>
            <textarea maxLength={500} rows={3} value={textEn} onChange={(e) => setTextEn(e.target.value)} className={area} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="submit" disabled={busy || !changed} className="btn btn-outline btn-sm disabled:opacity-40">
            {busy ? "ინახება…" : "შენახვა"}
          </button>
          {zone.saved ? (
            <>
              <ConfirmDelete
                label="საწყისზე დაბრუნება"
                disabled={busy}
                onConfirm={() => void run(() => api(`/pain-zones/${zone.id}`, { method: "DELETE" }))}
              />
              <span className="text-[13px] font-light text-muted">შეცვლილია ადმინ პანელიდან.</span>
            </>
          ) : (
            <span className="text-[13px] font-light text-muted">საიტის საწყისი მნიშვნელობაა.</span>
          )}
        </div>
      </form>
      {error && (
        <div className="mt-2.5">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
    </li>
  );
}

/**
 * The tattoo pain map: the level, the name and the text of each part of the
 * figure, in both languages. The parts themselves are the figure's shape, so
 * there is always the same list of them; each opens with what the site shows
 * now, and what is saved here goes over it on the pain map, in the try-on and
 * in the booking form's placement picker.
 */
export function PainPanel({ painZones: saved, reload, explain }: PanelProps) {
  const zones = zonesOf(saved);
  const [picked, setPicked] = useState<PainZoneId | null>(null);
  const [failed, setFailed] = useState(false);
  const levels = Object.fromEntries(zones.map((zone) => [zone.id, asPainLevel(zone.level)]));

  return (
    <Card>
      <CardTitle>ტკივილის რუკა</CardTitle>
      <Hint className="mt-1.5">
        აქ ივსება საიტის ტკივილის 3D რუკა: სხეულის თითოეული ნაწილის ტკივილის დონე (1 — მსუბუქი, 5 — ძალიან
        ძლიერი), სახელი და ტექსტი ორივე ენაზე. დონის მიხედვით იცვლება ნაწილის ფერი ფიგურაზე. დააჭირე ფიგურაზე
        სხეულის ნაწილს და მისი ველები გამოჩნდება; ნაწილების სია ფიგურის ფორმაა, ამიტომ ახალი არ ემატება და არც
        იშლება. იგივე სახელები ჩანს ჯავშნის ფორმაში და ტატუს მოზომებაში.
      </Hint>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-[14px] border border-cream/14 bg-ink lg:sticky lg:top-5">
          <div className="h-[380px] lg:h-[520px]">
            {failed ? (
              <p className="flex h-full items-center justify-center px-6 text-center text-[14.5px] font-light leading-[21px] text-muted">
                ამ ბრაუზერმა 3D ფიგურა ვერ დახატა. ველები მის გარეშეც მუშაობს.
              </p>
            ) : (
              <BodyFigure
                tint="pain"
                levels={levels}
                selected={picked}
                onSelect={(zone) => {
                  setPicked(zone);
                  document.getElementById(`pain-zone-${zone}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
                }}
                onFail={() => setFailed(true)}
                label="სხეულის 3D ფიგურა, ტკივილის დონის ფერებით"
              />
            )}
          </div>
          <p className="border-t border-cream/12 px-4 py-3 text-[13px] font-light text-muted">
            აქ შენახული დონეები ჩანს. გადაათრიე დასატრიალებლად.
          </p>
        </div>

        <ul className="flex min-w-0 flex-col gap-3.5">
          {/* the key includes the values, so a row starts afresh once its change is saved */}
          {zones.map((zone) => (
            <ZoneRow
              key={`${zone.id}:${zone.saved}:${zone.level}:${zone.name.ka}:${zone.name.en}:${zone.text.ka}:${zone.text.en}`}
              zone={zone}
              picked={picked === zone.id}
              onPick={() => setPicked(zone.id)}
              reload={reload}
              explain={explain}
            />
          ))}
        </ul>
      </div>
    </Card>
  );
}
