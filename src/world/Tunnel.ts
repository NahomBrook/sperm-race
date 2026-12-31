import * as THREE from 'three';
import { COURSE_LENGTH, section, wallPoint } from './course';
import { createTissueMaterial } from './tissue';

const RADIAL = 144, CHUNK = 40;

/** Wall mesh in chunks, so off-screen parts are skipped by frustum culling. */
export function createTunnel() {
  const group = new THREE.Group();
  const material = createTissueMaterial();
  const p = new THREE.Vector3(), da = new THREE.Vector3(), ds = new THREE.Vector3(), n = new THREE.Vector3();
  const base = new THREE.Color(), other = new THREE.Color();

  for (let start = -40; start < COURSE_LENGTH + 80; start += CHUNK) {
    const count = (CHUNK + 1) * (RADIAL + 1);
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const index: number[] = [];
    for (let i = 0; i <= CHUNK; i++) {
      const s = start + i;
      const sec = section(s);
      base.setHex(sec.from).lerp(other.setHex(sec.to), sec.t);
      for (let j = 0; j <= RADIAL; j++) {
        const k = i * (RADIAL + 1) + j;
        const a = (j / RADIAL) * Math.PI * 2;
        const ridge = wallPoint(s, a, p);
        wallPoint(s, a + 0.01, da);
        wallPoint(s + 0.05, a, ds);
        // Analytic-style normals: no seams between chunks or around the ring.
        n.crossVectors(ds.sub(p), da.sub(p)).normalize();
        p.toArray(pos, k * 3);
        n.toArray(nor, k * 3);
        const shade = 0.95 + 0.3 * ridge; // slightly lighter fold crests
        uv.set([(j / RADIAL) * 4, s / 20], k * 2);
        col.set([base.r * shade, base.g * shade, base.b * shade], k * 3);
        if (i < CHUNK && j < RADIAL) {
          const up = k + RADIAL + 1;
          index.push(k, up, k + 1, up, up + 1, k + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(index);
    group.add(new THREE.Mesh(geo, material));
  }
  return group;
}
