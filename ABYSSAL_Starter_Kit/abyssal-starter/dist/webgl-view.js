import * as T from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { randomSource, sectors, objectPosition } from './mission.js';
import { camera as optics, focalLength } from './optics.js';

export async function createWebGLView(host, onLoss) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) throw new Error('WebGL 2 indisponible');
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
  });
  const scene = new T.Scene();
  scene.background = new T.Color(0x06322d);
  scene.fog = new T.FogExp2(0x06322d, 0.029);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  const camera = new T.PerspectiveCamera(optics.fov, 1, 0.1, 125);
  camera.position.set(0, optics.height, optics.distance);
  camera.lookAt(0, optics.targetY, 0);
  const aqua = new T.DirectionalLight(0x83ffe4, 3.6);
  aqua.position.set(-3, 7, -6);
  const rim = new T.DirectionalLight(0x74a5f6, 1.7);
  rim.position.set(3, 1, 8);
  const lamp = new T.PointLight(0x82f7ec, 34, 19, 1.6);
  scene.add(
    aqua,
    rim,
    lamp,
    new T.HemisphereLight(0x9cdcd3, 0x312b51, 2.1),
  );

  const loader = new GLTFLoader();
  let ship, gate;
  try {
    const models = await Promise.all([
      loader.loadAsync('./assets/manta.glb'),
      loader.loadAsync('./assets/porte.glb'),
    ]);
    ship = models[0].scene;
    gate = models[1].scene;
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  scene.add(ship);
  const gates = Array.from({ length: 3 }, () => gate.clone());
  scene.add(...gates);

  function unlit(color) {
    return new T.MeshBasicMaterial({ color });
  }
  const mint = unlit(0xb7ff84),
    orange = unlit(0xff755a),
    blue = unlit(0x73f5fa);
  const dark = new T.MeshStandardMaterial({
    color: 0x3b2228,
    metalness: 0.45,
    roughness: 0.4,
  });
  const torus = new T.TorusGeometry(1, 0.03, 8, 48);
  const point = new T.IcosahedronGeometry(1, 0);
  const mineGeometry = new T.IcosahedronGeometry(0.43, 1);
  const spike = new T.ConeGeometry(0.105, 0.33, 6);
  const smallGlow = new T.SphereGeometry(0.085, 8, 6);
  const rockGeometry = new T.IcosahedronGeometry(1, 0);
  const stone = new T.MeshStandardMaterial({
    color: 0x244741,
    flatShading: true,
    roughness: 0.82,
  });
  const rocks = new T.InstancedMesh(rockGeometry, stone, 110);
  rocks.frustumCulled = false;
  scene.add(rocks);
  const random = randomSource(903);
  const rockData = Array.from({ length: 110 }, (_, i) => [
    (i % 2 ? 1 : -1) * (5.1 + random() * 7),
    -3.8 + random() * 1.9,
    random() * 110,
    0.8 + random() * 2.6,
    1.1 + random() * 4,
    0.8 + random() * 2,
    random() * 6.28,
  ]);
  const dummy = new T.Object3D();

  const particleMap = document.createElement('canvas');
  particleMap.width = particleMap.height = 64;
  const ctx = particleMap.getContext('2d');
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [stop, color] of [
    [0, '#fff'],
    [0.13, '#fffd'],
    [0.34, '#fff6'],
    [1, '#fff0'],
  ])
    glow.addColorStop(stop, color);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(particleMap);
  const dustGeometry = new T.BufferGeometry();
  const dustData = Array.from({ length: 400 }, () => [
    (random() - 0.5) * 34,
    (random() - 0.5) * 19,
    random() * 110,
  ]);
  const dustPositions = new T.BufferAttribute(
    new Float32Array(dustData.length * 3),
    3,
  );
  dustGeometry.setAttribute('position', dustPositions);
  const dust = new T.Points(
    dustGeometry,
    new T.PointsMaterial({
      color: 0x99ffde,
      map,
      size: 0.13,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
      blending: T.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  const scanMaterial = new T.MeshBasicMaterial({
    color: 0x9cffd5,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const scan = new T.Mesh(torus, scanMaterial);
  scan.scale.setScalar(6);
  scene.add(scan);

  const trails = [-0.83, 0.83].map((x) => {
    const trail = new T.Sprite(
      new T.SpriteMaterial({
        color: 0x70ffdd,
        map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    trail.position.set(x, 0, 1.37);
    ship.add(trail);
    return trail;
  });
  const assets = new Map();

  function meshFor(kind) {
    const model = new T.Group();
    if (kind === 'mine') {
      model.add(new T.Mesh(mineGeometry, dark));
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const axis = new T.Vector3(Math.cos(angle), Math.sin(angle), 0);
        const tooth = new T.Mesh(spike, dark);
        tooth.position.copy(axis).multiplyScalar(0.46);
        tooth.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
        model.add(tooth);
      }
      const signal = new T.Mesh(smallGlow, orange);
      signal.position.z = 0.43;
      model.add(signal);
    } else {
      const color = kind === 'air' ? blue : mint;
      const ring = new T.Mesh(torus, color);
      ring.scale.setScalar(kind === 'exit' ? 1.65 : 0.91);
      model.add(ring);
      const stone = new T.Mesh(point, color);
      stone.scale.set(
        kind === 'air' ? 0.22 : 0.46,
        kind === 'air' ? 0.33 : 0.81,
        0.33,
      );
      if (kind !== 'exit') model.add(stone);
      const sprite = new T.Sprite(
        new T.SpriteMaterial({
          color: color.color,
          map,
          transparent: true,
          opacity: 0.49,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      sprite.scale.setScalar(kind === 'exit' ? 5.3 : 2.9);
      model.add(sprite);
    }
    scene.add(model);
    return model;
  }

  let lastObjects;
  const tint = new T.Color();
  function resize() {
    const width = host.clientWidth,
      height = host.clientHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, width < 750 ? 1.35 : 1.65),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov =
      (2 * Math.atan(height / (2 * focalLength(width, height))) * 180) /
      Math.PI;
    camera.updateProjectionMatrix();
  }
  resize();
  function draw(run, reduced) {
    if (lastObjects !== run.objects) {
      for (const mesh of assets.values()) {
        scene.remove(mesh);
        mesh.traverse((node) => {
          if (node.isSprite) node.material.dispose();
        });
      }
      assets.clear();
      for (const object of run.objects)
        assets.set(object, meshFor(object.kind));
      lastObjects = run.objects;
    }
    tint.setHSL(sectors[run.index].hue / 360, 0.65, 0.105);
    scene.background.copy(tint);
    scene.fog.color.copy(tint);
    stone.color.setHSL(sectors[run.index].hue / 360, 0.27, 0.25);
    scene.fog.density = run.sonar > 0 ? 0.018 : 0.029;
    ship.position.set(run.x, run.y, 0);
    ship.rotation.set(
      reduced ? 0 : run.vy * 0.053,
      reduced ? 0 : -run.vx * 0.044,
      reduced ? 0 : -run.vx * 0.067,
    );
    lamp.position.set(run.x, run.y + 0.12, -4);
    lamp.intensity = run.boost ? 67 : 34;
    for (const trail of trails) {
      trail.material.opacity = run.boost ? 0.9 : 0.5;
      trail.scale.set(run.boost ? 1.8 : 0.74, run.boost ? 0.93 : 0.58, 1);
    }
    let index = 0;
    for (
      let distance = 30;
      distance < sectors[run.index].length && index < gates.length;
      distance += 45
    ) {
      const depth = distance - run.z;
      if (depth < -0.75 || depth > 112) continue;
      const entry = gates[index++];
      entry.visible = true;
      entry.position.set(0, 0, -depth);
      entry.rotation.z = run.index === 2 ? Math.sin(distance) * 0.18 : 0;
    }
    for (; index < gates.length; index++) gates[index].visible = false;
    rockData.forEach(([x, y, z, sx, sy, sz, angle], i) => {
      dummy.position.set(x, y, -(((z - run.z) % 110) + 110) % 110);
      dummy.scale.set(sx, sy * [0.75, 1.4, 1.08][run.index], sz);
      dummy.rotation.set(0.1, angle, 0.22);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    });
    rocks.instanceMatrix.needsUpdate = true;
    dustData.forEach(([x, y, z], i) =>
      dustPositions.setXYZ(
        i,
        x,
        y,
        -(((z - run.z * 0.72) % 110) + 110) % 110,
      ),
    );
    dustPositions.needsUpdate = true;
    for (const [object, mesh] of assets) {
      const depth = object.z - run.z;
      mesh.visible = !object.used && depth > -0.85 && depth < 108;
      if (!mesh.visible) continue;
      const position = objectPosition(object, run.elapsed);
      mesh.position.set(position.x, position.y, -depth);
      mesh.rotation.z =
        object.kind === 'mine' && !reduced
          ? run.elapsed * 0.64 + object.phase
          : 0;
      if (object.kind === 'core')
        mesh.children[1].rotation.y = reduced ? 0 : run.elapsed * 1.8;
    }
    scan.visible = run.sonar > 0 && !reduced;
    scan.position.z = -run.sonarAge * 34;
    scanMaterial.opacity = run.sonar * 0.15;
    renderer.render(scene, camera);
  }
  canvas.addEventListener('webglcontextlost', onLoss, { once: true });
  host.replaceChildren(canvas);
  return {
    name: 'THREE.JS / WEBGL 2',
    resize,
    draw,
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLoss);
      const disposable = new Set();
      scene.traverse((node) => {
        if (node.geometry) disposable.add(node.geometry);
        if (node.material) disposable.add(node.material);
      });
      disposable.add(map);
      for (const resource of disposable) resource.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}