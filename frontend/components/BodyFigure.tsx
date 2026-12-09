"use client";

import { useEffect, useRef, useState } from "react";
import { Color } from "three";
import { useFigureSex } from "@/lib/figure-sex";
import { painColors, painZones, type PainLevel } from "@/lib/pain-map";
import { BODY_YAW, bodyEye, buildGlow, loadBody, type BodyModel, type BodyZone } from "./three/body";
import { standFigure } from "./three/figure";
import { SKIN, skinMaterial } from "./three/skin";
import { createStage } from "./three/stage";

type Props = {
  /** the zone picked, on the figure or in a list beside it */
  selected?: BodyZone | null;
  onSelect?: (zone: BodyZone) => void;
  /** the figure could not be drawn or fetched: the page then offers its list alone */
  onFail?: () => void;
  /** what the figure is, for a visitor who cannot see it */
  label: string;
  /**
   * "pain": every zone in the colour of its pain level (the pain map).
   * "plain": the figure in its own skin, the picked zone in gold (choosing a placement).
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

const GOLD = "#f7d54a";

/**
 * The 3D figure of the body, whose parts can be picked: the man or the woman,
 * whichever the visitor chose (lib/figure-sex.ts). It turns slowly until it
 * is touched; a drag sideways turns it, and a tap on a part of the body picks
 * that zone.
 *
 * It is drawn with three.js, which is loaded only with this component (the
 * components that show it ask for it in the browser, after the page).
 */
export function BodyFigure({ selected = null, onSelect, onFail, label, tint, levels, still = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onSelect, onFail });
  const show = useRef<((zone: BodyZone | null) => void) | null>(null);
  /** the zone picked now: a figure that comes later (the other one is chosen) shows it too */
  const picked = useRef(selected);
  /** the levels as text: the same levels in a new object are no change */
  const levelsKey = JSON.stringify(levels ?? {});
  const tints = useRef(levelsKey);
  const colour = useRef<(() => void) | null>(null);
  const [sex] = useFigureSex();
  /** the figure that has come and stands on the stage */
  const [stood, setStood] = useState<string | null>(null);

  useEffect(() => {
    handlers.current = { onSelect, onFail };
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const stage = createStage(box, { eye: bodyEye(), still });
    if (!stage) {
      handlers.current.onFail?.();
      return;
    }

    // one material per zone, so a zone is lit by changing one material
    const levelOf = (zone: (typeof painZones)[number]) =>
      (JSON.parse(tints.current) as Partial<Record<BodyZone, PainLevel>>)[zone.id] ?? zone.level;
    const zones = new Map(
      painZones.map((zone) => {
        const base = new Color(tint === "pain" ? painColors[levelOf(zone)] : SKIN);
        return [zone.id as BodyZone, { base, material: skinMaterial(base), faces: zone.faces }];
      }),
    );
    stage.scene.add(buildGlow());
    let gone = false;
    loadBody(sex).then(
      (model: BodyModel) => {
        if (gone) return;
        stage.lookFrom(bodyEye(model.height), true);
        stage.targets.push(...standFigure(stage, (zone) => zones.get(zone)!.material, model).solid);
        show.current?.(picked.current);
        setStood(sex);
      },
      () => {
        if (!gone) handlers.current.onFail?.();
      },
    );

    let lit: BodyZone | null = null;
    let hovered: BodyZone | null = null;
    const gold = new Color(GOLD);
    const paint = () => {
      for (const [id, { base, material }] of zones) {
        if (tint === "pain") {
          // with a zone picked, the rest of the body steps back
          material.color.copy(base).multiplyScalar(lit && id !== lit ? 0.4 : 1);
          material.emissive.copy(base).multiplyScalar(id === hovered ? 0.3 : id === lit ? 0.14 : 0);
        } else {
          material.color.copy(id === lit ? gold : base);
          material.emissive.copy(id === lit ? gold : base).multiplyScalar(id === hovered ? 0.28 : 0);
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
      const turn = zone && zone !== lit && zone !== tapped;
      lit = zone;
      paint();
      if (turn) stage.turnTo(BODY_YAW[zones.get(zone)!.faces]);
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
  }, [tint, still, sex]);

  useEffect(() => {
    picked.current = selected;
    show.current?.(selected);
  }, [selected]);

  useEffect(() => {
    tints.current = levelsKey;
    colour.current?.();
  }, [levelsKey]);

  return (
    <div
      ref={host}
      role="img"
      aria-label={label}
      // until the figure has come, its place is marked the way the rest of the site marks what is loading
      className={`h-full w-full ${stood === sex ? "" : "animate-pulse bg-cream/[0.03]"}`}
    />
  );
}
