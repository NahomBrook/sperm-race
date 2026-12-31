import * as THREE from 'three';
import type { Controls } from '../ui/Controls';
import type { Level } from '../core/difficulty';
import { bounds, centreX, centreY } from '../world/course';
import { createSpermGeometry, createSpermMaterial } from '../world/sperm';

const ACCEL = 34;

/** The player's sperm: thrust against viscous drag, so it glides and settles. */
export function createPlayer(controls: Controls, level: Level) {
  const beat = { value: 0 };
  const geo = createSpermGeometry();
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
  const material = createSpermMaterial(beat, 0xffc21a);
  material.color.set(0xffdc8a);
  material.emissive.set(0x6a3a0c);
  const mesh = new THREE.InstancedMesh(geo, material, 1);
  mesh.frustumCulled = false;

  // Soft gold halo: your cell is findable at a glance, even in a crowd.
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const g = glow.getContext('2d')!;
  const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, 'rgba(255,205,90,1)');
  fill.addColorStop(1, 'rgba(255,170,30,0)');
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glow), blending: THREE.AdditiveBlending,
    opacity: 0.4, depthWrite: false,
  }));
  halo.scale.setScalar(1.9);
  mesh.add(halo);

  const body = new THREE.Object3D();
  const pos = new THREE.Vector2(0, -0.8);
  const vel = new THREE.Vector2();
  // speed = cruising pace; power = the extra from ATP, which ramps in and fades out.
  const state = { s: 0, speed: 7, power: 0, boost: 0, strength: 0, flow: 0 };
  const boostColour = new THREE.Color();
  const gold = new THREE.Color(0xffffff);

  function collect(strength: number, seconds: number, colour: number) {
    state.strength = state.boost > 0 ? Math.max(state.strength, strength) : strength; // no stacking
    state.boost = Math.max(state.boost, seconds);
    boostColour.set(colour);
  }

  function update(dt: number, time: number) {
    const input = controls.read();
    vel.x += input.x * ACCEL * (1 + state.power * 0.08) * dt;
    vel.y += input.y * ACCEL * dt;
    vel.multiplyScalar(Math.exp(-level.drag * 1.35 * dt));
    pos.addScaledVector(vel, dt);

    state.boost = Math.max(0, state.boost - dt);
    const target = state.boost > 0 ? state.strength : 0;
    state.power += (target - state.power) * Math.min(1, (target > state.power ? 6 : 1.8) * dt);
    state.s += (state.speed + state.power + state.flow) * dt;

    // Stay inside the walls, sliding along them.
    const { rx, ry } = bounds(state.s);
    const over = Math.hypot(pos.x / rx, pos.y / ry);
    // Clean swimming builds back to top speed; scraping the wall bleeds it off.
    state.speed += (7 - state.speed) * Math.min(1, level.recovery * dt);
    if (over > 1) {
      state.speed = Math.max(5, state.speed - level.wallCost * dt);
      pos.divideScalar(over);
      vel.multiplyScalar(0.9);
    }

    // The tail beats harder while steering.
    beat.value += dt * (1 + 0.5 * Math.hypot(input.x, input.y) + state.power * 0.5);

    const s = state.s;
    body.position.set(centreX(s) + pos.x, centreY(s) + pos.y + Math.sin(time * 1.7) * 0.05, -s);
    // Point along the bend of the course, then lean into the steering.
    const slopeX = centreX(s + 1) - centreX(s), slopeY = centreY(s + 1) - centreY(s);
    body.rotation.set(
      Math.atan(slopeY) + vel.y * 0.07,
      -Math.atan(slopeX) - vel.x * 0.08 + Math.sin(beat.value * 13) * 0.05,
      0, 'YXZ',
    );
    body.scale.setScalar(1.7);
    halo.position.copy(body.position).z += 0.4;
    const flare = Math.min(1, state.power / 2.5);
    halo.material.color.copy(gold).lerp(boostColour, flare);
    halo.material.opacity = 0.4 + flare * 0.4;
    halo.scale.setScalar(1.9 + state.power * 0.45);
    body.updateMatrix();
    mesh.setMatrixAt(0, body.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  return Object.assign(state, { mesh, pos, vel, update, collect });
}
export type Player = ReturnType<typeof createPlayer>;
