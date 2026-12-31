import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { centreX, centreY, COURSE_LENGTH, wallPoint } from './course';

/** Sagging translucent strands anchored to the walls, densest in the cervix. */
export function createMucus() {
  const strands: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 130; i++) {
    const s = Math.random() * (i < 60 ? 220 : COURSE_LENGTH);
    const a = Math.random() * Math.PI * 2;
    const from = new THREE.Vector3(), to = new THREE.Vector3();
    const end = s + 3 + Math.random() * 6;
    wallPoint(s, a, from);
    wallPoint(end, a + 0.8 + Math.random() * 1.2, to);
    const m = (s + end) / 2;
    const sag = from.clone().lerp(to, 0.5).lerp(new THREE.Vector3(centreX(m), centreY(m), -m), 0.25);
    const curve = new THREE.QuadraticBezierCurve3(from, sag, to);
    strands.push(new THREE.TubeGeometry(curve, 24, 0.02 + Math.random() * 0.05, 5));
  }
  const mesh = new THREE.Mesh(mergeGeometries(strands)!, new THREE.MeshStandardMaterial({
    color: 0xffd9d0, emissive: 0x5a2a2c, roughness: 0.1,
    transparent: true, opacity: 0.22, depthWrite: false,
  }));
  return mesh;
}
