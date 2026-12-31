import * as THREE from 'three';

/** Streaks that rush past the camera while boosted. */
export function createSpeedLines() {
  const COUNT = 90;
  const pos = new Float32Array(COUNT * 6);
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2, r = 1.8 + Math.random() * 3, z = -Math.random() * 30;
    pos.set([Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z - 1.6], i * 6);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const material = new THREE.LineBasicMaterial({
    color: 0xbfefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, material);
  lines.frustumCulled = false;

  function update(dt: number, camera: THREE.Camera, power: number) {
    lines.visible = power > 0.1;
    if (!lines.visible) return;
    material.opacity = Math.min(0.5, power * 0.14);
    lines.position.copy(camera.position);
    lines.quaternion.copy(camera.quaternion);
    for (let i = 2; i < pos.length; i += 6) {
      let z = pos[i] + dt * 45;
      if (z > 0) z -= 30;
      pos[i] = z;
      pos[i + 3] = z - 1.6;
    }
    geo.attributes.position.needsUpdate = true;
  }
  return { lines, update };
}
