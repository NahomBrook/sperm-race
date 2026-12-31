import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Colours every vertex; `pick` chooses by position along the body. */
function paint(geo: THREE.BufferGeometry, pick: (z: number) => number) {
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) c.setHex(pick(p.getZ(i))).toArray(colors, i * 3);
  return geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** A tube along +z. */
function tube(from: number, to: number, r0: number, r1: number, radial: number, segments: number) {
  return new THREE.CylinderGeometry(r1, r0, to - from, radial, segments, true)
    .rotateX(Math.PI / 2)
    .translate(0, 0, (from + to) / 2);
}

/** Flattened oval head with acrosome cap, neck, ribbed midpiece, tapered tail. Faces -z. */
export function createSpermGeometry() {
  const head = paint(
    new THREE.SphereGeometry(1, 20, 16).scale(0.1, 0.065, 0.135),
    (z) => (z < -0.01 ? 0xbfd8e6 : 0xf3e3d3), // acrosome, then nucleus
  );
  const neck = paint(tube(0.12, 0.15, 0.036, 0.032, 8, 2), () => 0xe8cbb4);

  // Midpiece: ridges suggest the spiral of mitochondria that makes ATP.
  const mid = tube(0.15, 0.43, 0.047, 0.034, 10, 36);
  const p = mid.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.22 * Math.sin(p.getZ(i) * 160 + Math.atan2(p.getY(i), p.getX(i)));
    p.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
  mid.computeVertexNormals();
  paint(mid, () => 0xf0b27a);

  const tail = paint(tube(0.43, 1.75, 0.029, 0.008, 6, 48), () => 0xf1d9cc);
  return mergeGeometries([head, neck, mid, tail])!;
}

/** Bends the tail on the GPU with a wave travelling from neck to tip. */
export function createSpermMaterial(time: { value: number }, rim = 0x9fc4ff) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.3, emissive: 0x5c4038,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uRim = { value: new THREE.Color(rim) };
    shader.fragmentShader = 'uniform vec3 uRim;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      totalEmissiveRadiance += uRim * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.5);
    `);
    shader.vertexShader = 'uniform float uTime;\nattribute float aPhase;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position);
        float amp = smoothstep(0.1, 1.75, position.z);
        float w = position.z * 5.5 - uTime * 13.0 + aPhase;
        transformed.x += sin(w) * amp * 0.2;
        transformed.y += cos(w) * amp * 0.07;
      `);
  };
  return mat;
}
