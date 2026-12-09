"use client";

import { useEffect, useRef, useState } from "react";
import {
  CanvasTexture,
  DoubleSide,
  Group,
  Matrix3,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Raycaster,
  SRGBColorSpace,
  Vector3,
} from "three";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";
import { useFigureSex } from "@/lib/figure-sex";
import { BODY_HEIGHT, bodyEye, buildGlow, loadBody, type BodyModel, type BodyZone } from "./three/body";
import { standFigure } from "./three/figure";
import { skinMaterial } from "./three/skin";
import { createStage } from "./three/stage";

type Props = {
  /** the design to lay on the body: ink on a see-through ground */
  design: HTMLCanvasElement;
  /** the design's width on the body, in metres (the man is 1.8 tall) */
  size: number;
  /** how far the design is turned, in degrees */
  angle: number;
  opacity: number;
  /** the colour of the figure's skin */
  tone: string;
  /** the part of the body the design was put on */
  onPlace: (zone: BodyZone) => void;
  /** the figure could not be drawn or fetched */
  onFail: () => void;
  label: string;
};

/** How deep into the body the design reaches: enough to wrap a limb, not enough to come out the other side. */
const REACH = 0.07;

/**
 * The try-on's 3D figure, the man or the woman, whichever the visitor chose
 * (lib/figure-sex.ts): the design is projected onto the body where the
 * visitor taps, and follows the body's curve there (around an arm, over a
 * shoulder). A drag sideways turns the figure.
 *
 * The design is laid on every part of the body it reaches, so it runs on
 * across the seams between them (from the chest onto the stomach, say).
 */
export function TryOnFigure({ design, size, angle, opacity, tone, onPlace, onFail, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onPlace, onFail });
  const look = useRef({ design, size, angle, opacity, tone });
  const lay = useRef<((changed: "design" | "shape") => void) | null>(null);
  const dye = useRef<((colour: string) => void) | null>(null);
  const [sex] = useFigureSex();
  /** the figure that has come and stands on the stage */
  const [stood, setStood] = useState<string | null>(null);

  useEffect(() => {
    handlers.current = { onPlace, onFail };
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const stage = createStage(box, { eye: bodyEye(), spin: false });
    if (!stage) {
      handlers.current.onFail();
      return;
    }

    const skin = skinMaterial(look.current.tone);
    /** the parts of the body's skin, once it has come */
    let parts: Mesh[] = [];
    stage.scene.add(buildGlow());
    dye.current = (colour) => {
      skin.color.set(colour);
      stage.draw();
    };

    const ink = new MeshStandardMaterial({
      transparent: true,
      depthWrite: false,
      // drawn just in front of the skin it lies on
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: 0.8,
      side: DoubleSide,
    });
    const decals = new Group();
    stage.pivot.add(decals);

    /** where the design sits, in the figure's own space (so it turns with the figure) */
    let spot: { point: Vector3; normal: Vector3 } | null = null;
    const aim = new Object3D();
    const scale = new Vector3();

    const project = () => {
      for (const decal of [...decals.children] as Mesh[]) {
        decal.geometry.dispose();
        decals.remove(decal);
      }
      const { design: canvas, size: width, angle: degrees } = look.current;
      if (spot) {
        stage.pivot.updateMatrixWorld(true);
        const point = stage.pivot.localToWorld(spot.point.clone());
        const normal = spot.normal.clone().transformDirection(stage.pivot.matrixWorld);
        aim.position.copy(point);
        aim.lookAt(point.clone().add(normal));
        aim.rotateZ((degrees * Math.PI) / 180);
        const extent = new Vector3(width, (width * canvas.height) / canvas.width, REACH);
        const reach = extent.length() / 2;
        const home = stage.pivot.matrixWorld.clone().invert();
        for (const part of parts) {
          // parts of the body the design cannot reach are not looked at
          const sphere = part.geometry.boundingSphere ?? (part.geometry.computeBoundingSphere(), part.geometry.boundingSphere!);
          part.getWorldScale(scale);
          const far = sphere.radius * Math.max(scale.x, scale.y, scale.z) + reach;
          if (part.localToWorld(sphere.center.clone()).distanceTo(point) > far) continue;
          const geometry = new DecalGeometry(part, point, aim.rotation, extent);
          if (geometry.attributes.position.count === 0) {
            geometry.dispose();
            continue;
          }
          geometry.applyMatrix4(home);
          const decal = new Mesh(geometry, ink);
          // the ink is in the body's shadows like the skin under it
          decal.receiveShadow = true;
          decals.add(decal);
        }
      }
      stage.draw();
    };

    lay.current = (changed) => {
      if (changed === "design") {
        ink.map?.dispose();
        ink.map = new CanvasTexture(look.current.design);
        ink.map.colorSpace = SRGBColorSpace;
        ink.needsUpdate = true;
      }
      ink.opacity = look.current.opacity;
      project();
    };

    const place = (object: Object3D, point: Vector3, faceNormal: Vector3) => {
      const normal = faceNormal.clone().applyNormalMatrix(new Matrix3().getNormalMatrix(object.matrixWorld)).normalize();
      // the side of the skin that faces the visitor
      if (normal.dot(stage.camera.position.clone().sub(point)) < 0) normal.negate();
      stage.pivot.updateMatrixWorld(true);
      const home = stage.pivot.matrixWorld.clone().invert();
      spot = { point: point.clone().applyMatrix4(home), normal: normal.transformDirection(home) };
      project();
    };
    stage.onTap = (hit) => {
      if (!hit?.face) return;
      place(hit.object, hit.point, hit.face.normal);
      handlers.current.onPlace(hit.object.userData.zone as BodyZone);
    };
    stage.onHover = (hit) => hit !== null;

    lay.current("design");

    let gone = false;
    loadBody(sex).then(
      (model: BodyModel) => {
        if (gone) return;
        stage.lookFrom(bodyEye(model.height), true);
        const figure = standFigure(stage, () => skin, model);
        parts = figure.parts;
        stage.targets.push(...figure.solid);
        // the design starts high on the chest, where it is seen at once
        stage.scene.updateMatrixWorld(true);
        const tall = model.height / BODY_HEIGHT;
        const from = new Vector3(0.07 * tall, model.marks.shoulderL[1] - 0.07 * tall, 3);
        const start = new Raycaster(from, new Vector3(0, 0, -1)).intersectObjects(parts, false)[0];
        if (start?.face) place(start.object, start.point, start.face.normal);
        else stage.draw();
        setStood(sex);
      },
      () => {
        if (!gone) handlers.current.onFail();
      },
    );

    return () => {
      gone = true;
      lay.current = null;
      dye.current = null;
      ink.map?.dispose();
      ink.dispose();
      stage.dispose();
    };
  }, [sex]);

  useEffect(() => {
    look.current = { ...look.current, design };
    lay.current?.("design");
  }, [design]);

  useEffect(() => {
    look.current = { ...look.current, size, angle, opacity };
    lay.current?.("shape");
  }, [size, angle, opacity]);

  useEffect(() => {
    look.current = { ...look.current, tone };
    dye.current?.(tone);
  }, [tone]);

  return (
    <div
      ref={host}
      role="img"
      aria-label={label}
      className={`h-full w-full ${stood === sex ? "" : "animate-pulse bg-cream/[0.03]"}`}
    />
  );
}
