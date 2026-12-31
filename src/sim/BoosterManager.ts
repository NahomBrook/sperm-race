import * as THREE from 'three';
import { bounds, centreX, centreY } from '../world/course';
import type { Player } from './PlayerController';

// strength = extra speed, time = seconds it lasts.
const KINDS = {
  crystal: { strength: 2, time: 2, colour: 0xffd23a }, // easy, near the middle
  molecule: { strength: 3, time: 2.5, colour: 0x3affc0 },    // risky, against the wall
  cluster: { strength: 1.5, time: 1.5, colour: 0x52c8ff },     // paired: pick a side
};
type Kind = keyof typeof KINDS;
interface Booster { s: number; u: number; v: number; kind: Kind; taken: boolean; mesh: THREE.Group }

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function createBoosters(interval: number) {
  const group = new THREE.Group();
  const glow = document.createElement('canvas');
  glow.width = glow.height = 128;
  const g = glow.getContext('2d')!;
  const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, 'rgba(255,255,255,0.8)');
  fill.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fill;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff';
  g.font = '700 34px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('ATP', 64, 116);
  const labelMap = new THREE.CanvasTexture(glow);

  const gem = new THREE.IcosahedronGeometry(0.38);
  const ball = new THREE.SphereGeometry(0.17, 12, 10);
  const looks = Object.fromEntries(Object.entries(KINDS).map(([kind, k]) => [kind, {
    solid: new THREE.MeshStandardMaterial({ color: k.colour, emissive: k.colour, emissiveIntensity: 0.8, roughness: 0.2, fog: false }),
    halo: new THREE.SpriteMaterial({ map: labelMap, color: k.colour, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  }])) as unknown as Record<Kind, { solid: THREE.Material; halo: THREE.SpriteMaterial }>;

  function build(kind: Kind) {
    const node = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, x: number, y: number, size = 1) => {
      const m = new THREE.Mesh(geo, looks[kind].solid);
      m.position.set(x, y, 0);
      m.scale.setScalar(size);
      node.add(m);
    };
    if (kind === 'crystal') add(gem, 0, 0);
    // Adenosine plus its three phosphates.
    if (kind === 'molecule') { add(gem, -0.4, 0, 0.8); [0, 0.32, 0.64].forEach((x, i) => add(ball, x, i % 2 ? 0.14 : -0.04)); }
    if (kind === 'cluster') { add(ball, -0.2, -0.1, 1.2); add(ball, 0.2, -0.1, 1.2); add(ball, 0, 0.22, 1.2); }
    const halo = new THREE.Sprite(looks[kind].halo);
    halo.scale.setScalar(3);
    node.add(halo);
    return node;
  }

  // A reusable pool: a new wave appears ahead every few seconds.
  const DISTANCE = 40;
  const list: Booster[] = [];
  for (const kind of Object.keys(KINDS) as Kind[]) {
    for (let i = 0; i < 6; i++) {
      const mesh = build(kind);
      mesh.visible = false;
      group.add(mesh);
      list.push({ s: 0, u: 0, v: 0, kind, taken: true, mesh });
    }
  }
  const place = (s: number, angle: number, r: number, kind: Kind) => {
    const free = list.find((b) => b.taken && b.kind === kind);
    if (free) Object.assign(free, { s, u: Math.cos(angle) * r, v: Math.sin(angle) * r, taken: false });
  };

  let timer = 1, wave = 0;
  function spawn(s: number) {
    const angle = rand(0, Math.PI * 2), type = wave++ % 4;
    if (type === 1) { place(s, angle, 0.6, 'cluster'); place(s + 2, angle + Math.PI, 0.6, 'cluster'); }
    else if (type === 3) place(s, angle, 0.9, 'molecule');
    else place(s, angle, rand(0.1, 0.55), 'crystal');
  }
  const reset = () => { list.forEach((b) => (b.taken = true)); timer = 1; };
  /** The next booster a rival could aim for. */
  const ahead = (s: number) => list.find((b) => !b.taken && b.s > s + 1 && b.s < s + 10);

  const stats = { missed: 0 };
  function update(dt: number, t: number, player: Player, rivals: { s: number; x: number; y: number; surge: number; stamina: number; show: number }[]) {
    timer -= dt;
    if (timer <= 0 && player.s < 955) { timer = interval; spawn(player.s + DISTANCE); }
    for (const b of list) {
      const rel = b.s - player.s;
      if (rel < -2 && !b.taken) { b.taken = true; stats.missed++; }
      b.mesh.visible = !b.taken && rel > -5 && rel < 60;
      if (b.taken || rel < -5 || rel > 60) continue;
      const { rx, ry } = bounds(b.s);
      const x = b.u * rx, y = b.v * ry;
      b.mesh.position.set(centreX(b.s) + x, centreY(b.s) + y, -b.s);
      b.mesh.rotation.y = t * 2 + b.s;
      b.mesh.scale.setScalar(1.3 + 0.15 * Math.sin(t * 6 + b.s));

      const k = KINDS[b.kind];
      if (Math.abs(rel) < 0.9 && Math.hypot(x - player.pos.x, y - player.pos.y) < 1.4) {
        b.taken = true;
        player.collect(k.strength, k.time, k.colour);
        continue;
      }
      // Rivals can get there first.
      const thief = rivals.find((r) => r.show > 0.5 && Math.abs(r.s - b.s) < 0.3 && Math.hypot(r.x - x, r.y - y) < 0.55);
      if (thief && rel < 14 && Math.random() < 0.05) {
        b.taken = true;
        thief.surge = k.time;
        thief.stamina = 1;
      }
    }
  }
  return { group, update, ahead, reset, stats };
}
