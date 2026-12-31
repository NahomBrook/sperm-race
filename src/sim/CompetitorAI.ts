import * as THREE from 'three';
import { bounds, centreX, centreY } from '../world/course';
import { createSpermGeometry, createSpermMaterial } from '../world/sperm';
import type { Player } from './PlayerController';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

interface Rival {
  s: number; u: number; v: number;        // distance, position in cross-section (-1..1)
  du: number; dv: number;                 // sideways velocity, world units/s
  tu: number; tv: number;                 // steering target
  x: number; y: number;                   // cached world offset from centreline
  speed: number; cruise: number; stamina: number; surge: number;
  aggression: number; social: number; think: number; scale: number; phase: number; key: number; show: number;
}

/** Every visible rival steers, groups, surges, tires and collides. */
export function createRivals(
  count: number,
  goal: (s: number) => { u: number; v: number } | undefined,
  pace: number,
  aggression: number,
) {
  const time = { value: 0 };
  const geo = createSpermGeometry();
  const rivals: Rival[] = Array.from({ length: count }, () => {
    const s = rand(-8, 55);
    return {
      s, u: rand(-0.8, 0.8), v: rand(-0.6, 0.6), du: 0, dv: 0, tu: 0, tv: 0, x: 0, y: 0,
      speed: 7, cruise: rand(6.2, 8.2) + pace, stamina: rand(0.6, 1), surge: 0,
      aggression: Math.random() * aggression, social: Math.random(), think: Math.random(),
      scale: rand(0.65, 0.9), phase: rand(0, 6.3), key: Math.random(), show: 1,
    };
  });
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(Float32Array.from(rivals, (r) => r.phase), 1));
  const mesh = new THREE.InstancedMesh(geo, createSpermMaterial(time), count);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  
  function think(r: Rival, rel: number) {
    r.think = rand(0.3, 0.9);
    if (r.stamina > 0.4 && Math.random() < r.aggression * (rel < 0 ? 0.5 : 0.2)) r.surge = rand(1, 2.2);
    const leader = Math.random() < r.social * 0.6
      ? rivals.find((o) => o !== r && o.s > r.s + 1 && o.s < r.s + 6)
      : undefined;
    r.tu = leader ? leader.u + rand(-0.1, 0.1) : rand(-0.85, 0.85);
    r.tv = leader ? leader.v + rand(-0.1, 0.1) : rand(-0.85, 0.85);
    // Greedier cells go for ATP they can see ahead.
    const food = Math.random() < r.aggression * 0.2 ? goal(r.s) : undefined;
    if (food) { r.tu = food.u; r.tv = food.v; }
  }

  function update(dt: number, t: number, player: Player, rank: number) {
    time.value = t;
    // Fewer anonymous rivals as your rank improves; none inside the top 100.
    const crowd = THREE.MathUtils.clamp((Math.log10(rank) - 2) / 2.5, 0, 1);
    const nearFront = rank < 500; // only tracked contenders should be ahead now
    for (const r of rivals) {
      let rel = r.s - player.s;
      // Recycle: stragglers return ahead (slower), runaways return behind (faster).
      if (Math.abs(rel) > 100) r.s = player.s + rand(-8, 50);
      else if (rel < -12 && !nearFront) { r.s = player.s + rand(35, 60); r.cruise = rand(5.8, 7) + pace; }
      else if (rel > 62) { r.s = player.s + rand(-11, -8); r.cruise = rand(7.6, 8.8) + pace; }
      if (nearFront) r.cruise = Math.min(r.cruise, player.speed - 0.4);
      rel = r.s - player.s;

      if ((r.think -= dt) <= 0) think(r, rel);
      r.surge = Math.max(0, r.surge - dt);
      r.stamina = THREE.MathUtils.clamp(r.stamina + (r.surge > 0 ? -0.3 : 0.1) * dt, 0, 1);
      if (r.stamina < 0.15) r.surge = 0;
      const want = r.cruise + (r.surge > 0 ? 1.8 : 0) - (r.stamina < 0.25 ? 1.2 : 0);
      r.speed += (want - r.speed) * Math.min(1, 2 * dt);
      r.s += r.speed * dt;

      const { rx, ry } = bounds(r.s);
      r.du += THREE.MathUtils.clamp((r.tu - r.u) * rx, -2, 2) * 4 * dt;
      r.dv += THREE.MathUtils.clamp((r.tv - r.v) * ry, -2, 2) * 4 * dt;
      const drag = Math.exp(-3 * dt);
      r.du *= drag;
      r.dv *= drag;
      r.x = r.u * rx + r.du * dt;
      r.y = r.v * ry + r.dv * dt;
    }

    // Keep rivals from overlapping each other.
    for (let i = 0; i < count; i++) {
      const a = rivals[i];
      for (let j = i + 1; j < count; j++) {
        const b = rivals[j];
        if (Math.abs(a.s - b.s) > 1) continue;
        const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
        if (d > 0.55 || d === 0) continue;
        const f = ((0.55 - d) / d) * 12 * dt;
        a.du += dx * f; a.dv += dy * f;
        b.du -= dx * f; b.dv -= dy * f;
      }
    }

    rivals.forEach((r, i) => {
      const rel = r.s - player.s;
      r.show += ((r.key < crowd ? 1 : 0) - r.show) * Math.min(1, 3 * dt);
      // Contact with the player shoves both and costs speed. Cells behind also give the camera room.
      const dx = r.x - player.pos.x, dy = r.y - player.pos.y, d = Math.hypot(dx, dy) || 0.01;
      const reach = rel < -0.8 ? 1.3 : 0.6;
      if (r.show > 0.5 && rel > -7 && rel < 0.8 && d < reach) {
        const f = ((reach - d) / d) * 14 * dt;
        r.du += dx * f; r.dv += dy * f;
        if (rel > -0.8) {
          player.vel.x -= dx * f; player.vel.y -= dy * f;
          player.speed = Math.max(5.8, player.speed - 3 * aggression * dt);
        }
      }

      const { rx, ry } = bounds(r.s);
      r.u = THREE.MathUtils.clamp(r.x / rx, -0.95, 0.95);
      r.v = THREE.MathUtils.clamp(r.y / ry, -0.95, 0.95);
      dummy.position.set(centreX(r.s) + r.u * rx, centreY(r.s) + r.v * ry, -r.s);
      const slope = centreX(r.s + 1) - centreX(r.s);
      dummy.rotation.set(r.dv * 0.1, -Math.atan(slope) - r.du * 0.12 + Math.sin(t * 13 - r.phase) * 0.08, 0, 'YXZ');
      dummy.scale.setScalar(r.scale * r.show);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, update, list: rivals };
}
