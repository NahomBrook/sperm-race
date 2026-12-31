import * as THREE from 'three';
import { CONFIG } from '../core/config';
import type { GameScene } from '../core/Engine';
import type { Controls } from '../ui/Controls';
import { createPlayer } from '../sim/PlayerController';
import { createRivals } from '../sim/CompetitorAI';
import { createPopulation, TOTAL } from '../sim/Population';
import { createContenders } from './Contenders';
import { createFarField } from './FarField';
import { createBoosters } from '../sim/BoosterManager';
import { createSpeedLines } from '../fx/SpeedLines';
import { createCurrents } from '../sim/Currents';
import type { Level } from '../core/difficulty';
import { createRaceMap } from '../ui/RaceMap';
import { RIVALS, showEnding } from '../ui/Intro';
import { createRaceEvents } from '../sim/RaceEvents';
import { createDirector } from '../ui/voice';
import { play } from '../ui/clips';
import { intensity, music, sfx } from '../ui/sound';
import { createHazards } from '../sim/Hazards';
import { createDuel } from '../sim/Duel';
import { createCameraRig } from '../fx/CameraRig';
import { createTunnel } from './Tunnel';
import { createMucus } from './mucus';
import { createEgg } from './Egg';
import { centreX, centreY, COURSE_LENGTH } from './course';

/** Soft round debris that travels with the camera. */
function createDust(count: number) {
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const ctx = dot.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 6;
    pts.set([Math.cos(a) * r, Math.sin(a) * r, -Math.random() * 60], i * 3);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffc8b8, map: new THREE.CanvasTexture(dot), size: 0.08,
    transparent: true, opacity: 0.45, depthWrite: false,
  }));
  points.frustumCulled = false;
  const update = (dt: number) => {
    for (let i = 2; i < pts.length; i += 3) {
      pts[i] += dt * 6;
      if (pts[i] > -1) pts[i] -= 59;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return { points, update };
}

/** Phase 8: difficulty levels and currents. */
export function createTestScene(controls: Controls, level: Level): GameScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a0710);
  scene.fog = new THREE.FogExp2(0x2a0710, 0.028);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 300);

  const player = createPlayer(controls, level);
  const boosters = createBoosters(level.atpEvery);
  const currents = createCurrents(level.crossPush);
  const speedLines = createSpeedLines();
  const rivals = createRivals(
    Math.round(CONFIG.rivalCount * level.density),
    (s) => boosters.ahead(s) ?? currents.stream(s),
    level.pace,
    level.aggression,
  );
  const population = createPopulation(level.pace, level.leaderTime);
  const contenders = createContenders(population);
  const far = createFarField(CONFIG.farCount);
  let lastS = 0, nextText = 0;
  const dust = createDust(CONFIG.particleCount);
  const follow = createCameraRig(camera);
  const lamp = new THREE.PointLight(0xffb09a, 350, 70);
  const goal = new THREE.PointLight(0xfff0c8, 600, 90);
  scene.add(
    createTunnel(), createMucus(), contenders.mesh, far.points, boosters.group, speedLines.lines, currents.group, player.mesh, rivals.mesh, dust.points,
    new THREE.HemisphereLight(0xffc4b8, 0x3a0815, 0.8), lamp, goal,
  );

  const egg = createEgg();
  egg.group.position.set(centreX(COURSE_LENGTH + 6), centreY(COURSE_LENGTH + 6), -(COURSE_LENGTH + 6));
  scene.add(egg.group);
  const map = createRaceMap();
  let over = false;
  const say = createDirector();
  const events = createRaceEvents(say);
  const hazards = createHazards(level);
  scene.add(hazards.group);
  const flash = document.querySelector<HTMLElement>('#flash')!;
  let lastBoost = 0;
  music('race');
  let shake = 0;
  const jolt = () => {
    shake = 0.4;
    sfx.hit();
    flash.classList.remove('on');
    void flash.offsetWidth;
    flash.classList.add('on');
  };
  const rival = RIVALS[Math.floor(Math.random() * RIVALS.length)];
  const count = document.querySelector<HTMLElement>('#count')!;
  let wait = 3.2, shown = '';
  const finish = () => {
    over = true;
    duel.stop();
    const leader = population.eliteS.reduce((a, b) => Math.max(a, b), 0);
    const won = player.s >= COURSE_LENGTH && leader <= player.s;
    // If a rival got there first, cut to the egg.
    if (!won) {
      camera.position.set(centreX(989), centreY(989) + 1, -989);
      camera.lookAt(egg.group.position);
    }
    // A moment with the egg before the story continues.
    setTimeout(() => showEnding(won, Math.max(2, population.rank), rival), 3500);
  };

  const label = document.querySelector<HTMLElement>('#section')!;
  const duel = createDuel(player, RIVALS, () => say('DUEL', performance.now() / 1000, true), jolt);
  scene.add(duel.group);

  return {
    blur: () => (over ? 0 : 0.035 + player.power * 0.025),
    scene,
    camera,
    update(dt, t) {
      egg.update(t);
      if (over) { camera.position.lerp(egg.group.position, dt * 0.06); return; }
      // Countdown: the scene is drawn but nothing moves until GO.
      if (wait > -1) {
        wait -= dt;
        const word = wait > 3 ? '' : wait > 0 ? String(Math.ceil(wait)) : wait > -1 ? 'GO!' : '';
        if (word !== shown) {
          count.textContent = shown = word;
          if (word) play(`count-${word === 'GO!' ? 0 : word}`);
        }
        if (wait > 0) dt = 0;
      }
      player.update(dt, t);
      if (player.s < lastS) { population.time = 0; boosters.reset(); } // the course looped
      lastS = player.s;
      population.update(dt, player.s);
      rivals.update(dt, t, player, population.rank);
      contenders.update(dt, t, player.s, population.rank);
      far.update(t, player.s, population.rank);
      boosters.update(dt, t, player, rivals.list);
      const notice = currents.update(dt, t, player, rivals.list);
      if (hazards.update(dt, t, player)) {
        jolt();
        say('BACTERIA', t, true);
      }
      if (wait <= 0) duel.update(dt, t);
      if (player.boost > lastBoost + 0.3) sfx.atp();
      lastBoost = player.boost;
      intensity(Math.min(1, player.s / 950));
      follow(dt, player);
      shake *= Math.exp(-7 * dt);
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      speedLines.update(dt, camera, player.power);
      dust.update(dt);
      dust.points.position.copy(camera.position);
      lamp.position.set(camera.position.x + 2, camera.position.y + 2, -player.s);
      const g = player.s + 45;
      goal.position.set(centreX(g), centreY(g), -g);

      const leader = population.eliteS.reduce((a, b) => Math.max(a, b), 0);
      if (player.s >= COURSE_LENGTH || leader >= COURSE_LENGTH) finish();
      if (t >= nextText || over) {
        if (wait <= -1 && !over) {
          events({
            t, rank: population.rank, s: player.s, leader, boost: player.boost,
            missed: boosters.stats.missed, speed: player.speed, notice,
          });
        }
        map(player.s, population.eliteS);
        nextText = t + 0.12; // limit DOM writes
        const n = (x: number) => x.toLocaleString('en-US');
        label.textContent = `Position #${n(population.rank)} / ${n(TOTAL)}\nSpeed ${Math.round((player.speed + player.power + player.flow) * 10)} μm/s\n${level.name}. Rival to beat: ${rival}\n${notice}`;
      }
    },
  };
}
