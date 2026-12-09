/**
 * Tattoo designs for the try-on (app/[lang]/try-on), as canvases: ink on a
 * see-through ground, ready to be laid on the 3D figure or on a photo.
 * Everything here runs in the visitor's browser; no picture leaves it.
 */

/** The longest side a design is kept at: enough for the try-on, light on a phone. */
const LONGEST = 1024;

/**
 * A visitor's own drawing, with its paper taken away: the lighter a pixel,
 * the more see-through it becomes, so a dark drawing on white keeps its
 * lines and loses its ground. A drawing that is see-through already stays so.
 */
export function inkFrom(source: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, LONGEST / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const paint = canvas.getContext("2d", { willReadFrequently: true });
  if (!paint) return canvas;
  paint.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = paint.getImageData(0, 0, canvas.width, canvas.height);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    const light = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    px[i + 3] = Math.round(px[i + 3] * Math.min(1, (1 - light) * 1.3));
  }
  paint.putImageData(image, 0, 0);
  return canvas;
}

const INK = "#161214";

/** A four-pointed star with its sides drawn in, as in the studio's mark. */
function star(paint: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  const pinch = radius * 0.1;
  paint.beginPath();
  paint.moveTo(x, y - radius);
  paint.quadraticCurveTo(x + pinch, y - pinch, x + radius, y);
  paint.quadraticCurveTo(x + pinch, y + pinch, x, y + radius);
  paint.quadraticCurveTo(x - pinch, y + pinch, x - radius, y);
  paint.quadraticCurveTo(x - pinch, y - pinch, x, y - radius);
  paint.closePath();
  paint.fill();
}

const drawings: ((paint: CanvasRenderingContext2D) => void)[] = [
  // a large star with small ones around it
  (paint) => {
    star(paint, 256, 256, 200);
    star(paint, 420, 110, 52);
    star(paint, 110, 400, 40);
    paint.lineWidth = 5;
    paint.beginPath();
    paint.arc(256, 256, 96, 0, Math.PI * 2);
    paint.stroke();
  },
  // a crescent moon with three stars
  (paint) => {
    paint.beginPath();
    paint.arc(240, 256, 190, 0, Math.PI * 2);
    paint.fill();
    paint.globalCompositeOperation = "destination-out";
    paint.beginPath();
    paint.arc(318, 216, 160, 0, Math.PI * 2);
    paint.fill();
    paint.globalCompositeOperation = "source-over";
    star(paint, 340, 230, 62);
    star(paint, 430, 340, 34);
    star(paint, 420, 130, 26);
  },
  // a flower: two rings of petals around a centre
  (paint) => {
    paint.lineWidth = 7;
    paint.lineJoin = "round";
    for (const [count, length, width, turn] of [
      [8, 210, 62, 0],
      [8, 135, 44, Math.PI / 8],
    ]) {
      for (let i = 0; i < count; i++) {
        paint.save();
        paint.translate(256, 256);
        paint.rotate(turn + (i * Math.PI * 2) / count);
        paint.beginPath();
        paint.moveTo(0, -34);
        paint.quadraticCurveTo(width, -length * 0.55, 0, -length);
        paint.quadraticCurveTo(-width, -length * 0.55, 0, -34);
        paint.stroke();
        paint.restore();
      }
    }
    paint.beginPath();
    paint.arc(256, 256, 30, 0, Math.PI * 2);
    paint.fill();
  },
];

export type Design = {
  /** the ink, on a see-through ground */
  canvas: HTMLCanvasElement;
  /** the same as a picture, for a button or to lay over a photo */
  url: string;
};

export const design = (canvas: HTMLCanvasElement): Design => ({ canvas, url: canvas.toDataURL("image/png") });

/** The designs the try-on offers before a visitor brings their own. */
export function sampleDesigns(): Design[] {
  return drawings.map((draw) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const paint = canvas.getContext("2d");
    if (paint) {
      paint.fillStyle = paint.strokeStyle = INK;
      draw(paint);
    }
    return design(canvas);
  });
}
