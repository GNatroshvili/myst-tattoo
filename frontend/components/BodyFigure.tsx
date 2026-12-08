"use client";

import { useEffect, useRef } from "react";
import { Color, DoubleSide, MeshStandardMaterial } from "three";
import { painColors, painZones, type PainLevel } from "@/lib/pain-map";
import { BODY_EYE, BODY_YAW, buildBody, buildGlow, loadBody, type BodyModel, type BodyZone } from "./three/body";
import { createStage } from "./three/stage";

type Props = {
  /** the zone picked, on the figure or in a list beside it */
  selected?: BodyZone | null;
  onSelect?: (zone: BodyZone) => void;
  /** the browser could not draw in 3D: the page then offers its list alone */
  onFail?: () => void;
  /** what the figure is, for a visitor who cannot see it */
  label: string;
  /**
   * "pain": every zone in the colour of its pain level (the pain map).
   * "plain": a clay figure, the picked zone in gold (choosing a placement).
   */
  tint: "pain" | "plain";
  /**
   * With "pain": each zone's level, where it is not the one the site starts
   * with (the admin panel changed it). The figure is coloured again when a
   * level changes.
   */
  levels?: Partial<Record<BodyZone, PainLevel>>;
  /**
   * A picture only (the home page): the figure cannot be touched, and it
   * turns as the page is scrolled.
   */
  still?: boolean;
};

const CLAY = "#cdb6aa";
const GOLD = "#f7d54a";

/**
 * The 3D figure of the body, whose parts can be picked. It turns slowly until
 * it is touched; a drag sideways turns it, and a tap on a part of the body
 * picks that zone.
 *
 * It is drawn with three.js, which is loaded only with this component (the
 * components that show it ask for it in the browser, after the page).
 */
export function BodyFigure({ selected = null, onSelect, onFail, label, tint, levels, still = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onSelect, onFail });
  const show = useRef<((zone: BodyZone | null) => void) | null>(null);
  /** the levels as text: the same levels in a new object are no change */
  const levelsKey = JSON.stringify(levels ?? {});
  const tints = useRef(levelsKey);
  const colour = useRef<(() => void) | null>(null);

  useEffect(() => {
    handlers.current = { onSelect, onFail };
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const stage = createStage(box, { eye: BODY_EYE, still });
    if (!stage) {
      handlers.current.onFail?.();
      return;
    }

    // one material per zone, so a zone is lit by changing one material
    const levelOf = (zone: (typeof painZones)[number]) =>
      (JSON.parse(tints.current) as Partial<Record<BodyZone, PainLevel>>)[zone.id] ?? zone.level;
    const zones = new Map(
      painZones.map((zone) => {
        const base = new Color(tint === "pain" ? painColors[levelOf(zone)] : CLAY);
        const material = new MeshStandardMaterial({ color: base.clone(), roughness: 0.62, side: DoubleSide });
        return [zone.id as BodyZone, { base, material, faces: zone.faces }];
      }),
    );
    stage.scene.add(buildGlow());
    // the sculpted body once it has come, a mannequin if it cannot be had
    let gone = false;
    const stand = (model?: BodyModel) => {
      if (gone) return;
      const { body, parts } = buildBody((zone) => zones.get(zone)!.material, model);
      stage.pivot.add(body);
      stage.targets.push(...parts);
      stage.draw();
    };
    loadBody().then(stand, () => stand());

    let picked: BodyZone | null = null;
    let hovered: BodyZone | null = null;
    const gold = new Color(GOLD);
    const paint = () => {
      for (const [id, { base, material }] of zones) {
        if (tint === "pain") {
          // with a zone picked, the rest of the body steps back
          material.color.copy(base).multiplyScalar(picked && id !== picked ? 0.4 : 1);
          material.emissive.copy(base).multiplyScalar(id === hovered ? 0.3 : id === picked ? 0.14 : 0);
        } else {
          material.color.copy(id === picked ? gold : base);
          material.emissive.copy(id === picked ? gold : base).multiplyScalar(id === hovered ? 0.28 : 0);
        }
      }
      stage.draw();
    };

    colour.current = () => {
      if (tint !== "pain") return;
      for (const zone of painZones) zones.get(zone.id)!.base.set(painColors[levelOf(zone)]);
      paint();
    };

    /** the zone a tap on the figure has just picked: it is in view already, so the figure does not turn to it */
    let tapped: BodyZone | null = null;
    stage.onTap = (hit) => {
      const zone = hit?.object.userData.zone as BodyZone | undefined;
      if (!zone) return;
      tapped = zone;
      handlers.current.onSelect?.(zone);
    };
    stage.onHover = (hit) => {
      const zone = (hit?.object.userData.zone as BodyZone | undefined) ?? null;
      if (zone !== hovered) {
        hovered = zone;
        paint();
      }
      return zone !== null;
    };
    show.current = (zone) => {
      picked = zone;
      paint();
      if (zone && zone !== tapped) stage.turnTo(BODY_YAW[zones.get(zone)!.faces]);
      tapped = null;
    };

    // a picture on the home page turns with the page as it is scrolled
    let scrolled = window.scrollY;
    const onScroll = () => {
      stage.pivot.rotation.y += (window.scrollY - scrolled) * 0.004;
      scrolled = window.scrollY;
      stage.draw();
    };
    if (still) window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      gone = true;
      show.current = null;
      colour.current = null;
      window.removeEventListener("scroll", onScroll);
      stage.dispose();
    };
  }, [tint, still]);

  useEffect(() => {
    show.current?.(selected);
  }, [selected]);

  useEffect(() => {
    tints.current = levelsKey;
    colour.current?.();
  }, [levelsKey]);

  return <div ref={host} role="img" aria-label={label} className="h-full w-full" />;
}
