// 3D hall view. Owned by the 3D builder.
// One WebGL renderer for the whole app (side-panel preview and fullscreen share it). Renders on demand:
// only while the camera moves (at a dynamic, frame-time driven resolution) plus one full-resolution
// frame once it is still. Seat switches tween in <= 560 ms and then dispatch 'mt:seat-settled'.
import * as THREE from 'three';
import type { HallView, HallViewOptions } from '../contracts';
import { seatById } from '../hall/layout';
import { onScreenArt, screenArt } from './screenArt';
import { buildHall, type HallScene } from './scene';

export interface HallViewExtra {
  /** Smoothly turn the camera back to the screen. */
  recenter(): void;
  /** True while the user has turned away from the screen. */
  lookedAway(): boolean;
  canvas: HTMLCanvasElement;
}
type Full = HallView & HallViewExtra;

let shared: Full | null = null;
let lastPreview: HTMLElement | null = null;

/** One renderer for the whole app: preview and fullscreen re-use it. */
export function getHallView(container: HTMLElement, opts: HallViewOptions): HallView {
  if (!shared) shared = createHallView(container, opts);
  else { shared.mount(container, opts.mode); shared.update(opts); }
  return shared;
}
export function hallControls(): HallViewExtra | null { return shared; }
/** Put the canvas back into the last preview container (used when the fullscreen view closes). */
export function restorePreview() {
  if (shared && lastPreview && lastPreview.isConnected && shared.canvas.parentElement !== lastPreview) shared.mount(lastPreview, 'preview');
}

