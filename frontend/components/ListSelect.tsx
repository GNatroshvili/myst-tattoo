"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CheckIcon, ChevronDownIcon } from "./ui/Icons";

/** A row of the list: what is chosen with it and what it shows. */
export type ListOption = {
  value: string;
  label: string;
  /** the heading the row is listed under; the rows of one heading follow one another */
  group?: string;
  /** a colour shown before the label (on the pain map, the level's) */
  dot?: string;
};

type Props = {
  /** id of the control, which a `<label htmlFor>` points at */
  id: string;
  /** id of the element that names the control (its label) */
  labelId?: string;
  /** the control's name, where no element on the page names it */
  label?: string;
  /** name the chosen value is submitted under; left out where the control is not part of a form */
  name?: string;
  value: string;
  /** the rows; a plain word is a row that shows what it chooses */
  options: readonly (string | ListOption)[];
  onChange: (value: string) => void;
  /** shown in the field while nothing is chosen: `value` is none of the rows' */
  placeholder?: string;
  /** a long list: the open panel is taller */
  long?: boolean;
};

/**
 * A drop-down drawn by the site instead of the browser, so the open list looks
 * like the rest of the form on every device: a dark panel under the field, the
 * highlighted row raised, the chosen one in gold with a tick.
 *
 * It behaves like a native one. The mouse or a tap opens it and picks a row;
 * on the keyboard, the arrows, Home and End move, Enter or Space picks, Escape
 * closes; clicking elsewhere or tabbing away closes it too.
 *
 * The booking form chooses the service with it; the pain map and the piercing
 * map choose the place on a narrow screen, where its rows may carry a colour
 * and stand under headings.
 */
export function ListSelect({ id, labelId, label, name, value, options, onChange, placeholder, long = false }: Props) {
  const [open, setOpen] = useState(false);
  /** position of the highlighted row while the list is open */
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const rows: ListOption[] = options.map((option) => (typeof option === "string" ? { value: option, label: option } : option));
  const chosen = rows.find((row) => row.value === value);
  const shown = chosen?.label ?? placeholder ?? value;
  /** the rows as they are listed: under their headings, in the order given */
  const sections: { heading?: string; from: number; rows: ListOption[] }[] = [];
  rows.forEach((row, index) => {
    const last = sections.at(-1);
    if (last && last.heading === row.group) last.rows.push(row);
    else sections.push({ heading: row.group, from: index, rows: [row] });
  });

  // a press anywhere outside closes the list
  useEffect(() => {
    if (!open) return;
    const onPress = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPress);
    return () => document.removeEventListener("pointerdown", onPress);
  }, [open]);

  // keep the highlighted row in view when the list is long enough to scroll
  useEffect(() => {
    if (!open) return;
    // the first row brings its heading with it
    if (active === 0 && list.current) list.current.scrollTop = 0;
    else document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  function show() {
    setActive(Math.max(0, rows.findIndex((row) => row.value === value)));
    setOpen(true);
  }

  function pick(index: number) {
    onChange(rows[index].value);
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = rows.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        setActive((at) => Math.min(at + 1, last));
        break;
      case "ArrowUp":
        setActive((at) => Math.max(at - 1, 0));
        break;
      case "Home":
        setActive(0);
        break;
      case "End":
        setActive(last);
        break;
      case "Enter":
      case " ":
        pick(active);
        break;
      case "Escape":
        setOpen(false);
        break;
      default:
        return; // Tab and the rest behave as usual (leaving closes the list)
    }
    event.preventDefault();
  }

  const dot = (colour: string) => (
    <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colour }} />
  );

  const item = (row: ListOption, index: number) => {
    const on = row === chosen;
    return (
      <li
        key={row.value}
        id={optionId(index)}
        role="option"
        aria-selected={on}
        // the press must not take focus from the field, or the list would close before the click
        onPointerDown={(event) => event.preventDefault()}
        onPointerEnter={() => setActive(index)}
        onClick={() => pick(index)}
        className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-[15px] leading-5 transition-colors ${
          index === active ? "bg-raised" : ""
        } ${on ? "text-gold" : "text-cream"}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {row.dot && dot(row.dot)}
          {row.label}
        </span>
        {on && <CheckIcon className="h-3.5 w-3.5 shrink-0" />}
      </li>
    );
  };

  return (
    <div ref={root} className="relative">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelId ? `${labelId} ${id}` : undefined}
        aria-label={labelId ? undefined : chosen && label ? `${label}: ${chosen.label}` : label}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`field flex h-[46px] items-center justify-between gap-3 pl-3.5 pr-4 text-left ${
          open ? "border-cream/45" : ""
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {chosen?.dot && dot(chosen.dot)}
          <span className="truncate">{shown}</span>
        </span>
        <ChevronDownIcon
          className={`h-2 w-[11px] shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          aria-label={labelId ? undefined : label}
          className={`absolute left-0 right-0 top-[calc(100%+6px)] z-20 overflow-auto overscroll-contain rounded-[10px] border border-cream/22 bg-surface p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.6)] ${
            long ? "max-h-[min(352px,56dvh)]" : "max-h-[264px]"
          }`}
        >
          {sections.map((section) => {
            const items = section.rows.map((row, at) => item(row, section.from + at));
            if (!section.heading) return items;
            const headingId = `${id}-group-${section.from}`;
            return (
              <li key={headingId} role="presentation">
                <p id={headingId} className="caps label-caps px-3 pb-1.5 pt-3">
                  {section.heading}
                </p>
                <ul role="group" aria-labelledby={headingId}>
                  {items}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
