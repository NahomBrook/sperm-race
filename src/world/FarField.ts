import * as THREE from 'three';
import { bounds, centreX, centreY } from './course';

/** Thousands of distant sperm drawn as GPU points: no per-frame work on the CPU. */
export function createFarField(count: number) {
  const path = new Float32Array(1200 * 4);
  for (let i = 0; i < 1200; i++) {
    const s = i - 40, { rx, ry } = bounds(s);
    path.set([centreX(s), centreY(s), rx, ry], i * 4);
  }
  const tex = new THREE.DataTexture(path, 1200, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;

  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
    seeds.set([Math.cos(a) * r, Math.sin(a) * r, Math.random(), Math.random()], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));

  const uniforms = { uS: { value: 0 }, uT: { value: 0 }, uHeight: { value: 800 }, uPath: { value: tex } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 seed;
      uniform float uS, uT, uHeight;
      uniform sampler2D uPath;
      varying vec2 vDir; varying float vFade, vPhase;
      void main() {
        float rel = 8.0 + mod(seed.z * 64.0 + uT * (seed.w - 0.5) * 3.0, 64.0);
        float s = uS + rel;
        int i = int(floor(s + 40.0));
        vec4 p = mix(texelFetch(uPath, ivec2(clamp(i, 0, 1199), 0), 0),
                     texelFetch(uPath, ivec2(clamp(i + 1, 0, 1199), 0), 0), fract(s + 40.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(p.xy + seed.xy * p.zw, -s, 1.0);
        gl_PointSize = clamp(uHeight * 0.85 / gl_Position.w, 5.0, 52.0);
        float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
        vDir = normalize(gl_Position.xy / gl_Position.w * vec2(aspect, 1.0) + 0.0001);
        vFade = exp(-rel * 0.03) * smoothstep(8.0, 16.0, rel);
        vPhase = seed.z * 40.0;
      }`,
    fragmentShader: `
      uniform float uT;
      varying vec2 vDir; varying float vFade, vPhase;
      void main() {
        // Head towards the distance, wiggling tail towards the viewer.
        vec2 q = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y);
        float along = dot(q, vDir), side = dot(q, vec2(-vDir.y, vDir.x));
        float head = 1.0 - smoothstep(0.1, 0.15, length(vec2(along + 0.28, side * 1.6)));
        float wave = 0.14 * sin(along * 18.0 - uT * 12.0 + vPhase) * (along + 0.2);
        float tail = step(-0.2, along) * step(along, 0.48) * (1.0 - smoothstep(0.035, 0.07, abs(side - wave)));
        float alpha = max(head, tail * 0.75) * min(1.0, vFade * 1.6);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(0.88, 0.92, 1.0, alpha);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.onBeforeRender = (renderer) => { uniforms.uHeight.value = renderer.domElement.height; };

  function update(t: number, playerS: number, rank: number) {
    uniforms.uT.value = t;
    uniforms.uS.value = playerS;
    // The crowd ahead thins as your rank improves.
    const density = THREE.MathUtils.clamp((Math.log10(rank) - 2.3) / 5.7, 0, 1);
    geo.setDrawRange(0, Math.floor(count * density));
  }
  return { points, update };
}
