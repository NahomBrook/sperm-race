import * as THREE from 'three';
import { bounds, centreX, centreY } from '../world/course';
import type { Level } from '../core/difficulty';
import type { Player } from './PlayerController';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Bacteria drifting in your path. Touching one slows you down. */
export function createHazards(level: Level) {
  const skin = new THREE.MeshStandardMaterial({ color: 0x7a2fb8, emissive: 0x3a0a66, roughness: 0.5, fog: false });
  const glowMap = document.createElement('canvas');
  glowMap.width = glowMap.height = 64;
  const g = glowMap.getContext('2d')!;
  g.strokeStyle = '#ff2a2a';
  g.lineWidth = 3;
  g.shadowColor = '#ff2a2a';
  g.shadowBlur = 10;
  g.arc(32, 32, 24, 0, 6.3);
  g.stroke();
  const warning = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowMap), depthWrite: false, fog: false });
  const rod = new THREE.CapsuleGeometry(0.32, 0.7, 6, 12), ball = new THREE.SphereGeometry(0.34, 12, 10);
  const spike = new THREE.ConeGeometry(0.07, 0.35, 5);
  const group = new THREE.Group();

  const pool = Array.from({ length: 16 }, (_, i) => {
    const node = new THREE.Group();
    const part = (geo: THREE.BufferGeometry, x: number, y: number) => {
      const m = new THREE.Mesh(geo, skin);
      m.position.set(x, y, 0);
      node.add(m);
      return m;
    };
    if (i % 2) { part(rod, 0, 0).rotation.z = Math.PI / 2; }
    else { part(ball, -0.3, -0.15); part(ball, 0.3, -0.15); part(ball, 0, 0.3); }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      part(spike, Math.cos(a) * 0.66, Math.sin(a) * 0.55).rotation.z = a - Math.PI / 2;
    }
    const ring = new THREE.Sprite(warning);
    ring.scale.setScalar(2.4);
    node.add(ring);
    node.visible = false;
    group.add(node);
    return { node, s: -100, x: 0, y: 0, live: false };
  });

  let timer = 4;
  function update(dt: number, t: number, player: Player) {
    timer -= dt;
    if (timer <= 0 && player.s < 940) {
      timer = level.germEvery;
      for (let n = 0; n < level.germCount; n++) {
        const free = pool.find((h) => !h.live);
        if (!free) break;
        const s = player.s + 36 + n * 3, { rx, ry } = bounds(s), a = rand(0, 6.3), r = rand(0.1, 0.85);
        // Some are aimed at your current line, so you have to steer.
        const aimed = n === 0 && Math.random() < 0.45;
        Object.assign(free, { s, live: true, x: aimed ? player.pos.x : Math.cos(a) * r * rx, y: aimed ? player.pos.y : Math.sin(a) * r * ry });
      }
    }
    let hit = false;
    for (const h of pool) {
      const rel = h.s - player.s;
      if (h.live && rel < -2) h.live = false;
      h.node.visible = h.live;
      if (!h.live) continue;
      const x = h.x + Math.sin(t * 1.3 + h.s) * 0.5;
      h.node.position.set(centreX(h.s) + x, centreY(h.s) + h.y, -h.s);
      h.node.rotation.z = t + h.s;
      if (Math.abs(rel) < 0.8 && Math.hypot(x - player.pos.x, h.y - player.pos.y) < 1) {
        h.live = false;
        hit = true;
        player.speed = Math.max(4, player.speed - level.germDamage);
        player.boost = 0;
      }
    }
    return hit;
  }
  return { group, update };
}