const smooth01 = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
interface Pose { x: number; y: number; z: number; yaw: number; pitch: number; fov: number }
const D2R = Math.PI / 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createHallView(container: HTMLElement, init: HallViewOptions): Full {
  let opts: HallViewOptions = { ...init };
  let mode = init.mode;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // ACES + sRGB are applied per vertex inside our own shaders (same constants as three's ACESFilmic).
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x040306, 1);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab;outline:none';
  canvas.setAttribute('aria-label', '3D-zicht vanuit je stoel. Sleep om rond te kijken.');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 140);
  camera.rotation.order = 'YXZ';

  let hs: HallScene | null = null;
  let art: HTMLCanvasElement | null = null;
  let artTimers: number[] = [];
  let needs = true, warm = false, isHi = false, curPR = 0, cssW = 1, cssH = 1;
  let budget = 110_000; // pixels per frame while moving; adapts to the measured frame time
  const motionD: number[] = [];
  let motionFrames = 0;

  function build() {
    if (hs) { scene.remove(hs.group); hs.dispose(); }
    art = screenArt(opts.filmId);
    hs = buildHall(opts.hall, art, opts.occupied);
    scene.add(hs.group);
    watchArt();
    needs = true; warm = false;
  }
  // The screen-art builder may repaint its canvas after we first upload it: re-check a few times.
  function watchArt() {
    artTimers.forEach(clearTimeout);
    const sig0 = art && hs ? hs.artSig(art) : 0;
    let sig = sig0;
    artTimers = [700, 2000, 4500].map((ms) => window.setTimeout(() => {
      if (!hs) return;
      const a = screenArt(opts.filmId);
      const s = hs.artSig(a);
      if (a !== art || s !== sig) { art = a; sig = s; hs.setArt(a); needs = true; }
    }, ms));
  }

  const offArt = onScreenArt((id) => { if (hs && id === opts.filmId) { art = screenArt(id); hs.setArt(art); watchArt(); needs = true; } });

  // ------------------------------------------------------------ camera framing
  function pose(id: string): Pose | null {
    const s = seatById(opts.hall, id);
    if (!s) return null;
    const sc = opts.hall.screen, ze = Math.max(0, sc.curve);
    const yawL = Math.atan2(sc.width / 2 + s.x, s.z - ze), yawR = Math.atan2(-(sc.width / 2 - s.x), s.z - ze);
    const dh = Math.hypot(s.x * 0.5, s.z);
    const pB = Math.atan2(sc.bottom - s.eyeY, dh), pT = Math.atan2(sc.bottom + sc.height - s.eyeY, dh);
    const span = (pT - pB) / D2R;
    const portrait = cssW / cssH < 1.05;
    // Wide but rectilinear: enough to see the side walls from the back and the whole screen height up front.
    const base = portrait ? 66 : mode === 'full' ? 74 : 58;
    const max = portrait ? 98 : mode === 'full' ? 82 : 70;
    // phones in portrait: keep at least ~58 degrees across, so a front-row view shows the screen, not one detail of it
    const portraitMin = portrait && mode === 'full' ? Math.min(100, (2 * Math.atan(Math.tan(29 * D2R) / (cssW / cssH))) / D2R) : 0;
    const fov = Math.min(max, Math.max(base, span + 18, portraitMin));
    // Aim at the screen's visual centre, but for close seats keep its lower edge, the stage and the floor
    // in frame (well above the overlay) so the view reads as 'looking up at a huge screen', not as a flat picture.
    // A little low (the overlay dock sits at the bottom). When the screen is taller than the view (front rows),
    // look up instead so its curved top edge and the ceiling coffers above it stay in frame.
    // From further back look lower, so the seats fill the bottom third and the ceiling stays modest.
    const far = Math.max(0, Math.min(1, (34 - span) / 14));
    const fovF = mode === 'full' && !portrait ? fov - 11 * far : fov;
    const pitch = (pB + pT) / 2 + (span + 18 > fov + 0.5 ? 4 : portrait ? 0 : mode === 'full' ? -3 - 10 * far : -1 - 2 * far) * D2R;
    if (mode === 'full' && !portrait && far < 0.3) {
      // front rows: a tighter view, aimed so the screen's lower edge sits just above the HUD and the picture
      // runs off the top and sides: the screen dwarfs the viewer
      const f2 = fov - 2;
      // off-centre seats: turn a little toward the near side so the FAR screen edge, with some side wall beyond it,
      // sits at ~85% across a centred portrait crop (the near edge may run off)
      const asp = cssW / cssH, cropHalf = Math.min(1, (576 / 740) * (1 / asp)) || 1;
      const tHalf = Math.tan((f2 / 2) * D2R) * asp;
      const off = Math.atan(0.9 * cropHalf * tHalf);
      const t = 0.55 * Math.max(0, Math.min(1, Math.abs(s.x) / (sc.width / 4)));
      const yawFar = s.x < 0 ? yawR + off : yawL - off;
      const yaw = (yawL + yawR) / 2 + ((yawFar - (yawL + yawR) / 2)) * t;
      return { x: s.x, y: s.eyeY, z: s.z, yaw, pitch: pB + Math.atan(0.62 * Math.tan((f2 / 2) * D2R)), fov: f2 };
    }
    const yawMid = (yawL + yawR) / 2;
    if (mode === 'full' && !portrait) {
      // Back rows, off-centre: people there look across the room. Open the view up and turn toward the far wall
      // until the screen's NEAR edge sits at ~92% across a centred bar-shaped crop, so the whole far wall and the
      // ceiling show the room's depth. Centre seats keep the straight-on view.
      const side = smooth01(Math.abs(s.x) / (sc.width / 4)) * smooth01((far - 0.3) / 0.5);
      if (side > 0) {
        const fovS = fovF + (74 - fovF) * side;
        const asp = cssW / cssH;
        const edge = Math.atan(0.84 * Math.min(asp, 576 / 628) * Math.tan((fovS / 2) * D2R));
        const yawSide = s.x > 0 ? Math.max(yawMid, yawR + edge) : Math.min(yawMid, yawL - edge);
        return { x: s.x, y: s.eyeY, z: s.z, yaw: yawMid + (yawSide - yawMid) * side,
          pitch: pitch + (-5 * D2R - pitch) * side, fov: fovS };
      }
    }
    return { x: s.x, y: s.eyeY, z: s.z, yaw: yawMid, pitch, fov: fovF };
  }
  let cur: Pose = pose(opts.seatId) ?? { x: 0, y: 1.2, z: 10, yaw: 0, pitch: 0, fov: 60 };
  let seatNow = opts.seatId;
  let yawOff = 0, pitchOff = 0, tYaw = 0, tPitch = 0, lookK = 0.45;
  interface Tween { from: Pose; to: Pose; t0: number; dur: number; lift: number; seatId: string; resolve: (() => void)[]; promise: Promise<void> }
  let tween: Tween | null = null;
  let settleQueue: { id: string; resolve: (() => void)[] } | null = null;

  function apply(p: Pose) {
    camera.position.set(p.x, p.y, p.z);
    camera.rotation.set(p.pitch + pitchOff, p.yaw + yawOff, 0);
    (hs as HallScene | null)?.setViewer(p.z);
    // rows already behind the camera are skipped, also halfway through a move
    hs?.setViewRow(Math.ceil((p.z - opts.hall.firstRowDistance) / opts.hall.rowDepth - 0.01));
    // the same for the room itself, unless the view is turned so far that it reaches past the shoulder
    const reach = Math.abs(p.yaw + yawOff) + Math.atan(Math.tan((p.fov / 2) * D2R) * camera.aspect);
    hs?.setCut(reach < 1.5 ? p.z + 0.3 : Infinity);
    if (Math.abs(camera.fov - p.fov) > 1e-3) { camera.fov = p.fov; camera.updateProjectionMatrix(); }
  }
  function go(id: string, jump = false): Promise<void> {
    const to = pose(id);
    if (!to) return Promise.resolve();
    if (tween && tween.seatId === id) return tween.promise;
    tYaw = 0; tPitch = 0; lookK = 0.2;
    if (jump) {
      if (tween) tween.resolve.forEach((r) => r());
      tween = null; cur = to; seatNow = id; yawOff = pitchOff = 0; apply(cur); needs = true;
      return new Promise((res) => { settleQueue = { id, resolve: [res] }; });
    }
    if (!tween && seatNow === id) return new Promise((res) => { settleQueue = { id, resolve: [res] }; needs = true; });
    if (tween) tween.resolve.forEach((r) => r()); // superseded
    const from = { ...cur };
    const dist = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    let resolveFn: () => void = () => {};
    const promise = new Promise<void>((res) => { resolveFn = res; });
    tween = { from, to, t0: performance.now(), dur: Math.min(560, 260 + 45 * dist), lift: dist > 0.7 ? Math.min(0.5, 0.12 + 0.06 * dist) : 0.04, seatId: id, resolve: [resolveFn], promise };
    seatNow = id;
    return promise;
  }

  // ------------------------------------------------------------ rendering
  const fullPR = () => Math.min(window.devicePixelRatio || 1, 2);
  function render(hi: boolean) {
    if (!hs || cssW < 2 || cssH < 2) return;
    slice = -1;
    const pr = hi ? fullPR() : Math.min(fullPR(), Math.max(0.2, Math.sqrt(budget / (cssW * cssH))));
    if (Math.abs(pr - curPR) > 1e-3 || canvas.width !== Math.floor(cssW * pr)) {
      curPR = pr;
      renderer.setPixelRatio(pr);
      renderer.setSize(cssW, cssH, false);
    }
    hs.setPointScale(canvas.height / (2 * Math.tan((camera.fov * D2R) / 2)));
    hs.setDetail(hi || pr > 0.6 * fullPR()); // a fast device moves in (almost) full resolution: then keep the detail too
    renderer.render(scene, camera);
    isHi = hi;
  }
  // After a move the full-resolution picture is built out of sight, one part per frame, and shown when complete:
  // a slow device then never stalls on one big frame. Any new movement drops it and starts over later.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let fence: WebGLSync | null = null; // the GPU's 'done' signal for the last part
  let slice = -1, rt: THREE.WebGLRenderTarget | null = null;
  const blitMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null } }, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D map; void main(){ gl_FragColor = vec4(texelFetch(map, ivec2(gl_FragCoord.xy), 0).rgb, 1.0); }',
  });
  const blitGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const blit = new THREE.Mesh(blitGeo, blitMat);
  blit.frustumCulled = false;
  function refine() {
    if (!hs || cssW < 2 || cssH < 2) return;
    if (fence) {
      if (slice >= 0 && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return; // still busy: no pile-up
      gl.deleteSync(fence); fence = null;
    }
    const pr = fullPR(), w = Math.floor(cssW * pr), h = Math.floor(cssH * pr);
    if (slice < 0) {
      if (!rt) rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, samples: 4 });
      else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      slice = 0;
    }
    if (slice < hs.slices) {
      hs.setDetail(true);
      hs.setPointScale(h / (2 * Math.tan((camera.fov * D2R) / 2)));
      hs.showSlice(slice);
      renderer.setRenderTarget(rt);
      renderer.autoClear = slice === 0;
      renderer.render(scene, camera);
      renderer.autoClear = true;
      renderer.setRenderTarget(null);
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      hs.showSlice(-1);
      slice++;
      return;
    }
    curPR = pr;
    renderer.setPixelRatio(pr);
    renderer.setSize(cssW, cssH, false);
    blitMat.uniforms.map.value = rt!.texture;
    renderer.render(blit, camera);
    slice = -1; isHi = true;
  }
  function adapt(dt: number) {
    if (++motionFrames <= 2 || dt > 150) return; // first frames after idle include the resize
    motionD.push(dt);
    if (motionD.length > 120) motionD.shift();
    let slow = 0;
    for (let i = Math.max(0, motionD.length - 12); i < motionD.length; i++) if (motionD[i] > 21) slow++;
    if (slow >= 2) { budget = Math.max(30_000, budget * 0.7); motionD.length = 0; }
    else if (motionD.length >= 120 && motionD.every((d) => d < 17.6)) { budget = Math.min(8e6, budget * 1.1); motionD.length = 0; }
  }

  const ticks: number[] = [];
  let raf = 0, lastT = performance.now(), lastMove = 0;
  function loop(t: number) {
    raf = requestAnimationFrame(loop);
    ticks.push(t);
    while (ticks.length && ticks[0] < t - 1000) ticks.shift();
    const dt = t - lastT; lastT = t;
    let moving = false, settled: Tween | null = null;
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = ease(k);
      const a = tween.from, b = tween.to;
      cur = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e + Math.sin(Math.PI * e) * tween.lift, z: a.z + (b.z - a.z) * e,
        yaw: a.yaw + (b.yaw - a.yaw) * e, pitch: a.pitch + (b.pitch - a.pitch) * e, fov: a.fov + (b.fov - a.fov) * e };
      moving = true;
      if (k >= 1) { cur = { ...b }; settled = tween; tween = null; }
    }
    const f = 1 - Math.pow(1 - lookK, Math.min(4, dt / 16.7));
    if (Math.abs(tYaw - yawOff) > 2e-4 || Math.abs(tPitch - pitchOff) > 2e-4) {
      yawOff += (tYaw - yawOff) * f; pitchOff += (tPitch - pitchOff) * f; moving = true;
    } else if (yawOff !== tYaw || pitchOff !== tPitch) { yawOff = tYaw; pitchOff = tPitch; moving = true; }
    if (moving) {
      apply(cur); adapt(dt); render(false); lastMove = t;
    } else if (needs) {
      // Something changed while still (new hall, film, size): draw a quick frame only if there is no fitting picture yet,
      // then build the sharp one. This also prepares every shader before the first seat switch.
      apply(cur);
      if (!warm && hs) { hs.setViewer(4); render(false); hs.setViewer(cur.z); render(false); warm = true; } // front-row look first
      else if (curPR === 0) render(false);
      needs = false; isHi = false; slice = -1;
    } else if (!isHi && t - lastMove > 80) {
      refine(); motionFrames = 0;
    }
    if (settled) fireSettled(settled.seatId, settled.resolve);
    else if (settleQueue && !tween) { const q = settleQueue; settleQueue = null; fireSettled(q.id, q.resolve); }
  }
  function fireSettled(id: string, res: (() => void)[]) {
    res.forEach((r) => r());
    window.dispatchEvent(new CustomEvent('mt:seat-settled', { detail: { seatId: id } }));
  }

  // ------------------------------------------------------------ drag to look around
  let dragging: { id: number; x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    canvas.style.cursor = 'grabbing';
    lookK = 0.45;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const k = (camera.fov * D2R) / Math.max(200, cssH);
    tYaw = Math.max(-1.05, Math.min(1.05, tYaw + (e.clientX - dragging.x) * k));
    tPitch = Math.max(-0.6, Math.min(0.65, tPitch + (e.clientY - dragging.y) * k));
    dragging.x = e.clientX; dragging.y = e.clientY;
  });
  const endDrag = () => { dragging = null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('dblclick', () => api.recenter());

  const ro = new ResizeObserver(() => api.resize());

  const api: Full = {
    canvas,
    setSeat(id) { opts.seatId = id; return go(id); },
    update(p) {
      const hallChanged = !!p.hall && p.hall.id !== opts.hall.id;
      const filmChanged = !!p.filmId && p.filmId !== opts.filmId;
      const occChanged = !!p.occupied && p.occupied !== opts.occupied;
      opts = { ...opts, ...p };
      if (hallChanged || !hs) { build(); seatNow = ''; go(opts.seatId, true); return; }
      if (filmChanged) { art = screenArt(opts.filmId); hs.setArt(art); watchArt(); needs = true; }
      if (occChanged) { hs.setOccupied(opts.occupied); needs = true; }
      if (p.seatId && p.seatId !== seatNow) go(p.seatId);
    },
    mount(c, m) {
      if (canvas.parentElement !== c) c.appendChild(canvas);
      if (m === 'preview') lastPreview = c;
      const modeChanged = m !== mode;
      mode = m;
      canvas.style.touchAction = m === 'full' ? 'none' : 'pan-y';
      ro.disconnect(); ro.observe(c);
      api.resize();
      if (modeChanged) { const p = pose(seatNow); if (p) { if (tween) tween.to = p; else { cur = p; needs = true; } } }
    },
    resize() {
      const p = canvas.parentElement;
      if (!p) return;
      const w = p.clientWidth, h = p.clientHeight;
      if (w < 2 || h < 2) return;
      if (w === cssW && h === cssH) return;
      cssW = w; cssH = h;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      const q = pose(seatNow); if (q) { if (tween) tween.to = q; else cur = q; }
      curPR = 0; needs = true;
    },
    dispose() {
      cancelAnimationFrame(raf); offArt(); ro.disconnect(); artTimers.forEach(clearTimeout);
      if (hs) { scene.remove(hs.group); hs.dispose(); hs = null; }
      rt?.dispose(); blitMat.dispose(); blitGeo.dispose();
      renderer.dispose(); canvas.remove();
      if (shared === api) shared = null;
    },
    fps: () => ticks.length,
    recenter() { lookK = 0.14; tYaw = 0; tPitch = 0; },
    lookedAway: () => Math.abs(tYaw) > 0.12 || Math.abs(tPitch) > 0.12,
  };

  build();
  api.mount(container, init.mode);
  cur = pose(opts.seatId) ?? cur;
  apply(cur);
  raf = requestAnimationFrame(loop);
  return api;
}
