"use client";

import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

type Props = {
  /** the design, ink on a see-through ground, as a picture */
  designUrl: string;
  /** the design's width, in hundredths of the picture's */
  width: number;
  /** how far the design is turned, in degrees */
  angle: number;
  opacity: number;
  t: Dictionary["tryOn"];
};

/** The tallest the picture is shown, in pixels: a portrait photo is narrowed to keep to it. */
const TALLEST = 560;

/**
 * The try-on on the visitor's own skin: the design laid over a photo they
 * bring, or over what their camera sees. They drag the design to its place;
 * it is blended into the picture the way ink sits in skin (darkening it,
 * never covering it), and the result can be saved.
 *
 * The photo and the camera's picture stay in the browser: nothing is sent
 * anywhere.
 */
export function TryOnSkin({ designUrl, width, angle, opacity, t }: Props) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);
  /** the picture's width over its height, once it is known */
  const [ratio, setRatio] = useState(3 / 4);
  /** where the design's middle is, in hundredths of the picture */
  const [at, setAt] = useState({ x: 50, y: 50 });
  const frame = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const ink = useRef<HTMLImageElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const held = useRef<string | null>(null);
  const dragging = useRef(false);

  const stopCamera = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setLive(false);
  };
  const dropPhoto = () => {
    if (held.current) URL.revokeObjectURL(held.current);
    held.current = null;
    setPhoto(null);
  };

  // leaving the page lets go of the camera and of the photo
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((track) => track.stop());
      if (held.current) URL.revokeObjectURL(held.current);
    },
    [],
  );

  // the camera's picture is put on the screen once there is a screen for it
  useEffect(() => {
    const screen = video.current;
    if (!live || !screen) return;
    screen.srcObject = stream.current;
    screen.play().catch(() => {});
  }, [live]);

  async function openCamera() {
    try {
      // the camera on the back of a phone: the one that can look at an arm or a leg
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    } catch {
      setFailed(true);
      return;
    }
    dropPhoto();
    setFailed(false);
    setLive(true);
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    stopCamera();
    dropPhoto();
    held.current = URL.createObjectURL(file);
    setFailed(false);
    setPhoto(held.current);
  }

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box) return;
    const within = (value: number) => Math.min(100, Math.max(0, value));
    setAt({
      x: within(((event.clientX - box.left) / box.width) * 100),
      y: within(((event.clientY - box.top) / box.height) * 100),
    });
  };

  /** The picture with the design on it, at the picture's own size, saved as a file. */
  function save() {
    const source = live ? video.current : picture.current;
    const design = ink.current;
    if (!source || !design) return;
    const canvas = document.createElement("canvas");
    canvas.width = live ? video.current!.videoWidth : picture.current!.naturalWidth;
    canvas.height = live ? video.current!.videoHeight : picture.current!.naturalHeight;
    const paint = canvas.getContext("2d");
    if (!paint || !canvas.width) return;
    paint.drawImage(source, 0, 0, canvas.width, canvas.height);
    const across = (canvas.width * width) / 100;
    const down = (across * design.naturalHeight) / design.naturalWidth;
    paint.translate((canvas.width * at.x) / 100, (canvas.height * at.y) / 100);
    paint.rotate((angle * Math.PI) / 180);
    paint.globalAlpha = opacity;
    paint.globalCompositeOperation = "multiply";
    paint.drawImage(design, -across / 2, -down / 2, across, down);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "myst-tattoo-try-on.jpg";
      link.click();
      URL.revokeObjectURL(link.href);
    }, "image/jpeg", 0.92);
  }

  const shown = photo !== null || live;

  return (
    <div className="flex flex-col items-center gap-5 px-5 py-6">
      {shown ? (
        <div
          ref={frame}
          className="relative max-w-full cursor-move touch-none overflow-hidden rounded-[12px] bg-ink"
          style={{ aspectRatio: ratio, width: `min(100%, ${Math.round(TALLEST * ratio)}px)` }}
          onPointerDown={(event) => {
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            move(event);
          }}
          onPointerMove={(event) => dragging.current && move(event)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        >
          {live ? (
            <video
              ref={video}
              muted
              playsInline
              className="h-full w-full object-cover"
              onLoadedMetadata={(event) => setRatio(event.currentTarget.videoWidth / event.currentTarget.videoHeight || 3 / 4)}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- the visitor's own photo, held in the browser
            <img
              ref={picture}
              src={photo ?? undefined}
              alt={t.photoAlt}
              draggable={false}
              className="h-full w-full object-cover"
              onLoad={(event) => setRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight || 3 / 4)}
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn in the browser */}
          <img
            ref={ink}
            src={designUrl}
            alt=""
            draggable={false}
            className="pointer-events-none absolute mix-blend-multiply"
            style={{
              left: `${at.x}%`,
              top: `${at.y}%`,
              width: `${width}%`,
              opacity,
              transform: `translate(-50%, -50%) rotate(${angle}deg)`,
            }}
          />
        </div>
      ) : (
        <p className="flex min-h-[260px] max-w-[360px] items-center text-center text-[17px] font-light leading-[25px] text-body">
          {failed ? t.cameraError : t.skinEmpty}
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <label className="btn btn-outline btn-sm cursor-pointer focus-within:border-gold">
          {t.photoUpload}
          <input type="file" accept="image/*" className="sr-only" onChange={choosePhoto} />
        </label>
        <button type="button" className="btn btn-outline btn-sm" onClick={live ? stopCamera : openCamera}>
          {live ? t.cameraStop : t.camera}
        </button>
        {shown && (
          <button type="button" className="btn btn-outline-gold btn-sm" onClick={save}>
            {t.save}
          </button>
        )}
      </div>
    </div>
  );
}
