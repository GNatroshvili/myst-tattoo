"use client";

import { useEffect, useRef, useState } from "react";
import { DoubleSide, Group, Mesh, MeshStandardMaterial, SphereGeometry, type Material } from "three";
import { PIERCING_ASPECT, PIERCING_FOV, WHOLE_BODY, eyeOf, frameOf, type Frame } from "@/lib/piercing-map";
import type { PiercingMark } from "@/lib/types";
import { buildGlow, loadBody, type BodyModel } from "../three/body";
import { GOLD, buildBar, markPoint, standFigure } from "../three/figure";
import { createStage, type Stage } from "../three/stage";

type Props = {
  /** the piercing's marks so far: none, one or two */
  marks: PiercingMark[];
  /** a bar is drawn between two marks */
  bar: boolean;
  /** which mark the next press on the figure puts down (0 or 1) */
  active: number;
  /** the marks of the zone's other places, shown faintly, so a new one is not put on top of them */
  others: PiercingMark[];
  onPlace: (mark: PiercingMark) => void;
  /** the browser could not draw in 3D */
  onFail: () => void;
};

/** What the camera looks at; the figure's turn is not kept here: a drag changes it. */
type View = Pick<Frame, "height" | "aside" | "span" | "depth">;

/** The closest the camera goes in: this much of the figure, top to bottom (metres). */
const CLOSEST = 0.07;

/** Ready views, the figure turned as each needs. The ears are the figure's own left and right. */
const VIEWS: { label: string; yaw: number; view: View }[] = [
  { label: "მთელი სხეული", yaw: 0, view: { height: 0.92, aside: 0, span: WHOLE_BODY, depth: 0 } },
  { label: "ტანი", yaw: 0, view: { height: 1.25, aside: 0, span: 0.85, depth: 0.1 } },
  { label: "სახე", yaw: 0, view: { height: 1.662, aside: 0, span: 0.24, depth: 0.08 } },
  { label: "მარცხენა ყური", yaw: -Math.PI / 2, view: { height: 1.673, aside: 0.02, span: 0.12, depth: 0.08 } },
  { label: "მარჯვენა ყური", yaw: Math.PI / 2, view: { height: 1.673, aside: -0.02, span: 0.12, depth: 0.08 } },
  { label: "ზურგი", yaw: Math.PI, view: { height: 1.25, aside: 0, span: 0.85, depth: 0.1 } },
];

const round = (value: number) => Math.round(value * 1e5) / 1e5;
/** the zoom slider's 0–100, and how much of the figure is seen at each: even steps feel even */
const spanAt = (zoom: number) => WHOLE_BODY * (CLOSEST / WHOLE_BODY) ** (zoom / 100);
const zoomAt = (span: number) => (100 * Math.log(span / WHOLE_BODY)) / Math.log(CLOSEST / WHOLE_BODY);

const slider = "block w-full accent-[#f7d54a]";
const sliderLabel = "mb-1 block text-[13px] leading-5 text-muted";

/**
 * Where a piercing sits, set on the 3D figure of the site's piercing map: the
 * figure is turned by dragging, brought closer with the sliders under it, and
 * a press on its skin puts the active mark there. The mark keeps the side it
 * was put down from, which is the side the site shows it from.
 *
 * It is drawn with three.js, which is loaded only with this component.
 */
export function MarkPlacer({ marks, bar, active, others, onPlace, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onPlace, onFail });
  // it opens on the piercing's own marks; with none yet, on its zone's
  const [view, setView] = useState<View>(() => frameOf(marks.length ? marks : others));
  const now = useRef({ marks, bar, active, others, view });
  const stageRef = useRef<Stage | null>(null);
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    handlers.current = { onPlace, onFail };
    now.current = { marks, bar, active, others, view };
    redraw.current?.();
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const start = now.current;
    const first = frameOf(start.marks.length ? start.marks : start.others);
    const stage = createStage(box, { eye: { ...eyeOf(first), fov: PIERCING_FOV, aspect: PIERCING_ASPECT }, spin: false });
    if (!stage) {
      handlers.current.onFail();
      return;
    }
    stageRef.current = stage;
    stage.pivot.rotation.y = first.yaw;
    stage.scene.add(buildGlow());

    const skin = new MeshStandardMaterial({ color: "#d3bcb0", roughness: 0.62, side: DoubleSide });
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
      const size = Math.min(0.012, Math.max(0.0012, at.span * 0.012));
      const put = (mark: PiercingMark, radius: number, material: Material) => {
        const pin = new Mesh(ball, material);
        pin.position.copy(markPoint(mark, radius));
        pin.scale.setScalar(radius);
        pins.add(pin);
        return pin.position;
      };
      for (const mark of theirs) put(mark, size * 0.75, faint);
      const ends = mine.map((mark, index) => put(mark, size, index === next ? lit : gold));
      if (joined && ends.length === 2) pins.add(buildBar(ends[0], ends[1], size * 0.42, gold));
      stage.draw();
    };

    stage.onTap = (hit) => {
      if (!hit) return;
      const at = stage.pivot.worldToLocal(hit.point.clone());
      // the side the figure shows the camera now
      const yaw = stage.pivot.rotation.y;
      handlers.current.onPlace({ x: round(at.x), y: round(at.y), z: round(at.z), nx: round(-Math.sin(yaw)), ny: 0, nz: round(Math.cos(yaw)) });
    };
    stage.onHover = (hit) => hit !== null;

    // the sculpted body once it has come, a mannequin if it cannot be had
    let gone = false;
    const stand = (model?: BodyModel) => {
      if (gone) return;
      stage.targets.push(...standFigure(stage, skin, model));
      redraw.current?.();
    };
    loadBody().then(stand, () => stand());

    return () => {
      gone = true;
      redraw.current = null;
      stageRef.current = null;
      stage.dispose();
    };
  }, []);

  const look = (yaw: number, to: View) => {
    setView(to);
    stageRef.current?.turnTo(yaw);
  };

  return (
    <div>
      <div role="group" aria-label="მზა ხედები" className="flex flex-wrap gap-2">
        {VIEWS.map(({ label, yaw, view: to }) => (
          <button
            key={label}
            type="button"
            onClick={() => look(yaw, to)}
            className="h-9 rounded-full border border-cream/28 px-3.5 text-[13.5px] text-cream transition-colors hover:border-cream/60"
          >
            {label}
          </button>
        ))}
        {marks.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const frame = frameOf(marks);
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
            value={zoomAt(view.span)}
            onChange={(event) => setView({ ...view, span: spanAt(Number(event.target.value)) })}
            className={slider}
          />
        </label>
        <label>
          <span className={sliderLabel}>ქვემოთ · ზემოთ</span>
          <input
            type="range"
            min={0}
            max={1.85}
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
    </div>
  );
}
