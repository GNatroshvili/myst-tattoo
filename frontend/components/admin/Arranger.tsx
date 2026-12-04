"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Photo } from "@/lib/types";
import { GripIcon, PersonIcon } from "../ui/Icons";
import { api, json } from "./api";
import { Card, CardTitle, Hint, Notice, Thumb } from "./ui";

/** One thing to put in order: a photo (or none) and a line or two about it. */
export type ArrangeItem = { id: string; photo: Photo | null; label: string; note?: string };

/** Moves the item at `from` to `to`; the others close up around it. */
function moved(ids: string[], from: number, to: number) {
  const next = [...ids];
  const [id] = next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}

/** How near the window's top or bottom edge a drag starts scrolling it, in px. */
const EDGE = 80;

/**
 * The number box over a tile: the place it stands at, from 1. Typing another
 * number and pressing Enter (or leaving the box) moves it there.
 */
function PositionBox({ at, count, onMove }: { at: number; count: number; onMove: (to: number) => void }) {
  const [text, setText] = useState(String(at + 1));
  const commit = () => {
    const n = Number.parseInt(text, 10);
    if (Number.isNaN(n)) return setText(String(at + 1));
    const to = Math.min(Math.max(n, 1), count) - 1;
    if (to === at) setText(String(at + 1));
    else onMove(to);
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={count}
      value={text}
      aria-label={`პოზიცია (1–${count})`}
      title="ჩაწერე ნომერი და დააჭირე Enter"
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
      className="field h-9 w-[62px] shrink-0 px-2 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    />
  );
}

/**
 * The order of artists, tattoos or piercings on the site, set in the admin
 * panel: "Change the order" opens every one of them as small tiles, first to
 * last. A tile is dragged to its new place (with the mouse anywhere on it; on
 * a touch screen by its handle), or given a number in its box. Nothing is
 * saved until "Save the order", which sends the whole list (`path`, as the
 * backend's `PUT …/order` expects it).
 */
