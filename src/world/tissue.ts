import * as THREE from 'three';
import { isMobile } from '../core/config';

const SIZE = 512;

/** Draws a tileable canvas by repeating each shape across the edges. */
function tile(background: string, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d')!;
  g.fillStyle = background;
  g.fillRect(0, 0, SIZE, SIZE);
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
    g.setTransform(1, 0, 0, 1, dx, dy);
    draw(g);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Same sequence on every pass, so the nine copies line up. */
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function blob(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${rgb},${alpha})`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Mottled mucosa with branching capillaries. */
function colourMap() {
  const tex = tile('#e6d6d6', (g) => {
    const rnd = seeded(7);
    for (let i = 0; i < 260; i++) {
      blob(g, rnd() * SIZE, rnd() * SIZE, 8 + rnd() * 40, rnd() < 0.5 ? '120,20,40' : '255,235,225', 0.3);
    }
    g.lineCap = 'round';
    const vessel = (x: number, y: number, angle: number, width: number) => {
      while (width > 0.5) {
        g.beginPath();
        g.moveTo(x, y);
        angle += (rnd() - 0.5) * 0.9;
        x += Math.cos(angle) * 11;
        y += Math.sin(angle) * 11;
        g.lineTo(x, y);
        g.lineWidth = width;
        g.strokeStyle = 'rgba(105,8,45,0.5)';
        g.stroke();
        if (rnd() < 0.12) vessel(x, y, angle + (rnd() < 0.5 ? 0.9 : -0.9), width * 0.6);
        width *= 0.93;
      }
    };
    for (let i = 0; i < 14; i++) vessel(rnd() * SIZE, rnd() * SIZE, rnd() * 6.3, 3 + rnd() * 2.5);
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cell-sized bumps that break up the highlights. */
function bumpMap() {
  return tile('#808080', (g) => {
    const rnd = seeded(31);
    for (let i = 0; i < 1800; i++) {
      blob(g, rnd() * SIZE, rnd() * SIZE, 3 + rnd() * 10, rnd() < 0.5 ? '0,0,0' : '255,255,255', 0.35);
    }
  });
}

export function createTissueMaterial() {
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true, side: THREE.BackSide,
    map: colourMap(), bumpMap: bumpMap(), bumpScale: 1.6,
    roughness: 0.34, clearcoat: isMobile ? 0 : 0.55, clearcoatRoughness: 0.18, // wet film
  });
  // Red glow at grazing angles, imitating light passing through soft tissue.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
      totalEmissiveRadiance += vec3(0.22, 0.015, 0.025) * rim;
    `);
  };
  return material;
}
