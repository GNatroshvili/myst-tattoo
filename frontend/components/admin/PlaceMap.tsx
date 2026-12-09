"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { figureSexes, type FigureSex } from "@/lib/figure-sex";
import { ka } from "@/lib/i18n/dictionaries/ka";
import type { FigureMarks, PiercingMark, PiercingPlaceMap } from "@/lib/types";
import { Hint, Notice, Select } from "./ui";

/** The 3D figure and three.js with it are fetched when a place's map is first opened. */
const MarkPlacer = dynamic(() => import("./MarkPlacer").then((module) => module.MarkPlacer), {
  ssr: false,
  loading: () => <div aria-hidden className="h-[400px] animate-pulse rounded-[12px] bg-cream/[0.04] sm:h-[520px]" />,
});

/** A place's part on the piercing map as it is being filled in. */
export type MapDraft = {
  healingKa: string;
  healingEn: string;
  textKa: string;
  textEn: string;
  level: number;
  /** the place's marks on each of the two figures */
  marks: FigureMarks;
  bar: boolean;
};

const twoEnds = (marks: FigureMarks) => marks.male.length === 2 || marks.female.length === 2;

export const draftOf = (map: PiercingPlaceMap): MapDraft => ({
  healingKa: map.healing.ka,
  healingEn: map.healing.en,
  textKa: map.text.ka,
  textEn: map.text.en,
  level: map.level,
  marks: { male: map.marks.male, female: map.marks.female },
  bar: map.bar,
});

/** The draft as the backend takes it. */
export const mapOf = (draft: MapDraft) => ({
  healing: { ka: draft.healingKa.trim(), en: draft.healingEn.trim() },
  text: { ka: draft.textKa.trim(), en: draft.textEn.trim() },
  level: draft.level,
  marks: draft.marks,
  bar: draft.bar && twoEnds(draft.marks),
});

/** Whether the draft is what is saved already. */
export function sameMap(draft: MapDraft, saved: PiercingPlaceMap) {
  const mine = mapOf(draft);
  return (
    mine.healing.ka === saved.healing.ka &&
    mine.healing.en === saved.healing.en &&
    mine.text.ka === saved.text.ka &&
    mine.text.en === saved.text.en &&
    mine.level === saved.level &&
    mine.bar === saved.bar &&
    figureSexes.every((figure) => JSON.stringify(mine.marks[figure]) === JSON.stringify(saved.marks[figure]))
  );
}

const OTHER: Record<FigureSex, FigureSex> = { male: "female", female: "male" };
const FIGURE: Record<FigureSex, string> = { male: "კაცი", female: "ქალი" };
/** "on the man's figure", "on the woman's figure" */
const ON: Record<FigureSex, string> = { male: "კაცის ფიგურაზე", female: "ქალის ფიგურაზე" };

/** A piercing has one end or two. */
const ENDS = [0, 1];

const input = "field h-[42px] w-full min-w-0 px-3.5 text-[14.5px]";
const label = "mb-1.5 block text-[13px] leading-5 text-muted";

type Props = {
  draft: MapDraft;
  onChange: (draft: MapDraft) => void;
  /** the marks of the zone's other places on each figure, shown faintly on it */
  others: FigureMarks;
  /** the place's name, for the fields' names */
  name: string;
};

/**
 * A place's part on the site's piercing map: where it sits on the 3D figures
 * (one point, or two for a bar or a pair), how long it heals, how much it
 * hurts and a few words about it. It is saved with the rest of the place.
 *
 * The site has two figures, the man and the woman, and the place is marked on
 * each: the buttons over the figure choose which one is shown and marked. A
 * point put on one figure for the first time is put in the same place on the
 * other too, where it can then be moved by hand.
 */
