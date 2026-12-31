import * as THREE from 'three';

/** Shape of the course. s = distance swum. Compressed and widened for gameplay. */
export const COURSE_LENGTH = 1000;

const weights = (_s: number) => [0, 0, 0, 1];
const DEPTHS = [0.16, 0.05, 0.24, 0.28];
/** Fold layouts: palm-like cervical, soft uterine, few tubal, frilled ampullary. */
const FOLDS = [
  (a: number, s: number) => a * 10 + 2.2 * Math.sin(s * 0.3),
  (a: number, s: number) => a * 5 + s * 0.12 + 1.5 * Math.sin(s * 0.05),
  (a: number, s: number) => a * 5 + s * 0.04,
  (a: number, s: number) => a * 14 + 2.5 * Math.sin(s * 0.22 + a * 3),
];

export const section = (_s: number) => ({ w: 7.8, h: 7.8, from: 0xc05659, to: 0xc05659, t: 0 });

/** Centreline; the tube winds more than the cervix and uterus. */
export const centreX = (s: number) => 4 * Math.sin(s / 70) + 5 * Math.sin((s - 520) / 28);
export const centreY = (s: number) => 2.5 * Math.sin(s / 95);

/** Point on the wall, plus how far up a fold it is (0..1). */
export function wallPoint(s: number, a: number, out: THREE.Vector3) {
  const { w, h } = section(s);
  const wt = weights(s);
  let depth = 0, total = 0;
  for (let i = 0; i < 4; i++) {
    if (wt[i] <= 0) continue;
    const ridge = (0.5 + 0.5 * Math.sin(FOLDS[i](a, s))) ** 2;
    depth += wt[i] * DEPTHS[i] * ridge;
    total += wt[i] * ridge;
  }
  const swell = 1 + 0.1 * Math.sin(a * 7 + (s * Math.PI) / 20) + 0.06 * Math.sin(a * 13 - (s * Math.PI * 3) / 20);
  const k = swell * (1 - depth);
  out.set(centreX(s) + Math.cos(a) * w * k, centreY(s) + Math.sin(a) * h * k, -s);
  return total;
}

/** Safe swimming area as ellipse radii around the centreline. */
export function bounds(s: number) {
  const { w, h } = section(s);
  const wt = weights(s);
  const inner = 0.74 - wt.reduce((sum, v, i) => sum + v * DEPTHS[i], 0);
  return { rx: w * inner, ry: h * inner };
}

