import {
  Color,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  TextureLoader,
  type ColorRepresentation,
  type Material,
} from "three";

/** The skin colour a figure has where a page sets none. */
export const SKIN = "#d3a184";

/**
 * A material for the figure's skin, in `colour`. The skin's own shading (the
 * shadow in its creases, the lips, the blush) is in its vertices' colours,
 * which the colour is multiplied by; what a plain material still lacks is
 * added to its shader: the fine grain of the skin's surface, which breaks up
 * the light on it from close by, and a faint unevenness of its colour. Both
 * are worked out from the place on the body, so the skin needs no pictures;
 * the grain fades out with distance, where it would be finer than the
 * screen's dots.
 */
export function skinMaterial(colour: ColorRepresentation = SKIN) {
  const material = new MeshPhysicalMaterial({
    color: colour,
    roughness: 0.5,
    specularIntensity: 0.5,
    // the soft bloom skin has where it turns away from the eye
    sheen: 0.3,
    sheenRoughness: 0.5,
    sheenColor: new Color("#ff9c84"),
    vertexColors: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSkinPlace;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkinPlace = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vSkinPlace;
        float skinHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float skinNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(skinHash(i), skinHash(i + vec3(1, 0, 0)), f.x), mix(skinHash(i + vec3(0, 1, 0)), skinHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(skinHash(i + vec3(0, 0, 1)), skinHash(i + vec3(1, 0, 1)), f.x), mix(skinHash(i + vec3(0, 1, 1)), skinHash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z);
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          // a little more or less blood under the skin from place to place
          float blotch = skinNoise(vSkinPlace * 70.0) * 0.6 + skinNoise(vSkinPlace * 190.0) * 0.4 - 0.5;
          diffuseColor.rgb *= 1.0 + blotch * vec3(0.03, 0.085, 0.095);
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          // how much of the body one dot of the screen covers here, in metres
          float dot_ = max(length(dFdx(vSkinPlace)), length(dFdy(vSkinPlace)));
          float coarse = 1.0 - smoothstep(0.25, 0.7, dot_ / 0.0013);
          float fine = 1.0 - smoothstep(0.25, 0.7, dot_ / 0.00045);
          float height = 0.0;
          if (coarse > 0.0) height += coarse * 0.000055 * skinNoise(vSkinPlace / 0.0013);
          if (fine > 0.0) height += fine * 0.000028 * skinNoise(vSkinPlace / 0.00045 + 7.3);
          if (height > 0.0) {
            vec3 sigmaX = dFdx(-vViewPosition);
            vec3 sigmaY = dFdy(-vViewPosition);
            vec3 r1 = cross(sigmaY, normal);
            vec3 r2 = cross(normal, sigmaX);
            float det = dot(sigmaX, r1);
            if (abs(det) > 1e-12) {
              vec3 grad = (dFdx(height) * r1 + dFdy(height) * r2) / det;
              normal = normalize(normal - grad);
            }
          }
        }`,
      );
  };
  return material;
}

/** The picture the eyes are drawn with: `npm run figure` writes it beside the figures. */
const EYE_FILE = "/models/eye.webp";

/**
 * What the rest of a figure is drawn with, by the name of its mesh
 * (components/three/body.ts, `buildFeatures`): the eyes, the clear shell over
 * each, and its hair. `redraw` is called when the eyes' picture has come.
 */
export function featureMaterials(redraw: () => void): Record<string, Material> {
  const eye = new TextureLoader().load(EYE_FILE, redraw);
  eye.colorSpace = SRGBColorSpace;
  eye.anisotropy = 4;
  const hair = new MeshStandardMaterial({ color: "#3a2a22", roughness: 0.42, vertexColors: true });
  return {
    eyes: new MeshStandardMaterial({ map: eye, roughness: 0.3, vertexColors: true }),
    // the wet, clear shell over each eye: all but unseen, it catches the light
    corneas: new MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.1,
      roughness: 0.03,
      specularIntensity: 1,
      envMapIntensity: 1.6,
      depthWrite: false,
    }),
    // the hair of the head and the brows share a colour; the lashes are darker
    hair,
    brows: hair,
    // the ball inside the woman's bun, which keeps the head from being seen through it
    knot: new MeshStandardMaterial({ color: "#2a1e18", roughness: 0.6 }),
    lashes: new MeshStandardMaterial({ color: "#1c1513", roughness: 0.5, vertexColors: true }),
  };
}
