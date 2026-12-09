"use client";

import { useEffect, useRef, useState } from "react";
import { Group, Mesh, MeshStandardMaterial, SphereGeometry, type Material } from "three";
import type { FigureSex } from "@/lib/figure-sex";
import { PIERCING_ASPECT, PIERCING_FOV, WHOLE_BODY, eyeOf, frameOf, type Frame } from "@/lib/piercing-map";
import type { PiercingMark } from "@/lib/types";
import { BODY_HEIGHT, buildGlow, carryMark, loadBody, type BodyModel } from "../three/body";
import { GOLD, buildBar, markPoint, standFigure } from "../three/figure";
import { skinMaterial } from "../three/skin";
import { createStage, type Stage } from "../three/stage";

type Props = {
  /** the figure shown and marked: the man's or the woman's */
  figure: FigureSex;
  /** the piercing's marks on this figure so far: none, one or two */
  marks: PiercingMark[];
  /** a bar is drawn between two marks */
  bar: boolean;
  /** which mark the next press on the figure puts down (0 or 1) */
  active: number;
  /** the marks of the zone's other places on this figure, shown faintly, so a new one is not put on top of them */
  others: PiercingMark[];
  /** the piercing's marks on the other figure: they can be brought over to this one */
  twins: PiercingMark[];
  /**
   * A press put a mark down. `twin` is the same place on the other figure,
   * or null while that figure has not come yet.
   */
  onPlace: (mark: PiercingMark, twin: PiercingMark | null) => void;
  /** The other figure's marks, found on this one, are to be this one's. */
  onBring: (marks: PiercingMark[]) => void;
  /** the browser could not draw in 3D */
  onFail: () => void;
};

/** What the camera looks at; the figure's turn is not kept here: a drag changes it. */
type View = Pick<Frame, "height" | "aside" | "span" | "depth">;

/** The closest the camera goes in: this much of the figure, top to bottom (metres). */
const CLOSEST = 0.07;

/**
 * Ready views, the figure turned as each needs. They are the man's; the
 * woman's are as much smaller as she is. The ears are the figure's own left
 * and right; they are a little in front of its axis, so the camera looks that
 * much aside.
 */
const VIEWS: { label: string; yaw: number; view: View }[] = [
  { label: "მთელი სხეული", yaw: 0, view: { height: 0.92, aside: 0, span: WHOLE_BODY, depth: 0 } },
  { label: "ტანი", yaw: 0, view: { height: 1.25, aside: 0, span: 0.85, depth: 0.1 } },
  { label: "სახე", yaw: 0, view: { height: 1.645, aside: 0, span: 0.24, depth: 0.13 } },
  { label: "მარცხენა ყური", yaw: -Math.PI / 2, view: { height: 1.667, aside: -0.033, span: 0.12, depth: 0.08 } },
  { label: "მარჯვენა ყური", yaw: Math.PI / 2, view: { height: 1.667, aside: 0.033, span: 0.12, depth: 0.08 } },
  { label: "ზურგი", yaw: Math.PI, view: { height: 1.25, aside: 0, span: 0.85, depth: 0.1 } },
];
const sized = (view: View, size: number): View => ({
  height: view.height * size,
  aside: view.aside * size,
  span: view.span * size,
  depth: view.depth * size,
});

const OTHER: Record<FigureSex, FigureSex> = { male: "female", female: "male" };
/** "from the man's figure", "from the woman's figure" */
const FROM: Record<FigureSex, string> = { male: "კაცის ფიგურიდან", female: "ქალის ფიგურიდან" };

const round = (value: number) => Math.round(value * 1e5) / 1e5;
/** the zoom slider's 0–100, and how much of a figure is seen at each: even steps feel even */
const spanAt = (zoom: number, whole: number) => whole * (CLOSEST / whole) ** (zoom / 100);
const zoomAt = (span: number, whole: number) => (100 * Math.log(span / whole)) / Math.log(CLOSEST / whole);

