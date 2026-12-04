"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "../ui/Icons";

/** One choice; choices with the same `group` are listed under that heading. */
export type CheckOption = { id: string; label: string; group?: string };

/**
 * A drop-down with a tick box for each choice, for picking several (a
 * tattoo's styles, the places a piercing sits in). Closed, it shows the
 * picked ones. `onToggle` gets the ids that would be picked after the click,
 * in the order of the choices. With `keepOne`, the last picked choice cannot
 * be unticked; `keepOneTitle` says why.
 */
export function CheckPicker({
  options,
  picked,
  onToggle,
  disabled,
  keepOne,
  keepOneTitle,
  label,
  placeholder,
}: {
  options: CheckOption[];
  picked: ReadonlySet<string>;
  onToggle: (ids: string[]) => void;
  disabled?: boolean;
  keepOne?: boolean;
  keepOneTitle?: string;
  /** what the field is, for screen readers */
  label: string;
  /** shown while nothing is picked */
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useId();
  const names = options.filter((o) => picked.has(o.id)).map((o) => o.label);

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

  // the choices in runs of one group each, in their own order
  const groups: { name?: string; options: CheckOption[] }[] = [];
  for (const option of options) {
    const last = groups.at(-1);
    if (last && last.name === option.group) last.options.push(option);
    else groups.push({ name: option.group, options: [option] });
  }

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
        <span className={names.length ? "" : "text-faint"}>{names.length ? names.join(", ") : placeholder}</span>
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
          {groups.map((group, g) => (
            <div key={`${group.name ?? ""}:${g}`} role={group.name ? "group" : undefined} aria-label={group.name}>
              {group.name && (
                <p aria-hidden="true" className="px-2.5 pb-1 pt-2 text-[12.5px] font-medium uppercase leading-4 tracking-[1px] text-muted">
                  {group.name}
                </p>
              )}
              {group.options.map((option) => {
                const on = picked.has(option.id);
                const locked = on && keepOne && picked.size === 1;
                return (
                  <label
                    key={option.id}
                    title={locked ? keepOneTitle : undefined}
                    className={`flex min-h-11 items-center gap-2.5 rounded-[8px] px-2.5 text-[15px] leading-5 text-cream ${
                      disabled || locked ? "cursor-default" : "cursor-pointer hover:bg-raised"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={disabled || locked}
                      onChange={() =>
                        onToggle(options.filter((o) => (o.id === option.id ? !on : picked.has(o.id))).map((o) => o.id))
                      }
                      className="h-[18px] w-[18px] shrink-0 accent-gold disabled:opacity-60"
                    />
                    {option.label}
                  </label>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
