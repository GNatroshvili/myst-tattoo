"use client";

import { useEffect, useRef } from "react";
import {
  CanvasTexture,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type Texture,
} from "three";

type Props = {
  /** the room's 360° photo; without one, a drawn demo panorama */
  image: string | null;
  /** the four directions written on the demo panorama: ahead, right, behind, left */
  demoLabels: readonly string[];
  /** the browser could not draw in 3D */
  onFail: () => void;
  label: string;
};

/** A stand-in for a 360° photo: a dusky room of lines, with the four directions named on its walls. */
function demoPanorama(labels: readonly string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const paint = canvas.getContext("2d");
  if (!paint) return canvas;
  const wall = paint.createLinearGradient(0, 0, 0, 1024);
  wall.addColorStop(0, "#0b090a");
  wall.addColorStop(0.5, "#3a1a2b");
  wall.addColorStop(0.52, "#1c0f15");
  wall.addColorStop(1, "#090808");
  paint.fillStyle = wall;
  paint.fillRect(0, 0, 2048, 1024);

  paint.strokeStyle = "rgba(235, 213, 205, 0.14)";
  paint.lineWidth = 2;
  for (let x = 0; x <= 2048; x += 2048 / 12) {
    paint.beginPath();
    paint.moveTo(x, 0);
    paint.lineTo(x, 1024);
    paint.stroke();
  }
  for (let y = 1024 / 6; y < 1024; y += 1024 / 6) {
    paint.beginPath();
    paint.moveTo(0, y);
    paint.lineTo(2048, y);
    paint.stroke();
  }

  // the same scatter of gold lights every time
  paint.fillStyle = "rgba(247, 213, 74, 0.85)";
  let seed = 7;
  for (let i = 0; i < 90; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 2048;
    seed = (seed * 16807) % 2147483647;
    const y = seed % 430;
    paint.beginPath();
    paint.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    paint.fill();
  }

  paint.fillStyle = "#ebd5cd";
  paint.font = "300 64px sans-serif";
  paint.textAlign = "center";
  // ahead is the middle of the picture; the others follow a quarter turn apart
  labels.forEach((text, i) => {
    const x = (1024 + i * 512) % 2048;
    paint.fillText(text.toUpperCase(), x, 470);
    // the label that sits on the picture's seam is drawn on both of its edges
    if (x === 0) paint.fillText(text.toUpperCase(), 2048, 470);
  });
  return canvas;
}

/**
 * A 360° picture to look around in: the visitor stands in the middle of a
 * sphere with the picture on its inside, and a drag turns their head. It
 * pans slowly by itself until it is touched. Drawn only when something moves.
 */
export function TourViewer({ image, demoLabels, onFail, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const fail = useRef(onFail);
  const hang = useRef<((image: string | null) => void) | null>(null);

  useEffect(() => {
    fail.current = onFail;
  });

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true });
    } catch {
      fail.current();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:none";
    box.appendChild(canvas);

    const scene = new Scene();
    const camera = new PerspectiveCamera(72, 1, 0.1, 50);
    const room = new SphereGeometry(10, 64, 40);
    // turned inside out: the picture is seen from within, the right way round
    room.scale(-1, 1, 1);
    const wall = new MeshBasicMaterial();
    scene.add(new Mesh(room, wall));

    /** where the visitor looks: degrees round, and degrees up or down */
    let lon = 0;
    let lat = 0;
    const draw = () => {
      const phi = MathUtils.degToRad(90 - lat);
      const theta = MathUtils.degToRad(lon);
      // looking straight ahead (lon 0) is the middle of the picture; a turn to the right moves right across it
      camera.lookAt(-Math.sin(phi) * Math.cos(theta), Math.cos(phi), -Math.sin(phi) * Math.sin(theta));
      renderer.render(scene, camera);
    };

    let current: Texture | null = null;
    let wanted: string | null | undefined;
    hang.current = (next) => {
      wanted = next;
      const put = (texture: Texture) => {
        // a photo that arrives after another was asked for is let go
        if (wanted !== next) return texture.dispose();
        texture.colorSpace = SRGBColorSpace;
        current?.dispose();
        current = texture;
        wall.map = texture;
        wall.needsUpdate = true;
        draw();
      };
      if (next) new TextureLoader().load(next, put);
      else put(new CanvasTexture(demoPanorama(demoLabels)));
    };

    // ----- looking around -----
    let panning = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let inView = true;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = 0;
      lon += Math.min(now - (last || now), 50) * 0.004;
      last = now;
      draw();
      run();
    };
    const run = () => {
      if (frame) return;
      if (!panning || !inView) {
        last = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    let drag: { x: number; y: number; lon: number; lat: number } | null = null;
    const onDown = (event: PointerEvent) => {
      panning = false;
      drag = { x: event.clientX, y: event.clientY, lon, lat };
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const onMove = (event: PointerEvent) => {
      if (!drag) return;
      lon = drag.lon - (event.clientX - drag.x) * 0.18;
      lat = Math.min(80, Math.max(-80, drag.lat + (event.clientY - drag.y) * 0.18));
      draw();
    };
    const onUp = () => {
      drag = null;
      canvas.style.cursor = "grab";
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const fit = () => {
      const { clientWidth: width, clientHeight: height } = box;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      draw();
    };
    const sized = new ResizeObserver(fit);
    sized.observe(box);
    fit();
    const seen = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      run();
    });
    seen.observe(box);
    run();

    return () => {
      hang.current = null;
      wanted = undefined;
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      current?.dispose();
      room.dispose();
      wall.dispose();
      renderer.dispose();
      canvas.remove();
    };
    // the demo's words are the page's own and do not change while it is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    hang.current?.(image);
  }, [image]);

  return <div ref={host} role="img" aria-label={label} className="h-full w-full" />;
}
