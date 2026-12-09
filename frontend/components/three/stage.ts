import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Intersection,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export type StageOptions = {
  /**
   * Where the camera stands: it looks at `height` from `distance` away. In a
   * box narrower than `aspect` (width to height; 0.5 unless given) it steps
   * back, so the sides of the model stay in the picture. `aside` is how far to
   * the right of the model's axis it looks (0 unless given).
   */
  eye: { height: number; distance: number; fov: number; aspect?: number; aside?: number };
  /** the model turns slowly until it is touched (not for visitors who ask for less motion) */
  spin?: boolean;
  /** how far a drag up or down may tilt the model, in radians; 0 turns it sideways only */
  tilt?: number;
  /** a picture only: nothing in it can be dragged or pointed at, and the page scrolls through it */
  still?: boolean;
};

export type Stage = {
  scene: Scene;
  camera: PerspectiveCamera;
  canvas: HTMLCanvasElement;
  /** what a drag turns: the model goes in here */
  pivot: Group;
  /** what can be pointed at; anything else in the scene is passed through */
  targets: Object3D[];
  /** Draws the scene again. Nothing is drawn unless this is called: call it after every change. */
  draw: () => void;
  /** Turns the model to an angle, the short way round. */
  turnTo: (yaw: number) => void;
  /**
   * Moves the camera to look at another height from another distance: closer
   * in on a part of the model, or back out. `aside` is how far to the right
   * of the model's axis it looks (0 unless given). It glides there, or with
   * `atOnce` is there at the next picture (a slider is being dragged).
   */
  lookFrom: (eye: { height: number; distance: number; aside?: number }, atOnce?: boolean) => void;
  /** Called with what a tap landed on (the nearest of `targets`), or null. */
  onTap: ((hit: Intersection | null) => void) | null;
  /** Called as the mouse moves; answers whether what is under it can be picked. */
  onHover: ((hit: Intersection | null) => boolean) | null;
  /** Frees the graphics memory and takes the canvas out of the page. */
  dispose: () => void;
};

/**
 * A lit 3D scene in a box of the page, shared by every 3D part of the site:
 * the figure of the pain map, the try-on and the piercing map.
 *
 * The model goes into `pivot`. A drag sideways turns it (and, where `tilt`
 * allows, a drag up or down tilts it), a tap picks what is under the finger,
 * and a swipe up or down still scrolls the page. The scene is drawn only when
 * something changes: nothing runs while it stands still or is off the screen.
 *
 * Returns null where the browser cannot draw in 3D.
 */
