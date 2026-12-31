import * as THREE from 'three';
import { CONFIG, isMobile } from './config';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** Radial motion blur: sharp around your cell, streaked towards the edges. */
const BLUR = {
  uniforms: { tDiffuse: { value: null }, amount: { value: 0 } },
  vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float amount; varying vec2 v;
    void main() {
      vec2 d = v - vec2(0.5, 0.45);
      float a = amount * smoothstep(0.18, 0.6, length(d));
      vec4 c = vec4(0.0);
      for (int i = 0; i < 8; i++) c += texture2D(tDiffuse, v - d * a * float(i) / 8.0);
      gl_FragColor = c / 8.0;
    }`,
};

export interface GameScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update(dt: number, time: number): void;
  blur?(): number;
}

/** Owns the renderer, resizing and a fixed-step game loop. */
export class Engine {
  private renderer: THREE.WebGLRenderer;
  private composer?: EffectComposer;
  private blurPass = new ShaderPass(BLUR);
  private last = 0;
  private time = 0;
  private frames = 0;
  private fpsSince = 0;
  private slowSamples = 0;
  private ratio = Math.min(devicePixelRatio, CONFIG.maxPixelRatio);

  constructor(canvas: HTMLCanvasElement, private game: GameScene, private fpsEl: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    if (!isMobile) {
      this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { samples: 2, type: THREE.HalfFloatType }));
      this.composer.addPass(new RenderPass(game.scene, game.camera));
      this.composer.addPass(this.blurPass);
      this.composer.addPass(new OutputPass());
      this.composer.setPixelRatio(this.ratio);
    }
    addEventListener('resize', this.resize);
    this.resize();
  }

  start() {
    this.renderer.setAnimationLoop(this.frame);
  }

  private resize = () => {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.composer?.setSize(innerWidth, innerHeight);
    this.game.camera.aspect = innerWidth / innerHeight;
    this.game.camera.updateProjectionMatrix();
  };

  private frame = (ms: number) => {
    const now = ms / 1000;
    const dt = Math.min(now - (this.last || now), 0.05) * 1.15;
    this.last = now;
    this.time += dt;
    this.game.update(dt, this.time);
    if (this.composer) {
      this.blurPass.uniforms.amount.value = this.game.blur?.() ?? 0;
      this.composer.render();
    } else this.renderer.render(this.game.scene, this.game.camera);

    this.frames++;
    if (now - this.fpsSince >= 0.5) {
      const fps = Math.round(this.frames / (now - this.fpsSince));
      this.fpsEl.textContent = `${fps} FPS at ${this.ratio}x resolution`;
      if (this.ratio <= 1 && fps < 40) this.composer = undefined; // too slow: no blur
      // After 2 s of slow frames, render fewer pixels.
      this.slowSamples = fps < 50 ? this.slowSamples + 1 : 0;
      if (this.slowSamples >= 4 && this.ratio > 1) {
        this.ratio = Math.max(1, this.ratio - 0.25);
        this.renderer.setPixelRatio(this.ratio);
        this.composer?.setPixelRatio(this.ratio);
        this.resize();
        this.slowSamples = 0;
      }
      this.frames = 0;
      this.fpsSince = now;
    }
  };
}
