import {
  AmbientLight, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  PerspectiveCamera, Scene, Shape, TorusGeometry, WebGLRenderer
} from 'three';

const presets = {
  landing: { framing: 5.0, angle: -0.24, fov: 33, compactFov: 37 },
  account: { framing: 5.2, angle: 0.22, fov: 35, compactFov: 40 },
  dashboard: { framing: 5.3, angle: -0.2, fov: 32, compactFov: 38 },
  surah: { framing: 5.35, angle: -0.26, fov: 33, compactFov: 38 },
  juz: { framing: 5.3, angle: -0.23, fov: 33, compactFov: 38 }
};

function archShape() {
  const arch = new Shape();
  arch.moveTo(-1.58, -1.9);
  arch.lineTo(1.58, -1.9);
  arch.lineTo(1.58, 0.12);
  arch.bezierCurveTo(1.58, 1.27, 0.62, 1.72, 0, 2.1);
  arch.bezierCurveTo(-0.62, 1.72, -1.58, 1.27, -1.58, 0.12);
  arch.closePath();
  return arch;
}

function petalShape() {
  const petal = new Shape();
  petal.moveTo(0, 0.15);
  petal.bezierCurveTo(0.45, 0.39, 0.35, 0.74, 0, 1);
  petal.bezierCurveTo(-0.35, 0.74, -0.45, 0.39, 0, 0.15);
  return petal;
}