export function createStage(box: HTMLElement, { eye, spin = true, tilt = 0, still = false }: StageOptions): Stage | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // the light is brought into the screen's range the way film does it: bright skin keeps its colour
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = still
    ? "display:block;width:100%;height:100%;pointer-events:none"
    : // a swipe up or down still scrolls the page; a drag sideways turns the model
      `display:block;width:100%;height:100%;cursor:grab;touch-action:${tilt ? "none" : "pan-y"}`;
  box.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(eye.fov, 1, 0.1, 40);
  const pivot = new Group();
  scene.add(pivot);

  // The lights stay where they are while the model turns under them: a warm
  // key from the visitor's right, a gold rim from behind, a rose fill, and a
  // little light from all around (a room, for what the skin and the eyes reflect).
  const room = new PMREMGenerator(renderer);
  const around = room.fromScene(new RoomEnvironment(), 0.04);
  room.dispose();
  scene.environment = around.texture;
  scene.environmentIntensity = 0.2;
  const key = new DirectionalLight(0xfff1e4, 3.5);
  // the key casts the model's shadows on itself: under the chin, beside the nose, between an arm and the side
  key.castShadow = true;
  const SHADOW_MAP = window.matchMedia("(max-width: 640px)").matches ? 1024 : 2048;
  key.shadow.mapSize.setScalar(SHADOW_MAP);
  key.shadow.bias = -0.0002;
  key.shadow.radius = 2.5;
  const rim = new DirectionalLight(0xf7d54a, 1.6);
  rim.position.set(-2.6, 2.4, -3);
  const fill = new DirectionalLight(0xd9a0b8, 0.42);
  fill.position.set(-2.8, 1.2, 2.2);
  scene.add(key, key.target, rim, fill);
  /** where the key stands from what it lights */
  const KEY = new Vector3(2.1, 1.75, 2.3);
  const KEY_FAR = KEY.length();

  const draw = () => renderer.render(scene, camera);

  // ----- turning -----
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let spinning = spin && !calm;
  let turn: { from: number; to: number; start: number } | null = null;
  /** where the camera stands now, and where it is on its way to */
  let view = { height: eye.height, distance: eye.distance, aside: eye.aside ?? 0 };
  let glide: { from: typeof view; to: typeof view; start: number } | null = null;
  const aim = () => {
    // in a narrow box the camera steps back, so the sides of the model stay in the picture
    camera.position.set(view.aside, view.height, view.distance * Math.max(1, (eye.aspect ?? 0.5) / (camera.aspect || 1)));
    camera.lookAt(view.aside, view.height, 0);
    // The key's shadows are worked out for what is in the picture, so they are
    // finer close in on an ear than on the whole body. (What shadows a place
    // stands between it and the light, so nothing is missed.)
    // Close in they take in more than the picture: a shadow's edge is then as
    // soft as a real one, not as sharp as the picture is close.
    const shown = Math.tan((eye.fov * Math.PI) / 360) * camera.position.z * Math.hypot(1, camera.aspect || 1) * 1.08 + 0.08;
    const seen = Math.max(shown, Math.sqrt(shown * 1.5));
    key.target.position.set(view.aside, view.height, 0);
    key.position.copy(key.target.position).add(KEY);
    Object.assign(key.shadow.camera, { left: -seen, right: seen, top: seen, bottom: -seen, near: KEY_FAR - 2.6, far: KEY_FAR + 2.6 });
    key.shadow.camera.updateProjectionMatrix();
    // a surface is kept out of its own shadow by a few of the shadows' dots, however much they cover
    key.shadow.normalBias = ((seen * 2) / SHADOW_MAP) * 3;
  };
  let inView = true;
  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    frame = 0;
    if (glide) {
      const t = Math.min(1, (now - glide.start) / 700);
      const eased = 1 - (1 - t) ** 3;
      view = {
        height: glide.from.height + (glide.to.height - glide.from.height) * eased,
        distance: glide.from.distance + (glide.to.distance - glide.from.distance) * eased,
        aside: glide.from.aside + (glide.to.aside - glide.from.aside) * eased,
      };
      aim();
      if (t >= 1) glide = null;
    }
    if (turn) {
      const t = Math.min(1, (now - turn.start) / 600);
      pivot.rotation.y = turn.from + (turn.to - turn.from) * (1 - (1 - t) ** 3);
      if (t >= 1) turn = null;
    } else if (spinning) {
      pivot.rotation.y += Math.min(now - (last || now), 50) * 0.00028;
    }
    last = now;
    draw();
    run();
  };
  const run = () => {
    if (frame) return;
    if (!inView || !(turn || spinning || glide)) {
      last = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  const stage: Stage = {
    scene,
    camera,
    canvas,
    pivot,
    targets: [],
    draw,
    turnTo(yaw) {
      spinning = false;
      const from = pivot.rotation.y;
      const full = Math.PI * 2;
      const to = from + ((((yaw - from + Math.PI) % full) + full) % full) - Math.PI;
      if (calm) {
        pivot.rotation.y = to;
        draw();
        return;
      }
      turn = { from, to, start: performance.now() };
      run();
    },
    lookFrom(to, atOnce = false) {
      const next = { height: to.height, distance: to.distance, aside: to.aside ?? 0 };
      if (calm || atOnce) {
        glide = null;
        view = next;
        aim();
        draw();
        return;
      }
      glide = { from: view, to: next, start: performance.now() };
      run();
    },
    onTap: null,
    onHover: null,
    dispose() {
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      for (const [name, handler] of listeners) canvas.removeEventListener(name, handler as EventListener);
      const materials = new Set<Material>();
      scene.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        part.geometry.dispose();
        for (const material of [part.material].flat() as Material[]) materials.add(material);
      });
      for (const material of materials) {
        (material as Material & { map?: Texture | null }).map?.dispose();
        material.dispose();
      }
      around.dispose();
      key.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };

  // ----- pointing -----
  const ray = new Raycaster();
  const hitAt = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      camera,
    );
    return ray.intersectObjects(stage.targets, false)[0] ?? null;
  };

  let drag: { x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null;
  const listeners: [string, (event: PointerEvent) => void][] = still
    ? []
    : [
        [
          "pointerdown",
          (event) => {
            spinning = false;
            turn = null;
            drag = { x: event.clientX, y: event.clientY, yaw: pivot.rotation.y, pitch: pivot.rotation.x, moved: false };
            canvas.setPointerCapture(event.pointerId);
          },
        ],
        [
          "pointermove",
          (event) => {
            if (!drag) {
              if (event.pointerType === "mouse") canvas.style.cursor = stage.onHover?.(hitAt(event)) ? "pointer" : "grab";
              return;
            }
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (Math.abs(dx) > 4 || (tilt && Math.abs(dy) > 4)) drag.moved = true;
            if (!drag.moved) return;
            canvas.style.cursor = "grabbing";
            pivot.rotation.y = drag.yaw + dx * 0.011;
            if (tilt) pivot.rotation.x = Math.min(tilt, Math.max(-tilt, drag.pitch + dy * 0.006));
            draw();
          },
        ],
        [
          "pointerup",
          (event) => {
            const tap = drag && !drag.moved;
            drag = null;
            canvas.style.cursor = "grab";
            if (tap) stage.onTap?.(hitAt(event));
          },
        ],
        [
          "pointercancel",
          () => {
            drag = null;
          },
        ],
        [
          "pointerleave",
          () => {
            stage.onHover?.(null);
          },
        ],
      ];
  for (const [name, handler] of listeners) canvas.addEventListener(name, handler as EventListener);

  // ----- size -----
  const fit = () => {
    const { clientWidth: width, clientHeight: height } = box;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    aim();
    camera.updateProjectionMatrix();
    draw();
  };
  const sized = new ResizeObserver(fit);
  sized.observe(box);
  fit();

  // off the screen the model stands still
  const seen = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    run();
  });
  seen.observe(box);
  run();

  return stage;
}