const slider = "block w-full accent-[#f7d54a]";
const sliderLabel = "mb-1 block text-[13px] leading-5 text-muted";

/**
 * Where a piercing sits, set on one of the 3D figures of the site's piercing
 * map: the figure is turned by dragging, brought closer with the sliders
 * under it, and a press on its skin puts the active mark there. The mark
 * keeps the side it was put down from, which is the side the site shows it
 * from.
 *
 * A place is marked on the man and on the woman each by itself. So that it
 * need not be done twice, a mark put down here is found on the other figure
 * too (`onPlace`), and the other figure's marks can be brought over to this
 * one with a button.
 *
 * It is drawn with three.js, which is loaded only with this component.
 */
export function MarkPlacer({ figure, marks, bar, active, others, twins, onPlace, onBring, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onPlace, onBring, onFail });
  /** how tall the figure is against the man's: known once it has come */
  const [size, setSize] = useState(1);
  // the whole figure until it has come; then its own marks, or with none yet its zone's
  const [view, setView] = useState<View>(() => frameOf([]));
  const now = useRef({ marks, bar, active, others, view });
  const stageRef = useRef<Stage | null>(null);
  const redraw = useRef<(() => void) | null>(null);
  /** this figure and the other one, once each has come */
  const models = useRef<{ mine: BodyModel | null; other: BodyModel | null }>({ mine: null, other: null });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    handlers.current = { onPlace, onBring, onFail };
    now.current = { marks, bar, active, others, view };
    redraw.current?.();
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const stage = createStage(box, { eye: { ...eyeOf(frameOf([])), fov: PIERCING_FOV, aspect: PIERCING_ASPECT }, spin: false });
    if (!stage) {
      handlers.current.onFail();
      return;
    }
    stageRef.current = stage;
    stage.scene.add(buildGlow());

    const skin = skinMaterial();
    const gold = new MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.6, emissive: GOLD, emissiveIntensity: 0.2 });
    const lit = new MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.6, emissive: GOLD, emissiveIntensity: 0.95 });
    const faint = new MeshStandardMaterial({ color: "#8d8580", roughness: 0.6, transparent: true, opacity: 0.75 });
    const ball = new SphereGeometry(1, 20, 14);
    /** the marks as drawn: taken down and put up again whenever one changes */
    const pins = new Group();
    stage.pivot.add(pins);
    let shown: View | null = null;

    redraw.current = () => {
      const { marks: mine, bar: joined, active: next, others: theirs, view: at } = now.current;
      if (at !== shown) {
        shown = at;
        stage.lookFrom(eyeOf({ ...at, yaw: 0 }), true);
      }
      for (const part of [...pins.children] as Mesh[]) {
        pins.remove(part);
        if (part.geometry !== ball) part.geometry.dispose();
      }
      // a mark stays about as large on the screen however close the camera is
      const radius = Math.min(0.012, Math.max(0.0012, at.span * 0.012));
      const put = (mark: PiercingMark, wide: number, material: Material) => {
        const pin = new Mesh(ball, material);
        pin.position.copy(markPoint(mark, wide));
        pin.scale.setScalar(wide);
        pins.add(pin);
        return pin.position;
      };
      for (const mark of theirs) put(mark, radius * 0.75, faint);
      const ends = mine.map((mark, index) => put(mark, radius, index === next ? lit : gold));
      if (joined && ends.length === 2) pins.add(buildBar(ends[0], ends[1], radius * 0.42, gold));
      stage.draw();
    };

    stage.onTap = (hit) => {
      const { mine, other } = models.current;
      if (!hit || !mine) return;
      const at = stage.pivot.worldToLocal(hit.point.clone());
      // the side the figure shows the camera now
      const yaw = stage.pivot.rotation.y;
      const mark = { x: round(at.x), y: round(at.y), z: round(at.z), nx: round(-Math.sin(yaw)), ny: 0, nz: round(Math.cos(yaw)) };
      handlers.current.onPlace(mark, other ? carryMark(mark, mine, other) : null);
    };
    stage.onHover = (hit) => hit !== null;

    let gone = false;
    loadBody(figure).then(
      (model: BodyModel) => {
        if (gone) return;
        models.current.mine = model;
        stage.targets.push(...standFigure(stage, () => skin, model).solid);
        // it opens on the piercing's own marks; with none yet, on its zone's
        const tall = model.height / BODY_HEIGHT;
        const start = now.current;
        const first = frameOf(start.marks.length ? start.marks : start.others, undefined, tall);
        stage.pivot.rotation.y = first.yaw;
        setSize(tall);
        setView(first);
        setReady(models.current.other !== null);
      },
      () => {
        if (!gone) handlers.current.onFail();
      },
    );
    // the other figure is fetched too, unseen: a mark put down here is found on it
    loadBody(OTHER[figure]).then(
      (model: BodyModel) => {
        if (gone) return;
        models.current.other = model;
        setReady(models.current.mine !== null);
      },
      () => {
        // without it, marks are put on this figure only
      },
    );

    return () => {
      gone = true;
      redraw.current = null;
      stageRef.current = null;
      models.current = { mine: null, other: null };
      stage.dispose();
    };
  }, [figure]);

  const look = (yaw: number, to: View) => {
    setView(to);
    stageRef.current?.turnTo(yaw);
  };
  const whole = WHOLE_BODY * size;

  return (
    <div>
      <div role="group" aria-label="მზა ხედები" className="flex flex-wrap gap-2">
        {VIEWS.map(({ label, yaw, view: to }) => (
          <button
            key={label}
            type="button"
            onClick={() => look(yaw, sized(to, size))}
            className="h-9 rounded-full border border-cream/28 px-3.5 text-[13.5px] text-cream transition-colors hover:border-cream/60"
          >
            {label}
          </button>
        ))}
        {marks.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const frame = frameOf(marks, undefined, size);
              look(frame.yaw, frame);
            }}
            className="h-9 rounded-full border border-gold/60 px-3.5 text-[13.5px] text-gold transition-colors hover:border-gold"
          >
            წერტილებთან
          </button>
        )}
      </div>

      <div
        ref={host}
        role="img"
        aria-label="სხეულის 3D ფიგურა: დააჭირე კანს წერტილის დასასმელად"
        className="mt-2.5 h-[400px] overflow-hidden rounded-[12px] border border-cream/14 bg-surface sm:h-[520px]"
      />

      <div className="mt-3 grid gap-x-4 gap-y-2.5 sm:grid-cols-3">
        <label>
          <span className={sliderLabel}>მიახლოება</span>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={zoomAt(Math.min(view.span, whole), whole)}
            onChange={(event) => setView({ ...view, span: spanAt(Number(event.target.value), whole) })}
            className={slider}
          />
        </label>
        <label>
          <span className={sliderLabel}>ქვემოთ · ზემოთ</span>
          <input
            type="range"
            min={0}
            max={1.85 * size}
            step={0.002}
            value={view.height}
            onChange={(event) => setView({ ...view, height: Number(event.target.value) })}
            className={slider}
          />
        </label>
        <label>
          <span className={sliderLabel}>მარცხნივ · მარჯვნივ</span>
          <input
            type="range"
            min={-0.5}
            max={0.5}
            step={0.002}
            value={view.aside}
            onChange={(event) => setView({ ...view, aside: Number(event.target.value) })}
            className={slider}
          />
        </label>
      </div>

      {twins.length > 0 && (
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            const { mine, other } = models.current;
            if (!mine || !other) return;
            const brought = twins.map((mark) => carryMark(mark, other, mine));
            handlers.current.onBring(brought);
            const frame = frameOf(brought, undefined, size);
            look(frame.yaw, frame);
          }}
          className="mt-3 h-9 rounded-full border border-cream/28 px-3.5 text-[13.5px] text-cream transition-colors hover:border-cream/60 disabled:opacity-40"
        >
          წერტილების გადმოტანა {FROM[OTHER[figure]]}
        </button>
      )}
    </div>
  );
}
