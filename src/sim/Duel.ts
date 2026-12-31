import * as THREE from 'three';
import { centreX, centreY } from '../world/course';
import { createSpermGeometry, createSpermMaterial } from '../world/sperm';
import { sfx } from '../ui/sound';
import type { Player } from './PlayerController';

/** Head-to-head moments: swat rivals who come alongside, then mash for the final sprint. */
export function createDuel(player: Player, rivals: string[], onStart: () => void, onHurt: () => void) {
  const box = document.querySelector<HTMLElement>('#duel')!, label = box.querySelector('p')!, button = box.querySelector('button')!;
  const time = { value: 0 }, geo = createSpermGeometry();
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
  const mesh = new THREE.InstancedMesh(geo, createSpermMaterial(time, 0xff3020), 1);
  mesh.frustumCulled = false;
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const g = canvas.getContext('2d')!, tag = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tag, depthTest: false }));
  sprite.scale.set(2, 0.5, 1);
  const group = new THREE.Group().add(mesh, sprite);
  group.visible = false;

  const body = new THREE.Object3D();
  let next = 14, age = 0, side = 1, state: 'idle' | 'attack' | 'flung' | 'sprint' = 'idle';
  const press = () => {
    if (state === 'attack') {
      state = 'flung'; age = 0; box.style.display = 'none';
      player.collect(2.5, 2, 0xff6040);
      sfx.hit();
    } else if (state === 'sprint') { player.collect(3, 0.45, 0xff6040); sfx.pop(); }
  };
  button.onpointerdown = press;
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && state !== 'idle') { e.preventDefault(); press(); } });
  const show = (text: string, action: string) => { label.textContent = text; button.textContent = action; box.style.display = 'block'; };

  function update(dt: number, t: number) {
    time.value = t;
    if (player.s > 900 && state !== 'sprint') {
      state = 'sprint'; group.visible = false;
      show('FINAL SPRINT!', 'TAP FAST! (Space)');
    }
    if (state === 'idle' && (next -= dt) <= 0 && player.s < 860) {
      state = 'attack'; age = 0; side = Math.random() < 0.5 ? -1 : 1;
      const name = rivals[Math.floor(Math.random() * rivals.length)];
      g.clearRect(0, 0, 256, 64);
      g.font = '900 40px system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#900'; g.lineWidth = 8;
      g.strokeText(name, 128, 46); g.fillText(name, 128, 46);
      tag.needsUpdate = true;
      group.visible = true;
      show(`${name} is shoving you!`, 'SLAP HIM! (Space)');
      onStart();
    }
    if (state !== 'attack' && state !== 'flung') return;
    age += dt;
    if (state === 'attack' && age > 2.6) {
      state = 'flung'; age = 0; box.style.display = 'none';
      player.speed = Math.max(4, player.speed - 2);
      player.vel.x -= side * 7;
      onHurt();
    }
    // Closes in while attacking; tumbles away behind once it is over.
    const away = state === 'flung' ? age * 4 : 0;
    const gap = state === 'attack' ? Math.max(0.8, 2.4 - age * 0.7) : 0.9 + away;
    const s = player.s - away;
    body.position.set(centreX(s) + player.pos.x + side * gap, centreY(s) + player.pos.y + 0.2, -s);
    body.rotation.set(0, state === 'flung' ? age * 8 : side * 0.15 + Math.sin(t * 16) * 0.12, 0);
    body.scale.setScalar(1.5);
    body.updateMatrix();
    mesh.setMatrixAt(0, body.matrix);
    mesh.instanceMatrix.needsUpdate = true;
    sprite.position.set(body.position.x, body.position.y + 0.7, body.position.z);
    if (state === 'flung' && age > 1.2) { state = 'idle'; group.visible = false; next = 14 + Math.random() * 8; }
  }
  const stop = () => { box.style.display = 'none'; };
  return { group, update, stop };
}
