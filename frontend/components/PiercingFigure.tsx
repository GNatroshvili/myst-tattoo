"use client";

import { useEffect, useRef } from "react";
import {
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Raycaster,
  SphereGeometry,
  Vector3,
  type Object3D,
} from "three";
import { piercingPoints, type PiercingPointId, type PiercingZoneId } from "@/lib/piercing-map";
import { buildBody, buildGlow, loadBody, type BodyModel } from "./three/body";
import { buildFace, onHead } from "./three/face";
import { createStage } from "./three/stage";

type Props = {
  /** the part of the body shown: the camera goes in on it, and its piercings are marked */
  zone: PiercingZoneId;
  /** the piercing picked, on the figure or in the list beside it */
  selected: PiercingPointId | null;
  onSelect: (point: PiercingPointId) => void;
  /** the browser could not draw in 3D: the page then offers its list alone */
  onFail: () => void;
  /** what the model is, for a visitor who cannot see it */
  label: string;
};

/**
 * How each zone is shown: where the camera looks from, how far the figure is
 * turned, and how large a mark and the unseen ball that is tapped around it
 * are (metres, on a figure 1.8 tall).
 */
const VIEWS: Record<
  PiercingZoneId,
  { height: number; distance: number; aside?: number; yaw: number; mark: number; touch: number }
> = {
  ear: { height: 1.673, distance: 0.3, aside: 0.032, yaw: -1.45, mark: 0.0019, touch: 0.0042 },
  face: { height: 1.662, distance: 0.52, yaw: 0, mark: 0.0026, touch: 0.006 },
  body: { height: 1.2, distance: 2.1, yaw: 0, mark: 0.0075, touch: 0.022 },
  dermal: { height: 1.42, distance: 1.05, yaw: 0, mark: 0.0042, touch: 0.012 },
};

const GOLD = "#f7d54a";

/**
 * The 3D figure of the piercing map: the body of the other figures, with a
 * face and ears, and a gold mark at every placement of the zone shown. The
 * camera goes in on the zone; a drag sideways turns the figure and a tap on a
 * mark picks that piercing. Marks behind the body cannot be picked through it.
 */
