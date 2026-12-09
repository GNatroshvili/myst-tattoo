"use client";

import { useEffect, useRef, useState } from "react";
import { Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type Object3D } from "three";
import { useFigureSex } from "@/lib/figure-sex";
import { PIERCING_ASPECT, PIERCING_FOV, eyeOf, frameOf, markSize, yawOf, type Frame, type MapZone } from "@/lib/piercing-map";
import type { PiercingMark } from "@/lib/types";
import { BODY_HEIGHT, buildGlow, loadBody, type BodyModel } from "./three/body";
import { GOLD, buildBar, markPoint, standFigure } from "./three/figure";
import { skinMaterial } from "./three/skin";
import { createStage } from "./three/stage";

type Props = {
  /** the zones on the map, each with its places and their marks on the two figures */
  zones: MapZone[];
  /** the zone shown: the camera goes in on its marks */
  zone: string;
  /** the piercing picked, on the figure or in the list beside it */
  selected: string | null;
  onSelect: (place: string) => void;
  /** the figure could not be drawn or fetched: the page then offers its list alone */
  onFail: () => void;
  /** what the model is, for a visitor who cannot see it */
  label: string;
};

/**
 * The 3D figure of the piercing map, the man or the woman, whichever the
 * visitor chose (lib/figure-sex.ts), with a gold mark at every placement of
 * the zone shown. The camera goes in on the zone's marks; a drag sideways
 * turns the figure and a tap on a mark picks that piercing. Marks behind the
 * body cannot be picked through it.
 *
 * The marks are where the admin panel put them on this figure
 * (lib/piercing-map.ts); a place it did not mark on it is not shown.
 */
export function PiercingFigure({ zones, zone, selected, onSelect, onFail, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onSelect, onFail });
  /** the map as it was when the figure was made: a page shows one map */
  const map = useRef(zones);
  const now = useRef({ zone, selected });
  const show = useRef<((changed: "zone" | "point") => void) | null>(null);
  const [sex] = useFigureSex();
  /** the figure that has come and stands on the stage */
  const [stood, setStood] = useState<string | null>(null);

  useEffect(() => {
    handlers.current = { onSelect, onFail };
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const stage = createStage(box, { eye: { ...eyeOf(frameOf([])), fov: PIERCING_FOV, aspect: PIERCING_ASPECT }, spin: false });
    if (!stage) {
      handlers.current.onFail();
      return;
    }
    stage.scene.add(buildGlow());

    const skin = skinMaterial();
    const touch = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    type Mark = { zone: string; at: PiercingMark[]; shown: Object3D[]; areas: Mesh[]; balls: Mesh[]; material: MeshStandardMaterial };
    const marks = new Map<string, Mark>();
    /** how each zone is looked at on the figure that came, and every mark of the zone on it */
    const frames = new Map<string, { frame: Frame; all: PiercingMark[] }>();
    let size = 1;
    /** the body and its eyes: they stop a tap, so a mark on the far side is not picked */
    let solid: Mesh[] = [];

    let hovered: string | null = null;
    const paint = () => {
      const { zone: open, selected: picked } = now.current;
      for (const [id, mark] of marks) {
        const on = mark.zone === open;
        for (const part of [...mark.shown, ...mark.areas]) part.visible = on;
        for (const ball of mark.balls) ball.scale.setScalar(id === picked ? 1.8 : id === hovered ? 1.35 : 1);
        mark.material.emissiveIntensity = id === picked ? 0.9 : id === hovered ? 0.5 : 0.15;
      }
      stage.draw();
    };

    /** the mark a tap has just picked: it is in view already, so the figure does not turn to it */
    let tapped: string | null = null;
    stage.onTap = (hit) => {
      const place = hit?.object.userData.place as string | undefined;
      if (!place) return;
      tapped = place;
      handlers.current.onSelect(place);
    };
    stage.onHover = (hit) => {
      const place = (hit?.object.userData.place as string | undefined) ?? null;
      if (place !== hovered) {
        hovered = place;
        paint();
      }
      return place !== null;
    };

    let gone = false;
    loadBody(sex).then(
      (model: BodyModel) => {
        if (gone) return;
        size = model.height / BODY_HEIGHT;
        solid = standFigure(stage, () => skin, model).solid;
        for (const known of map.current) {
          const places = known.places.map((place) => ({ ...place, marks: place.marks[sex] })).filter((place) => place.marks.length > 0);
          if (places.length === 0) continue;
          const all = places.flatMap((place) => place.marks);
          const frame = frameOf(all, undefined, size);
          frames.set(known.id, { frame, all });
          const radius = markSize(frame.span);
          for (const place of places) {
            const material = new MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.6, emissive: GOLD });
            const mark: Mark = { zone: known.id, at: place.marks, shown: [], areas: [], balls: [], material };
            const points = place.marks.map((at) => markPoint(at, radius));
            for (const point of points) {
              const ball = new Mesh(new SphereGeometry(radius, 20, 14), material);
              ball.position.copy(point);
              // the unseen ball that is tapped around the mark
              const area = new Mesh(new SphereGeometry(radius * 2.4, 12, 8), touch);
              area.position.copy(point);
              area.userData.place = place.id;
              stage.pivot.add(ball, area);
              mark.balls.push(ball);
              mark.shown.push(ball);
              mark.areas.push(area);
            }
            if (place.bar && points.length === 2) {
              const bar = buildBar(points[0], points[1], radius * 0.42, material);
              stage.pivot.add(bar);
              mark.shown.push(bar);
            }
            marks.set(place.id, mark);
          }
        }
        // the figure comes turned to the zone shown, the camera in on it
        const first = frames.get(now.current.zone)?.frame;
        if (first) {
          stage.pivot.rotation.y = first.yaw;
          stage.lookFrom(eyeOf(first), true);
        }
        show.current = (changed) => {
          const { zone: open, selected: picked } = now.current;
          const known = frames.get(open);
          if (changed === "zone" && known) {
            hovered = null;
            // only the marks of the zone shown can be tapped
            stage.targets.length = 0;
            stage.targets.push(...solid);
            for (const mark of marks.values()) if (mark.zone === open) stage.targets.push(...mark.areas);
            stage.lookFrom(eyeOf(known.frame));
            stage.turnTo(known.frame.yaw);
          } else if (known && picked && picked !== tapped && marks.has(picked)) {
            // the figure turns the piercing's own side to the visitor, the zone's marks kept in the picture
            const yaw = yawOf(marks.get(picked)!.at);
            stage.lookFrom(eyeOf({ ...frameOf(known.all, yaw, size), span: known.frame.span }));
            stage.turnTo(yaw);
          }
          tapped = null;
          paint();
        };
        show.current("zone");
        setStood(sex);
      },
      () => {
        if (!gone) handlers.current.onFail();
      },
    );

    return () => {
      gone = true;
      show.current = null;
      stage.dispose();
    };
  }, [sex]);

  useEffect(() => {
    now.current = { ...now.current, zone };
    show.current?.("zone");
  }, [zone]);

  useEffect(() => {
    now.current = { ...now.current, selected };
    show.current?.("point");
  }, [selected]);

  return (
    <div
      ref={host}
      role="img"
      aria-label={label}
      className={`h-full w-full ${stood === sex ? "" : "animate-pulse bg-cream/[0.03]"}`}
    />
  );
}