function starShape(points, inner, outer) {
  const star = new Shape();
  for (let index = 0; index < points * 2; index += 1) {
    const angle = index * Math.PI / points + Math.PI / 2;
    const radius = index % 2 === 0 ? outer : inner;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  star.closePath();
  return star;
}

function buildAssembly(compact) {
  const assembly = new Group();
  const brass = new MeshStandardMaterial({ color: 0xbf9154, metalness: 0.57, roughness: 0.33 });
  const gold = new MeshStandardMaterial({ color: 0xebc587, metalness: 0.42, roughness: 0.35 });
  const edge = new MeshStandardMaterial({ color: 0x79613d, metalness: 0.51, roughness: 0.43 });
  const forest = new MeshStandardMaterial({ color: 0x153c33, metalness: 0.33, roughness: 0.51 });
  const green = new MeshStandardMaterial({ color: 0x25574a, metalness: 0.28, roughness: 0.42 });

  function extrude(shape, depth, bevel) {
    return new ExtrudeGeometry(shape, {
      depth,
      curveSegments: compact ? 8 : 20,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel * 0.65,
      bevelSegments: compact ? 1 : 3
    });
  }

  function add(geometry, material, scale, z, group = assembly) {
    const mesh = new Mesh(geometry, material);
    mesh.scale.set(scale, scale, 1);
    mesh.position.z = z;
    group.add(mesh);
    return mesh;
  }

  const arch = archShape();
  add(extrude(arch, 0.2, 0.07), forest, 1, -0.24);
  add(extrude(arch, 0.06, 0.024), edge, 0.955, -0.02);
  add(extrude(arch, 0.11, 0.038), green, 0.924, 0.04);
  if (!compact) add(extrude(arch, 0.035, 0.02), brass, 0.84, 0.155);
  add(extrude(arch, 0.075, 0.022), forest, compact ? 0.82 : 0.802, 0.19);

  const rosette = new Group();
  rosette.position.y = -0.12;
  assembly.add(rosette);
  const segments = compact ? 36 : 72;
  add(new TorusGeometry(1.035, 0.022, compact ? 5 : 8, segments), brass, 1, 0.306, rosette);
  if (!compact) add(new TorusGeometry(1.115, 0.013, 7, segments), edge, 1, 0.29, rosette);
  add(extrude(starShape(8, 0.72, 0.94), 0.052, 0.02), edge, 1, 0.289, rosette);
  add(extrude(starShape(8, 0.64, 0.86), 0.028, 0.018), green, 1, 0.352, rosette);

  const petal = extrude(petalShape(), 0.038, 0.016);
  for (let index = 0; index < 8; index += 1) {
    const angle = index * Math.PI / 4;
    const outer = add(petal, brass, 0.87, 0.395, rosette);
    outer.rotation.z = angle;
    if (!compact) {
      const inner = add(petal, gold, 0.48, 0.449, rosette);
      inner.rotation.z = angle + Math.PI / 8;
    }
  }
  add(extrude(starShape(8, 0.2, 0.32), 0.045, 0.018), gold, 1, 0.473, rosette);
  add(extrude(starShape(4, 0.06, 0.145), 0.025, 0.014), edge, 1, 0.537, rosette);

  if (!compact) {
    const inlay = extrude(starShape(4, 0.05, 0.13), 0.016, 0.01);
    for (const y of [-1.46, 1.23]) {
      const detail = add(inlay, brass, 1, 0.277);
      detail.position.y = y;
    }
  }

  return assembly;
}

function disposeAssembly(assembly) {
  const geometries = new Set();
  const materials = new Set();
  assembly.traverse((object) => {
    if (!object.isMesh) return;
    geometries.add(object.geometry);
    materials.add(object.material);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  assembly.removeFromParent();
}

export function mountScene(host, { pose, compact, onFailure }) {
  const preset = presets[host.dataset.scene];
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 40);

  const key = new DirectionalLight(0xffe2b6, 3.05);
  key.position.set(-3.8, 5.3, 5);
  const rim = new DirectionalLight(0x9de5e6, 1.8);
  rim.position.set(4.1, 1.55, -1.6);
  const fill = new DirectionalLight(0xf8e6c8, 0.48);
  fill.position.set(3, -4, 5);
  scene.add(key, rim, fill, new AmbientLight(0xe3e8dc, 0.81));

  let renderer;
  let canvas;
  let assembly;
  let currentCompact;
  let width;
  let height;
  let ratio;
  let frame = null;
  let dirty = true;
  let disposed = false;
  let onscreen = !('IntersectionObserver' in window);
  let resizeObserver;
  let intersectionObserver;

  function cancelDraw() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }

  function retireRenderer() {
    if (assembly) disposeAssembly(assembly);
    assembly = null;
    if (canvas) {
      canvas.removeEventListener('webglcontextlost', fail);
      canvas.remove();
    }
    if (renderer) {
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    }
    renderer = null;
    canvas = null;
    host.classList.remove('scene-ready');
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelDraw();
    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange', syncVisibility);
    window.removeEventListener('resize', resize);
    compact.removeEventListener('change', resize);
    retireRenderer();
  }

  function fail(event) {
    event?.preventDefault();
    dispose();
    onFailure();
  }

  function syncVisibility() {
    if (disposed || !onscreen || document.hidden || !renderer) {
      cancelDraw();
    } else if (dirty && frame === null) {
      frame = requestAnimationFrame(draw);
    }
  }

  function invalidate() {
    dirty = true;
    syncVisibility();
  }

  function draw() {
    frame = null;
    if (disposed || !onscreen || document.hidden) return;
    try {
      assembly.rotation.set(-0.07 + pose.x, preset.angle + pose.intro + pose.y, 0.028);
      assembly.position.z = currentCompact ? 0 : pose.depth;
      renderer.render(scene, camera);
      dirty = false;
      host.classList.add('scene-ready');
    } catch {
      fail();
    }
  }

  function resize() {
    if (disposed) return;
    const nextWidth = host.clientWidth;
    const nextHeight = host.clientHeight;
    if (!nextWidth || !nextHeight) return;
    const nextCompact = compact.matches;
    const nextRatio = Math.min(window.devicePixelRatio || 1, nextCompact ? 1.25 : 2);
    const rebuild = !renderer || nextCompact !== currentCompact;
    if (!rebuild && nextWidth === width && nextHeight === height && nextRatio === ratio) return;

    try {
      if (rebuild) {
        retireRenderer();
        canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        const context = canvas.getContext('webgl2', { alpha: true, antialias: !nextCompact, powerPreference: 'low-power' });
        if (!context) {
          fail();
          return;
        }
        renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: !nextCompact });
        renderer.setClearAlpha(0);
        canvas.addEventListener('webglcontextlost', fail);
        host.append(canvas);
        assembly = buildAssembly(nextCompact);
        scene.add(assembly);
      }

      width = nextWidth;
      height = nextHeight;
      ratio = nextRatio;
      currentCompact = nextCompact;
      camera.aspect = width / height;
      camera.fov = currentCompact ? preset.compactFov : preset.fov;
      const framing = Math.max(preset.framing, 3.95 / camera.aspect);
      camera.position.set(0, 0.02, framing / (2 * Math.tan(camera.fov * Math.PI / 360)));
      camera.lookAt(0, 0.02, 0);
      camera.updateProjectionMatrix();
      renderer.setDrawingBufferSize(width, height, ratio);
      invalidate();
    } catch {
      fail();
    }
  }

  resize();
  if (disposed) return null;
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
  }
  if ('IntersectionObserver' in window) {
    intersectionObserver = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      syncVisibility();
    });
    intersectionObserver.observe(host);
  }
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('resize', resize, { passive: true });
  compact.addEventListener('change', resize);
  return { dispose, invalidate };
}