export function PiercingFigure({ zone, selected, onSelect, onFail, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onSelect, onFail });
  const now = useRef({ zone, selected });
  const show = useRef<((changed: "zone" | "point") => void) | null>(null);

  useEffect(() => {
    handlers.current = { onSelect, onFail };
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const stage = createStage(box, { eye: { ...VIEWS[now.current.zone], fov: 28, aspect: 0.5 }, spin: false });
    if (!stage) {
      handlers.current.onFail();
      return;
    }
    stage.pivot.rotation.y = VIEWS[now.current.zone].yaw;
    stage.scene.add(buildGlow());

    const skin = new MeshStandardMaterial({ color: "#d3bcb0", roughness: 0.62, side: DoubleSide });
    const touch = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    type Mark = { zone: PiercingZoneId; shown: Object3D[]; areas: Mesh[]; balls: Mesh[]; material: MeshStandardMaterial; yaw: number };
    const marks = new Map<PiercingPointId, Mark>();
    /** the body and its face: they stop a tap, so a mark on the far side is not picked */
    let solid: Mesh[] = [];

    let hovered: PiercingPointId | null = null;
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
    let tapped: PiercingPointId | null = null;
    stage.onTap = (hit) => {
      const point = hit?.object.userData.point as PiercingPointId | undefined;
      if (!point) return;
      tapped = point;
      handlers.current.onSelect(point);
    };
    stage.onHover = (hit) => {
      const point = (hit?.object.userData.point as PiercingPointId | undefined) ?? null;
      if (point !== hovered) {
        hovered = point;
        paint();
      }
      return point !== null;
    };
    show.current = (changed) => {
      const { zone: open, selected: picked } = now.current;
      if (changed === "zone") {
        hovered = null;
        // only the marks of the zone shown can be tapped
        stage.targets.length = 0;
        stage.targets.push(...solid);
        for (const mark of marks.values()) if (mark.zone === open) stage.targets.push(...mark.areas);
        stage.lookFrom(VIEWS[open]);
        stage.turnTo(VIEWS[open].yaw);
      } else if (picked && picked !== tapped && marks.has(picked)) {
        stage.turnTo(marks.get(picked)!.yaw);
      }
      tapped = null;
      paint();
    };

    // the sculpted body once it has come, a mannequin if it cannot be had
    let gone = false;
    const stand = (model?: BodyModel) => {
      if (gone) return;
      // everything is set on the figure while it stands unturned
      const yaw = stage.pivot.rotation.y;
      stage.pivot.rotation.y = 0;
      const { body, parts } = buildBody(() => skin, model);
      stage.pivot.add(body);
      stage.scene.updateMatrixWorld(true);
      const features = buildFace(parts, skin);
      stage.pivot.add(features);
      stage.scene.updateMatrixWorld(true);
      solid = [...parts];
      features.traverse((part) => {
        if (part instanceof Mesh) solid.push(part);
      });

      const ray = new Raycaster();
      const lines = {
        front: { away: new Vector3(0, 0, 1), start: (a: number, b: number, head: boolean) => (head ? onHead(a, b, 0) : new Vector3(a, b, 0)).setZ(2) },
        back: { away: new Vector3(0, 0, -1), start: (a: number, b: number, head: boolean) => (head ? onHead(a, b, 0) : new Vector3(a, b, 0)).setZ(-2) },
        side: { away: new Vector3(1, 0, 0), start: (a: number, b: number, head: boolean) => (head ? onHead(0, a, b) : new Vector3(0, a, b)).setX(2) },
      }; // prettier-ignore
      for (const point of piercingPoints) {
        const size = VIEWS[point.zone];
        const head = point.zone === "ear" || point.zone === "face";
        const line = lines[point.from];
        const material = new MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.6, emissive: GOLD });
        const mark: Mark = { zone: point.zone, shown: [], areas: [], balls: [], material, yaw: point.yaw };
        const places = point.at.map(([a, b]) => {
          const from = line.start(a, b, head);
          ray.set(from, line.away.clone().negate());
          // just off the skin, where the line meets the figure
          const hit = ray.intersectObjects(solid, false)[0];
          return (hit ? hit.point : from.addScaledVector(line.away, -1.9)).addScaledVector(line.away, size.mark * 0.5);
        });
        for (const place of places) {
          const ball = new Mesh(new SphereGeometry(size.mark, 20, 14), material);
          ball.position.copy(place);
          const area = new Mesh(new SphereGeometry(size.touch, 12, 8), touch);
          area.position.copy(place);
          area.userData.point = point.id;
          stage.pivot.add(ball, area);
          mark.balls.push(ball);
          mark.shown.push(ball);
          mark.areas.push(area);
        }
        if ("bar" in point && places.length === 2) {
          // the jewelry between the piercing's two ends
          const [from, to] = places;
          const bar = new Mesh(new CylinderGeometry(size.mark * 0.42, size.mark * 0.42, from.distanceTo(to), 10), material);
          bar.position.copy(from).add(to).multiplyScalar(0.5);
          bar.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
          stage.pivot.add(bar);
          mark.shown.push(bar);
        }
        marks.set(point.id, mark);
      }
      stage.pivot.rotation.y = yaw;
      show.current?.("zone");
    };
    loadBody().then(stand, () => stand());

    return () => {
      gone = true;
      show.current = null;
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    now.current = { ...now.current, zone };
    show.current?.("zone");
  }, [zone]);

  useEffect(() => {
    now.current = { ...now.current, selected };
    show.current?.("point");
  }, [selected]);

  return <div ref={host} role="img" aria-label={label} className="h-full w-full" />;
}
