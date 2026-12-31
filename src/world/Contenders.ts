import * as THREE from 'three';
import type { Population } from '../sim/Population';
import { bounds, centreX, centreY } from './course';
import { createSpermGeometry, createSpermMaterial } from './sperm';

/** Draws whichever of the 100 tracked contenders are near the player. */
export function createContenders(population: Population) {
  const time = { value: 0 };
  const geo = createSpermGeometry();
  const list = population.elites;
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(Float32Array.from(list, (e) => e.phase), 1));
  const mesh = new THREE.InstancedMesh(geo, createSpermMaterial(time), list.length);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();

  let show = 0;
  function update(dt: number, t: number, playerS: number, rank: number) {
    // Contenders appear once you are close enough to the front to race them.
    show += ((rank < 500 ? 1 : 0) - show) * Math.min(1, 2 * dt);
    time.value = t;
    let shown = 0;
    list.forEach((e, i) => {
      const s = population.eliteS[i], rel = s - playerS;
      if (show < 0.02 || rel < -8 || rel > 60) return;
      const { rx, ry } = bounds(s);
      const u = e.u + 0.2 * Math.sin(t * e.wave * 3 + e.phase), v = e.v + 0.2 * Math.cos(t * e.wave * 2 + e.phase);
      dummy.position.set(centreX(s) + u * rx, centreY(s) + v * ry, -s);
      dummy.rotation.set(0, -Math.atan(centreX(s + 1) - centreX(s)), 0);
      dummy.scale.setScalar(0.85 * show);
      dummy.updateMatrix();
      // aPhase follows the slot rather than the cell, which is not noticeable.
      mesh.setMatrixAt(shown++, dummy.matrix);
    });
    mesh.count = shown;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}
