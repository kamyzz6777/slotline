// Slotline hero: an endless floor of appointment slots running into fog.
// Built with three.js; bundled and minified into vendor/scene.min.js by `npm run build`.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Fog, Color, Object3D,
  InstancedMesh, MeshStandardMaterial, HemisphereLight, DirectionalLight,
  CanvasTexture, BufferGeometry,
  Float32BufferAttribute, Points, PointsMaterial, ACESFilmicToneMapping, SRGBColorSpace,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const canvas = document.getElementById("hero-gl");
const bookingOnly = /^#b=/.test(location.hash) || document.body.classList.contains("booking-only");

if (canvas && !bookingOnly) {
  try {
    start(canvas);
  } catch (e) {
    // No WebGL: the hero keeps its plain dark background.
    canvas.remove();
  }
}

function start(canvas) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 700px)").matches;
  const BG = 0x0b0f14;

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.setClearColor(BG);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.fog = new Fog(BG, 14, 52);

  // A long lens from low down: the floor fills the frame from below and feels vast.
  const camera = new PerspectiveCamera(30, 1, 0.1, 80);
  const camBase = { x: small ? 0 : 1.6, y: 2.3, z: 9 };
  camera.position.set(camBase.x, camBase.y, camBase.z);
  const look = { x: small ? 0 : 1.0, y: small ? 2.75 : 3.05, z: -12 };

  scene.add(new HemisphereLight(0x9fb3c8, 0x0b0f14, 0.9));
  const key = new DirectionalLight(0xfff1cf, 2.2);
  key.position.set(-6, 9, 6);
  scene.add(key);

  // Slots: rounded tiles in a calendar grid.
  const COLS = small ? 13 : 23, ROWS = small ? 30 : 38;
  const SX = 1.85, SZ = 1.08;
  const N = COLS * ROWS;
  const geo = new RoundedBoxGeometry(1.64, 0.09, 0.84, 2, 0.04);
  const mat = new MeshStandardMaterial({ roughness: 0.5, metalness: 0.12 });
  const tiles = new InstancedMesh(geo, mat, N);
  scene.add(tiles);

  const free = [], yellow = new Color(0xf2c94c), tmp = new Color();
  for (let i = 0; i < N; i++) free.push(new Color().setHSL(0.58, 0.14, 0.13 + Math.random() * 0.05));
  const booked = new Uint8Array(N), flip = new Float32Array(N).fill(-1), lift = new Float32Array(N);
  const span = ROWS * SZ, front = 6.2;
  const rowLap = new Int32Array(ROWS).fill(-1);

  const seedRow = (r) => {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      booked[i] = Math.random() < 0.1 ? 1 : 0;
      flip[i] = -1;
    }
  };
  for (let r = 0; r < ROWS; r++) seedRow(r);

  // Dust in the air gives the space depth.
  const DUST = small ? 160 : 320;
  const dpos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 30;
    dpos[i * 3 + 1] = Math.random() * 6;
    dpos[i * 3 + 2] = 8 - Math.random() * 40;
  }
  const dgeo = new BufferGeometry();
  dgeo.setAttribute("position", new Float32BufferAttribute(dpos, 3));
  const dot = (() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 32;
    const g = cv.getContext("2d"); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return new CanvasTexture(cv);
  })();
  const dust = new Points(dgeo, new PointsMaterial({ size: 0.06, map: dot, transparent: true, opacity: 0.45, depthWrite: false, color: 0xd5dde6 }));
  scene.add(dust);

  const o = new Object3D();
  let off = 0;
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function layout(dt) {
    off = (off + dt * 0.32) % span;
    for (let r = 0; r < ROWS; r++) {
      const d = r * SZ + off;
      const lap = Math.floor(d / span);
      if (lap !== rowLap[r]) { if (rowLap[r] !== -1) seedRow(r); rowLap[r] = lap; }
      const z = front - span + (d % span);
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        let rx = 0, y = 0;
        if (flip[i] >= 0) {
          flip[i] = Math.min(1, flip[i] + dt / 0.9);
          const t = ease(flip[i]);
          rx = Math.PI * t;
          y = Math.sin(Math.PI * flip[i]) * 0.55;
          if (flip[i] >= 0.5) booked[i] = 1;
          if (flip[i] >= 1) flip[i] = -1;
        }
        lift[i] += ((booked[i] ? 0.06 : 0) - lift[i]) * Math.min(1, dt * 4);
        o.position.set((c - (COLS - 1) / 2) * SX + look.x, y + lift[i], z);
        o.rotation.set(rx, 0, 0);
        o.updateMatrix();
        tiles.setMatrixAt(i, o.matrix);
        tiles.setColorAt(i, booked[i] ? yellow : free[i]);
      }
    }
    tiles.instanceMatrix.needsUpdate = true;
    tiles.instanceColor.needsUpdate = true;
  }

  // Book a free slot every so often, in the part of the floor you can see well.
  let nextFlip = 0.4;
  function bookSome(dt) {
    nextFlip -= dt;
    if (nextFlip > 0) return;
    nextFlip = 0.5 + Math.random() * 0.7;
    for (let tries = 0; tries < 12; tries++) {
      const r = Math.floor(Math.random() * ROWS), c = Math.floor(Math.random() * COLS), i = r * COLS + c;
      const z = front - span + ((r * SZ + off) % span);
      if (z < -20 || z > -2 || booked[i] || flip[i] >= 0) continue;
      flip[i] = 0;
      return;
    }
  }

  // Slow, heavy camera drift that follows the pointer a little.
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  if (!reduce && matchMedia("(pointer: fine)").matches) {
    addEventListener("pointermove", (e) => {
      aim.x = (e.clientX / innerWidth - 0.5) * 2;
      aim.y = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let last = performance.now(), visible = true, running = false, time = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    cur.x += (aim.x - cur.x) * Math.min(1, dt * 1.5);
    cur.y += (aim.y - cur.y) * Math.min(1, dt * 1.5);
    camera.position.set(camBase.x + cur.x * 0.6 + Math.sin(time * 0.13) * 0.25, camBase.y - cur.y * 0.18, camBase.z);
    camera.lookAt(look.x, look.y, look.z);
    const p = dgeo.attributes.position;
    for (let i = 0; i < DUST; i++) {
      let y = p.getY(i) + dt * 0.05, z = p.getZ(i) + dt * 0.32;
      if (y > 6) y = 0;
      if (z > 9) z -= 40;
      p.setY(i, y); p.setZ(i, z);
    }
    p.needsUpdate = true;
    bookSome(dt);
    layout(dt);
    renderer.render(scene, camera);
    if (visible && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  const play = () => { if (running || reduce) return; running = true; last = performance.now(); requestAnimationFrame(frame); };

  // First frame always; animation only while the hero is on screen and the tab is visible.
  camera.lookAt(look.x, look.y, look.z);
  layout(0);
  renderer.render(scene, camera);
  canvas.classList.add("on");
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) play(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) play(); });
  play();
}
