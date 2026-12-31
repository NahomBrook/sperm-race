import * as THREE from 'three';
import { centreX, centreY, section } from '../world/course';
import type { Player } from '../sim/PlayerController';

/** Third-person follow: trails sideways movement, banks gently, widens with speed. */
export function createCameraRig(camera: THREE.PerspectiveCamera) {
  const offset = new THREE.Vector2();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fov = 70, roll = 0;

  return (dt: number, player: Player) => {
    const ease = 1 - Math.exp(-6 * dt);
    offset.x += (player.pos.x * 0.75 - offset.x) * ease;
    offset.y += (player.pos.y * 0.75 - offset.y) * ease;
    const back = player.s - 6 - player.power * 0.35; // pull back when boosted
    // Look down on the cell so its whole shape shows, without clipping narrow walls.
    const lift = THREE.MathUtils.clamp(section(back).h * 0.62 - offset.y, 0.6, 1.7);
    camera.position.set(centreX(back) + offset.x, centreY(back) + offset.y + lift, -back);
    const ahead = player.s + 9;
    camera.lookAt(centreX(ahead) + offset.x, centreY(ahead) + offset.y * 0.8, -ahead);

    roll += ((calm ? 0 : -player.vel.x * 0.008) - roll) * ease;
    camera.rotateZ(roll);
    // A wider view sells the speed.
    fov += (70 + (player.speed + player.power + player.flow - 7) * 2.5 + player.vel.length() * 0.5 - fov) * ease;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };
}
