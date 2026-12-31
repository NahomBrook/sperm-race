import * as THREE from 'three';

/** Human egg: oocyte, polar body, zona pellucida and the corona radiata around it. */
export function createEgg() {
  const group = new THREE.Group();
  const rand = (a: number, b: number) => a + Math.random() * (b - a);

  // Granular cytoplasm.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#d9a066';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(120,60,30,0.35)' : 'rgba(255,230,190,0.35)';
    g.beginPath();
    g.arc(rand(0, 512), rand(0, 512), rand(1, 5), 0, 6.3);
    g.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const cytoplasm = new THREE.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: 2, roughness: 0.45, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(2.5, 64, 48), cytoplasm));
  const polar = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), cytoplasm);
  polar.position.set(1.7, 1.8, 1.4);
  group.add(polar);

  // Zona pellucida: a thick glassy shell, brightest at its edge.
  const zona = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vN, vV;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying vec3 vN, vV;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
        gl_FragColor = vec4(0.95, 0.92, 1.0, 0.1 + 0.7 * rim);
      }`,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(3.25, 64, 48), zona));

  // Corona radiata: elongated follicle cells pointing outwards, thinned at the front to reveal the egg.
  const cells = (count: number, near: number, far: number, size: THREE.Vector3, opacity: number) => {
    const mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: 0x4a2222, transparent: true, opacity, depthWrite: false }),
      count,
    );
    const dummy = new THREE.Object3D(), color = new THREE.Color();
    let used = 0;
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996, r = Math.sqrt(1 - y * y);
      const dir = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      if (dir.z > 0.6 && Math.random() < 0.75) continue;
      dummy.position.copy(dir).multiplyScalar(rand(near, far));
      dummy.lookAt(0, 0, 0);
      dummy.scale.copy(size).multiplyScalar(rand(0.7, 1.3));
      dummy.updateMatrix();
      mesh.setMatrixAt(used, dummy.matrix);
      mesh.setColorAt(used++, color.setHSL(rand(0.97, 1.05) % 1, 0.55, rand(0.68, 0.86)));
    }
    mesh.count = used;
    group.add(mesh);
  };
  cells(750, 3.6, 4.4, new THREE.Vector3(0.17, 0.17, 0.48), 0.9);
  cells(350, 4.6, 6, new THREE.Vector3(0.17, 0.17, 0.2), 0.55);

  const update = (t: number) => {
    group.rotation.z = t * 0.04;
    group.scale.setScalar(1 + 0.012 * Math.sin(t * 1.5));
  };
  return { group, update };
}