export function Arranger({
  title,
  hint,
  items,
  path,
  reload,
  explain,
}: {
  title: string;
  hint: string;
  /** every one of them, in the order the site shows them now */
  items: ArrangeItem[];
  path: string;
  reload: () => Promise<void>;
  explain: (err: unknown) => string;
}) {
  /** the order being made: null while the card is closed */
  const [order, setOrder] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  /** the tile being dragged, and where the pointer took it up */
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const dragging = drag?.id ?? null;
  /** the tile the dragged one would take the place of if let go now */
  const [over, setOver] = useState<string | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });

  const byId = new Map(items.map((item) => [item.id, item]));
  // something added or deleted since the card was opened: it joins (new ones first) or leaves the list
  const ids = order
    ? [...items.filter((item) => !order.includes(item.id)).map((item) => item.id), ...order.filter((id) => byId.has(id))]
    : [];
  const changed = order !== null && ids.some((id, i) => id !== items[i]?.id);

  // While a tile is dragged: follow the pointer, scroll near the window's
  // edges, and find the tile under it. Listened for on the window, so the
  // drag goes on wherever the pointer goes.
  useEffect(() => {
    if (!dragging) return;
    let frame = 0;
    const tileAt = (x: number, y: number) =>
      document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-arrange-id]")?.dataset.arrangeId ?? null;
    const scroll = () => {
      const { y } = pointer.current;
      const by = y < EDGE ? -Math.ceil((EDGE - y) / 6) : y > window.innerHeight - EDGE ? Math.ceil((y - window.innerHeight + EDGE) / 6) : 0;
      if (by !== 0) {
        window.scrollBy(0, by);
        setOver(tileAt(pointer.current.x, pointer.current.y));
      }
      frame = requestAnimationFrame(scroll);
    };
    const move = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
      if (ghost.current) ghost.current.style.transform = `translate(${event.clientX + 14}px, ${event.clientY + 14}px)`;
      setOver(tileAt(event.clientX, event.clientY));
    };
    const drop = () => {
      setOrder((current) => {
        const list = current ?? [];
        const target = tileAt(pointer.current.x, pointer.current.y);
        const from = list.indexOf(dragging);
        const to = target ? list.indexOf(target) : -1;
        return from >= 0 && to >= 0 && from !== to ? moved(list, from, to) : list;
      });
      setDrag(null);
      setOver(null);
    };
    const cancel = () => {
      setDrag(null);
      setOver(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape);
    frame = requestAnimationFrame(scroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape);
    };
  }, [dragging]);

  function startDrag(event: ReactPointerEvent<HTMLElement>, id: string) {
    if (busy || event.button !== 0) return;
    const target = event.target as HTMLElement;
    // the number box is for typing; on a touch screen only the handle drags, so the page still scrolls
    if (target.closest("input")) return;
    if (event.pointerType !== "mouse" && !target.closest("[data-arrange-handle]")) return;
    event.preventDefault();
    // a touch keeps sending its moves to where it began: let them go to the window
    if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
    pointer.current = { x: event.clientX, y: event.clientY };
    setOrder(ids);
    setDrag({ id, x: event.clientX, y: event.clientY });
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      await api(path, json("PUT", { ids }));
      await reload();
      setOrder(null);
      setDone("რიგი შენახულია: საიტზე ახლა ამ თანმიმდევრობით ჩანს.");
    } catch (err) {
      setError(explain(err));
      // the list may have changed elsewhere: show what the backend has now
      await reload();
    }
    setBusy(false);
  }

  const dragged = dragging ? byId.get(dragging) : null;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>{title}</CardTitle>
        {order === null && items.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setDone("");
              setError("");
              setOrder(items.map((item) => item.id));
            }}
            className="btn btn-outline btn-sm"
          >
            რიგის შეცვლა
          </button>
        )}
      </div>
      <Hint className="mt-1.5">{hint}</Hint>

      {done && order === null && (
        <div className="mt-3">
          <Notice kind="ok">{done}</Notice>
        </div>
      )}

      {order !== null && (
        <>
          <Hint className="mt-3">
            გადაათრიე ფოტო ახალ ადგილზე (ტელეფონზე — ⠿ სახელურით), ან ჩაწერე ნომერი მის ველში და დააჭირე
            Enter. 1 — პირველია. ბოლოს დააჭირე „რიგის შენახვა“.
          </Hint>
          <ol className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3">
            {ids.map((id, i) => {
              const item = byId.get(id);
              if (!item) return null;
              const isDragged = dragging === id;
              const isTarget = dragging !== null && over === id && !isDragged;
              return (
                <li
                  key={id}
                  data-arrange-id={id}
                  onPointerDown={(e) => startDrag(e, id)}
                  className={`flex select-none flex-col gap-2 rounded-[12px] border bg-ink p-2 transition-colors ${
                    isTarget ? "border-gold" : "border-cream/14"
                  } ${isDragged ? "opacity-40" : ""} ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <PositionBox
                      key={`${id}:${i}`}
                      at={i}
                      count={ids.length}
                      onMove={(to) => setOrder(moved(ids, i, to))}
                    />
                    <span
                      data-arrange-handle
                      aria-hidden="true"
                      className="flex h-9 w-9 touch-none items-center justify-center rounded-[8px] text-muted hover:text-gold"
                    >
                      <GripIcon className="h-5 w-5" />
                    </span>
                  </div>
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[8px] bg-surface">
                    {item.photo ? (
                      <Thumb photo={item.photo} />
                    ) : (
                      <span className="flex h-full items-center justify-center">
                        <PersonIcon className="h-8 w-8 text-rose" />
                      </span>
                    )}
                    {isTarget && (
                      <span className="absolute inset-x-0 bottom-0 bg-gold py-1 text-center text-[12.5px] font-medium text-on-gold">
                        აქ
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-2 text-[13.5px] leading-[18px] text-cream">{item.label}</p>
                  {item.note && <p className="-mt-1.5 truncate text-[12.5px] leading-4 text-muted">{item.note}</p>}
                </li>
              );
            })}
          </ol>

          {error && (
            <div className="mt-4">
              <Notice kind="error">{error}</Notice>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={busy || !changed} onClick={() => void save()} className="btn btn-gold disabled:opacity-60">
              {busy ? "ინახება…" : "რიგის შენახვა"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOrder(null);
                setError("");
              }}
              className="btn btn-outline disabled:opacity-60"
            >
              გაუქმება
            </button>
          </div>
        </>
      )}

      {/* a small copy of the dragged photo, under the pointer */}
      {dragged && drag && (
        <div
          ref={ghost}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-50 h-[84px] w-[63px] overflow-hidden rounded-[8px] border border-gold bg-surface shadow-[0_10px_28px_rgba(0,0,0,0.6)]"
          style={{ transform: `translate(${drag.x + 14}px, ${drag.y + 14}px)` }}
        >
          {dragged.photo && <Thumb photo={dragged.photo} />}
        </div>
      )}
    </Card>
  );
}