export function PlaceMap({ draft, onChange, others, name }: Props) {
  /** the figure shown and marked */
  const [figure, setFigure] = useState<FigureSex>("male");
  /** which point the next press on the figure puts down */
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  const marks = draft.marks[figure];
  const other = OTHER[figure];
  // a second point can be chosen only once there is a first
  const next = Math.min(active, marks.length);

  function place(mark: PiercingMark, twin: PiercingMark | null) {
    const placed = [...marks];
    placed[next] = mark;
    const theirs = draft.marks[other];
    // the other figure gets the point too, unless it has one there already
    const carried = twin && theirs.length === next ? [...theirs, twin] : theirs;
    onChange({ ...draft, marks: { ...draft.marks, [figure]: placed, [other]: carried } });
  }

  function remove(index: number) {
    const left = { ...draft.marks, [figure]: marks.filter((_, at) => at !== index) };
    onChange({ ...draft, marks: left, bar: draft.bar && twoEnds(left) });
    setActive(Math.min(left[figure].length, 1));
  }

  return (
    <div className="mt-1 rounded-[12px] border border-cream/14 bg-surface/60 p-3.5 sm:p-4">
      <p className="field-label">პირსინგის რუკა</p>
      <Hint className="mt-1">
        აქ ირჩევ, სად ჩანს ეს პირსინგი საიტის 3D ფიგურებზე. საიტზე ორი ფიგურაა, კაცი და ქალი, და წერტილი თითოეულზე
        ცალკე ისმება: ქვემოთ აირჩიე ფიგურა, მოატრიალე თითით ან მაუსით, აირჩიე მზა ხედი და მიაახლოვე, შემდეგ დააჭირე
        კანს ზუსტად იმ ადგილას, სადაც პირსინგი კეთდება. ხელახლა დაჭერა წერტილს გადაიტანს. როცა წერტილს ერთ ფიგურაზე
        პირველად სვამ, ის მეორე ფიგურაზეც იმავე ადგილას დაისმება; გადართე მეორეზე, ნახე და საჭიროებისას შეასწორე.
        ნაცრისფერი წერტილები ამ ზონის სხვა პირსინგებია. ცვლილება საიტზე „შენახვის“ შემდეგ ჩანს.
      </Hint>

      <div role="group" aria-label={`${name}: ფიგურა`} className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="text-[13px] leading-5 text-muted">ფიგურა:</span>
        {figureSexes.map((one) => {
          const count = draft.marks[one].length;
          return (
            <button
              key={one}
              type="button"
              aria-pressed={one === figure}
              onClick={() => {
                setFigure(one);
                setActive(0);
              }}
              className={`flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13.5px] transition-colors ${
                one === figure ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
              }`}
            >
              <span aria-hidden className={`h-2 w-2 rounded-full ${count ? "bg-gold" : "border border-cream/40"}`} />
              {FIGURE[one]} · {count ? `${count} წერტილი` : "წერტილი არ არის"}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid gap-x-5 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <div className="min-w-0">
          {failed ? (
            <Notice kind="error">ამ ბრაუზერმა 3D ფიგურა ვერ დახატა. სცადე სხვა ბრაუზერი ან კომპიუტერი.</Notice>
          ) : (
            <MarkPlacer
              // each figure is its own stage
              key={figure}
              figure={figure}
              marks={marks}
              bar={draft.bar}
              active={next}
              others={others[figure]}
              twins={draft.marks[other]}
              onPlace={place}
              onBring={(brought) => {
                const all = { ...draft.marks, [figure]: brought };
                onChange({ ...draft, marks: all, bar: draft.bar && twoEnds(all) });
              }}
              onFail={() => setFailed(true)}
            />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <div role="group" aria-label={`${name}: წერტილები ${ON[figure]}`}>
            <span className={label}>წერტილები {ON[figure]}</span>
            <ul className="flex flex-col gap-2">
              {ENDS.map((index) => {
                const set = index < marks.length;
                // the second point waits for the first
                if (index > marks.length) return null;
                return (
                  <li key={index} className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={next === index}
                      onClick={() => setActive(index)}
                      className={`flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] border px-3 text-left text-[14px] transition-colors ${
                        next === index ? "border-gold text-gold" : "border-cream/24 text-cream hover:border-cream/50"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${set ? "bg-gold" : "border border-cream/40"}`}
                      />
                      <span className="truncate">
                        წერტილი {index + 1}: {set ? "დასმულია" : index === 0 ? "დააჭირე ფიგურას" : "დაამატე (არასავალდებულო)"}
                      </span>
                    </button>
                    {set && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        aria-label={`წერტილი ${index + 1}-ის მოხსნა`}
                        className="h-10 shrink-0 rounded-[10px] border border-[#e0707a]/45 px-3 text-[13.5px] text-[#f5b3b9] transition-colors hover:border-[#e0707a]"
                      >
                        მოხსნა
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <Hint className="mt-2">
              {marks.length === 0
                ? `სანამ ${ON[figure]} წერტილი არ დაისმება, ეს ადგილი რუკაზე ამ ფიგურასთან არ ჩანს (ფასების სიაში რჩება).`
                : "მეორე წერტილი საჭიროა, როცა პირსინგს ორი ბოლო აქვს (ინდასტრიალი, სერფისი) ან ორივე მხარეს კეთდება."}
            </Hint>
            {marks.length === 2 && (
              <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 text-[14px] leading-5 text-cream">
                <input
                  type="checkbox"
                  checked={draft.bar}
                  onChange={(event) => onChange({ ...draft, bar: event.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-[#f7d54a]"
                />
                ორი წერტილი ერთი სამკაულის ბოლოებია: მათ შორის ღერო დაიხატოს (ორივე ფიგურაზე)
              </label>
            )}
          </div>

          <label>
            <span className={label}>ტკივილის დონე</span>
            <Select
              value={draft.level}
              onChange={(event) => onChange({ ...draft, level: Number(event.target.value) })}
            >
              {ka.painMap.levels.map((words, index) => (
                <option key={words} value={index + 1}>
                  {index + 1} — {words}
                </option>
              ))}
            </Select>
          </label>

          <div className="grid grid-cols-2 items-end gap-2.5">
            <label className="min-w-0">
              <span className={label}>შეხორცების დრო</span>
              <input
                maxLength={60}
                value={draft.healingKa}
                onChange={(event) => onChange({ ...draft, healingKa: event.target.value })}
                placeholder="6–8 კვირა"
                className={input}
              />
            </label>
            <label className="min-w-0">
              <span className={label}>ინგლისურად</span>
              <input
                maxLength={60}
                value={draft.healingEn}
                onChange={(event) => onChange({ ...draft, healingEn: event.target.value })}
                placeholder="6–8 weeks"
                className={input}
              />
            </label>
          </div>

          <label>
            <span className={label}>ტექსტი ქართულად</span>
            <textarea
              maxLength={500}
              rows={4}
              value={draft.textKa}
              onChange={(event) => onChange({ ...draft, textKa: event.target.value })}
              placeholder="ორი-სამი წინადადება ამ პირსინგზე"
              className="field min-h-[96px] w-full resize-y px-3.5 py-2.5 text-[14.5px] leading-[21px]"
            />
          </label>
          <label>
            <span className={label}>ტექსტი ინგლისურად</span>
            <textarea
              maxLength={500}
              rows={4}
              value={draft.textEn}
              onChange={(event) => onChange({ ...draft, textEn: event.target.value })}
              placeholder="A few words about this piercing"
              className="field min-h-[96px] w-full resize-y px-3.5 py-2.5 text-[14.5px] leading-[21px]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
