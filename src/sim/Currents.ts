import * as THREE from 'three';
import { bounds, centreX, centreY, COURSE_LENGTH } from '../world/course';
import type { Player } from './PlayerController';

const STREAKS = 70, BONUS = 1.4, RADIUS = 0.4;
interface Current { kind: 'stream' | 'cross'; s: number; length: number; u: number; v: number; angle: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Fast streams carry you forward; cross-currents shove you sideways. */
export function createCurrents(push: number) {
  const list: Current[] = [];
  for (let s = 70, i = 0; s < COURSE_LENGTH - 60; s += rand(65, 95), i++) {
    const a = rand(0, 6.3), r = rand(0, 0.55);
    list.push({
      kind: i % 2 ? 'cross' : 'stream', s, length: 35,
      u: Math.cos(a) * r, v: Math.sin(a) * r, angle: rand(0, 6.3),
    });
  }

  // One set of streaks, reused for whichever current is in view.
  const seeds = Array.from({ length: STREAKS }, () => ({ a: rand(0, 6.3), r: Math.sqrt(Math.random()), t: Math.random() }));
  const make = (color: number) => {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(STREAKS * 6), 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
      color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    lines.frustumCulled = false;
    return lines;
  };
  const views = { stream: make(0x8ff4ff), cross: make(0xffa45c) };
  const group = new THREE.Group().add(views.stream, views.cross);

  function draw(c: Current, time: number) {
    const lines = views[c.kind];
    lines.visible = true;
    const p = lines.geometry.attributes.position.array as Float32Array;
    seeds.forEach((q, i) => {
      const speed = c.kind === 'stream' ? 0.5 : 0.1;
      const s = c.s + ((q.t + time * speed) % 1) * c.length;
      const { rx, ry } = bounds(s);
      let u: number, v: number, du = 0, dv = 0, ds = 0;
      if (c.kind === 'stream') {
        u = c.u + Math.cos(q.a) * q.r * RADIUS;
        v = c.v + Math.sin(q.a) * q.r * RADIUS;
        ds = 1.8;
      } else {
        // Streaks sweep across the passage in the direction of the push.
        const along = ((q.r + time * 0.7 + q.t * 3) % 1) * 1.8 - 0.9;
        const across = (q.a / 6.3) * 1.6 - 0.8;
        du = Math.cos(c.angle) * 0.18;
        dv = Math.sin(c.angle) * 0.18;
        u = Math.cos(c.angle) * along - Math.sin(c.angle) * across;
        v = Math.sin(c.angle) * along + Math.cos(c.angle) * across;
      }
      const x = centreX(s) + u * rx, y = centreY(s) + v * ry;
      p.set([x, y, -s, x + du * rx, y + dv * ry, -(s + ds)], i * 6);
    });
    lines.geometry.attributes.position.needsUpdate = true;
  }

  const inStream = (c: Current, s: number, x: number, y: number) => {
    const { rx, ry } = bounds(s);
    return Math.hypot(x / rx - c.u, y / ry - c.v) < RADIUS;
  };

  function update(dt: number, time: number, player: Player, rivals: { s: number; x: number; y: number; du: number; dv: number }[]) {
    views.stream.visible = views.cross.visible = false;
    let flow = 0, notice = '';
    for (const c of list) {
      if (c.s + c.length < player.s - 5 || c.s > player.s + 55) continue;
      draw(c, time);
      const px = Math.cos(c.angle) * push * dt, py = Math.sin(c.angle) * push * dt;
      const within = (s: number) => s > c.s && s < c.s + c.length;
      if (within(player.s)) {
        if (c.kind === 'cross') {
          player.vel.x += px;
          player.vel.y += py;
          notice = 'Cross-current!';
        } else if (inStream(c, player.s, player.pos.x, player.pos.y)) {
          flow = BONUS;
          notice = 'Riding a fast stream';
        }
      }
      for (const r of rivals) {
        if (!within(r.s)) continue;
        if (c.kind === 'cross') { r.du += px * 0.6; r.dv += py * 0.6; }
        else if (inStream(c, r.s, r.x, r.y)) r.s += BONUS * dt;
      }
    }
    player.flow += (flow - player.flow) * Math.min(1, 4 * dt);
    return notice;
  }

  /** A stream that rivals can steer into. */
  const stream = (s: number) => list.find((c) => c.kind === 'stream' && s > c.s - 8 && s < c.s + c.length);
  return { group, update, stream };
}
