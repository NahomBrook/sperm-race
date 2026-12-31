import * as THREE from 'three';
import { CONFIG, isMobile } from './config';

export interface GameScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update(dt: number, time: number): void;
}

/** Owns the renderer, resizing and a fixed-step game loop. */
export class Engine {
  private renderer: THREE.WebGLRenderer;
  private last = 0;
  private acc = 0;
  private time = 0;
  private frames = 0;
  private fpsSince = 0;
  private slowSamples = 0;
  private ratio = Math.min(devicePixelRatio, CONFIG.maxPixelRatio);

  constructor(canvas: HTMLCanvasElement, private game: GameScene, private fpsEl: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    addEventListener('resize', this.resize);
    this.resize();
  }

  start() {
    this.renderer.setAnimationLoop(this.frame);
  }

  private resize = () => {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.game.camera.aspect = innerWidth / innerHeight;
    this.game.camera.updateProjectionMatrix();
  };

  private frame = (ms: number) => {
    const now = ms / 1000;
    // Clamp so a backgrounded tab does not fast-forward the race.
    this.acc += Math.min(now - (this.last || now), 0.1);
    this.last = now;
    while (this.acc >= CONFIG.fixedStep) {
      this.time += CONFIG.fixedStep;
      this.game.update(CONFIG.fixedStep, this.time);
      this.acc -= CONFIG.fixedStep;
    }
    this.renderer.render(this.game.scene, this.game.camera);

    this.frames++;
    if (now - this.fpsSince >= 0.5) {
      const fps = Math.round(this.frames / (now - this.fpsSince));
      this.fpsEl.textContent = `${fps} FPS at ${this.ratio}x resolution`;
      // After 2 s of slow frames, render fewer pixels.
      this.slowSamples = fps < 50 ? this.slowSamples + 1 : 0;
      if (this.slowSamples >= 4 && this.ratio > 1) {
        this.ratio = Math.max(1, this.ratio - 0.25);
        this.renderer.setPixelRatio(this.ratio);
        this.resize();
        this.slowSamples = 0;
      }
      this.frames = 0;
      this.fpsSince = now;
    }
  };
}
