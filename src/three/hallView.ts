// 3D hall view. Owned by the 3D builder. Basic placeholder: correct geometry, no realism yet.
import * as THREE from 'three';
import type { HallView, HallViewOptions } from '../contracts';
import { seatById, seatsOf } from '../hall/layout';
import { screenArt } from './screenArt';

let shared: HallView | null = null;

/** One renderer for the whole app: preview and fullscreen re-use it. */
export function getHallView(container: HTMLElement, opts: HallViewOptions): HallView {
  if (!shared) shared = createHallView(container, opts);
  else { shared.mount(container, opts.mode); shared.update(opts); }
  return shared;
}

export function createHallView(container: HTMLElement, init: HallViewOptions): HallView {
  let opts = { ...init };
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050407');
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 200);
  let room = new THREE.Group();
  scene.add(room);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));

  function build() {
    scene.remove(room);
    room = new THREE.Group();
    const { hall } = opts;
    const seats = seatsOf(hall);
    const depth = hall.firstRowDistance + hall.rows.length * hall.rowDepth + 3;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(hall.roomWidth, depth), new THREE.MeshLambertMaterial({ color: '#1b1820' }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, depth / 2); room.add(floor);
    const tex = new THREE.CanvasTexture(screenArt(opts.filmId));
    tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(hall.screen.width, hall.screen.height), new THREE.MeshBasicMaterial({ map: tex }));
    scr.position.set(0, hall.screen.bottom + hall.screen.height / 2, -0.01); room.add(scr);
    const geo = new THREE.BoxGeometry(hall.seatWidth * 0.9, 0.9, 0.18);
    const mat = new THREE.MeshLambertMaterial({ color: hall.seatColor });
    const inst = new THREE.InstancedMesh(geo, mat, seats.length);
    const m = new THREE.Matrix4();
    seats.forEach((s, i) => { m.makeTranslation(s.x, s.floorY + 0.45, s.z + 0.35); inst.setMatrixAt(i, m); });
    room.add(inst);
    scene.add(room);
  }

  function place(id: string) {
    const s = seatById(opts.hall, id);
    if (!s) return;
    camera.position.set(s.x, s.eyeY, s.z);
    camera.lookAt(0, opts.hall.screen.bottom + opts.hall.screen.height / 2, 0);
  }

  let frames = 0, last = performance.now(), fps = 0, raf = 0;
  function loop() {
    raf = requestAnimationFrame(loop);
    renderer.render(scene, camera);
    frames++;
    const now = performance.now();
    if (now - last >= 1000) { fps = (frames * 1000) / (now - last); frames = 0; last = now; }
  }

  const api: HallView = {
    async setSeat(id) { opts.seatId = id; place(id); requestAnimationFrame(() => window.dispatchEvent(new CustomEvent('mt:seat-settled', { detail: { seatId: id } }))); },
    update(p) {
      const rebuild = (p.hall && p.hall !== opts.hall) || (p.filmId && p.filmId !== opts.filmId);
      opts = { ...opts, ...p };
      if (rebuild) build();
      if (p.seatId) place(p.seatId);
    },
    mount(c) { c.appendChild(renderer.domElement); api.resize(); },
    resize() {
      const p = renderer.domElement.parentElement;
      if (!p) return;
      const w = p.clientWidth || 1, h = p.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
      camera.aspect = w / h; camera.updateProjectionMatrix();
    },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); },
    fps: () => fps,
  };
  build();
  api.mount(container, init.mode);
  place(opts.seatId);
  new ResizeObserver(() => api.resize()).observe(container);
  loop();
  return api;
}
