// 3D toolkit for the hall view: colour + tone mapping, a small mesh builder with per-vertex
// baked lighting, the light rig (screen as area light, downlights, wall lights), generated
// textures and the cheap shaders. Owned by the 3D builder.
import * as THREE from 'three';

export type V3 = [number, number, number];

// --- colour --------------------------------------------------------------------------------------
const s2l = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const l2s = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
export function hexLin(hex: string, k = 1): V3 {
  const h = hex.replace('#', '');
  const f = (i: number) => s2l(parseInt(h.slice(i, i + 2), 16) / 255) * k;
  return [f(0), f(2), f(4)];
}
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const fit = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
const sat = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** three.js ACESFilmicToneMapping (same constants) followed by the sRGB transfer: linear -> display. */
export function toDisplay(r: number, g: number, b: number, out: Float32Array, o: number) {
  const k = 1 / 0.6;
  r *= k; g *= k; b *= k;
  const x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b);
  const y = fit(0.076 * r + 0.90834 * g + 0.01566 * b);
  const z = fit(0.0284 * r + 0.13383 * g + 0.83777 * b);
  out[o] = l2s(sat(1.60475 * x - 0.53108 * y - 0.07367 * z));
  out[o + 1] = l2s(sat(-0.10208 * x + 1.10813 * y - 0.00605 * z));
  out[o + 2] = l2s(sat(-0.00327 * x - 0.07276 * y + 1.07602 * z));
}

export const GLSL_DISPLAY = /* glsl */ `
vec3 rrtFit(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
vec3 toDisplay(vec3 c){
  const mat3 IM = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
  const mat3 OM = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
  c = clamp(OM * rrtFit(IM * (c / 0.6)), 0.0, 1.0);
  vec3 r = sqrt(c); return r * (1.12 - 0.12 * r); // cheap sRGB encode (per vertex)
}`;
const DITHER = 'gl_FragColor.rgb += (fract(dot(gl_FragCoord.xy, vec2(0.7548776662, 0.56984029))) - 0.5) / 255.0;';

// --- mesh builder ----------------------------------------------------------------------------------
export type AoArg = number | ((x: number, y: number, z: number) => number);
export interface QOpt { nu?: number; nv?: number; ao?: AoArg; emi?: V3; uv?: [number, number, number, number]; skip?: string }

export class MB {
  p: number[] = []; n: number[] = []; a: number[] = []; e: number[] = []; o: number[] = []; t: number[] = []; idx: number[] = [];
  get count() { return this.p.length / 3; }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, alb: V3, emi: V3 | undefined, ao: number, u = 0, v = 0) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.a.push(alb[0], alb[1], alb[2]);
    this.e.push(emi ? emi[0] : 0, emi ? emi[1] : 0, emi ? emi[2] : 0); this.o.push(ao); this.t.push(u, v);
    return this.count - 1;
  }
  /** Quad c0..c3 counter-clockwise seen from the front, optionally tessellated nu x nv. */
  quad(c0: V3, c1: V3, c2: V3, c3: V3, alb: V3, q: QOpt = {}) {
    const nu = q.nu ?? 1, nv = q.nv ?? 1;
    const ux = c1[0] - c0[0], uy = c1[1] - c0[1], uz = c1[2] - c0[2];
    const vx = c3[0] - c0[0], vy = c3[1] - c0[1], vz = c3[2] - c0[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const base = this.count;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      const x = (c0[0] * (1 - u) + c1[0] * u) * (1 - v) + (c3[0] * (1 - u) + c2[0] * u) * v;
      const y = (c0[1] * (1 - u) + c1[1] * u) * (1 - v) + (c3[1] * (1 - u) + c2[1] * u) * v;
      const z = (c0[2] * (1 - u) + c1[2] * u) * (1 - v) + (c3[2] * (1 - u) + c2[2] * u) * v;
      const ao = typeof q.ao === 'function' ? q.ao(x, y, z) : q.ao ?? 1;
      const uv = q.uv;
      this.vert(x, y, z, nx, ny, nz, alb, q.emi, ao, uv ? uv[0] + (uv[2] - uv[0]) * u : u, uv ? uv[1] + (uv[3] - uv[1]) * v : v);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1;
      this.idx.push(a, b, c, a, c, d);
    }
  }
  /** Axis-aligned box; q.skip lists faces to leave out, e.g. '-y+z'. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, alb: V3, q: QOpt = {}) {
    const s = q.skip ?? '';
    const F: [string, V3, V3, V3, V3][] = [
      ['+x', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
      ['-x', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
      ['+y', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
      ['-y', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
      ['+z', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
      ['-z', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    ];
    for (const [k, a, b, c, d] of F) if (!s.includes(k)) this.quad(a, b, c, d, alb, { ...q, nu: q.nu, nv: q.nv });
  }
  /** Lit geometry for the instanced shader (normals, albedo, ao). */
  litGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aAlb', new THREE.Float32BufferAttribute(this.a, 3));
    g.setAttribute('aAo', new THREE.Float32BufferAttribute(this.o, 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// --- light rig -------------------------------------------------------------------------------------
/** Screen samples: px,py,pz, nx,ny,nz, area, r,g,b (radiance, linear). Room lights: px,py,pz, r,g,b, ax,ay,az, kind. */
export interface Rig { scr: Float32Array; ns: number; L: Float32Array; nl: number; sky: V3; gnd: V3; bounce: V3 }
export const LIGHT_OMNI = 0, LIGHT_DOWN = 1, LIGHT_FACING = 2;

export function eScreen(r: Rig, px: number, py: number, pz: number, nx: number, ny: number, nz: number, out: V3) {
  const S = r.scr;
  for (let k = 0; k < r.ns; k++) {
    const o = k * 10;
    const dx = S[o] - px, dy = S[o + 1] - py, dz = S[o + 2] - pz;
    const a = S[o + 6];
    const r2 = dx * dx + dy * dy + dz * dz + a * 0.35;
    const rl = Math.sqrt(r2);
    const cr = (nx * dx + ny * dy + nz * dz) / rl;
    if (cr <= 0) continue;
    const cs = -(S[o + 3] * dx + S[o + 4] * dy + S[o + 5] * dz) / rl;
    if (cs <= 0) continue;
    const f = (a * cr * cs) / r2;
    out[0] += S[o + 7] * f; out[1] += S[o + 8] * f; out[2] += S[o + 9] * f;
  }
}
export function eRoom(r: Rig, px: number, py: number, pz: number, nx: number, ny: number, nz: number, out: V3) {
  const L = r.L;
  for (let k = 0; k < r.nl; k++) {
    const o = k * 10;
    const dx = L[o] - px, dy = L[o + 1] - py, dz = L[o + 2] - pz;
    const r2 = dx * dx + dy * dy + dz * dz;
    if (r2 > 900) continue;
    const rl = Math.sqrt(r2) || 1e-3;
    const cr = (nx * dx + ny * dy + nz * dz) / rl;
    if (cr <= 0) continue;
    let f: number;
    const kind = L[o + 9];
    if (kind === LIGHT_DOWN) { const c = dy / rl; if (c <= 0) continue; const c2 = c * c; f = (c2 * c2 * c2 * cr) / (r2 + 0.5); }
    else if (kind === LIGHT_FACING) { const c = -(L[o + 6] * dx + L[o + 7] * dy + L[o + 8] * dz) / rl; if (c <= 0) continue; f = (c * cr) / (r2 + 0.15); }
    else f = cr / (r2 + 0.25);
    out[0] += L[o + 3] * f; out[1] += L[o + 4] * f; out[2] += L[o + 5] * f;
  }
  const h = 0.5 + 0.5 * ny;
  out[0] += r.sky[0] * h + r.gnd[0] * (1 - h);
  out[1] += r.sky[1] * h + r.gnd[1] * (1 - h);
  out[2] += r.sky[2] * h + r.gnd[2] * (1 - h);
}

// --- textures --------------------------------------------------------------------------------------
/** Atlas (1024²): exit sign at (0,0,512,176); row letters from y=256 (64px cells); seat numbers from y=448. */
let atlas: THREE.CanvasTexture | null = null;
export const ATLAS = { exit: [0, 1 - 176 / 1024, 0.5, 1] as [number, number, number, number] };
export function letterUv(i: number): [number, number, number, number] {
  const x = (i % 16) * 64, y = 256 + Math.floor(i / 16) * 64;
  return [x / 1024, 1 - (y + 64) / 1024, (x + 64) / 1024, 1 - y / 1024];
}
export function numberCell(n: number): [number, number] {
  const i = Math.max(0, Math.min(63, n - 1));
  const x = (i % 16) * 64, y = 448 + Math.floor(i / 16) * 64;
  return [x / 1024, 1 - (y + 64) / 1024];
}
export function getAtlas(): THREE.CanvasTexture {
  if (atlas) return atlas;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  // Exit sign: green, white pictogram + NOODUITGANG.
  g.fillStyle = '#0f9a46'; g.fillRect(0, 0, 512, 176);
  g.fillStyle = '#e9fff0'; g.fillRect(14, 14, 132, 148);
  g.fillStyle = '#0f9a46';
  const man = (x: number, y: number) => {
    g.beginPath(); g.arc(x + 62, y + 24, 13, 0, Math.PI * 2); g.fill();
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0f9a46'; g.lineWidth = 15;
    g.beginPath(); g.moveTo(x + 55, y + 48); g.lineTo(x + 44, y + 86); g.lineTo(x + 18, y + 112); g.stroke();
    g.beginPath(); g.moveTo(x + 44, y + 86); g.lineTo(x + 70, y + 102); g.lineTo(x + 62, y + 130); g.stroke();
    g.beginPath(); g.moveTo(x + 26, y + 66); g.lineTo(x + 55, y + 48); g.lineTo(x + 80, y + 70); g.lineTo(x + 100, y + 64); g.stroke();
  };
  man(20, 22);
  g.fillStyle = '#ffffff'; g.font = '800 54px "Inter Tight", Arial, sans-serif'; g.textBaseline = 'middle';
  g.fillText('NOODUITGANG', 160, 92, 336);
  // Row letters (warm, self-lit) and seat numbers (light grey on dark plate).
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  g.textAlign = 'center';
  for (let i = 0; i < L.length; i++) {
    const [x, y] = [(i % 16) * 64, 256 + Math.floor(i / 16) * 64];
    g.fillStyle = '#1a1208'; g.fillRect(x + 4, y + 4, 56, 56);
    g.fillStyle = '#ffd27a'; g.font = '800 44px "Inter Tight", Arial, sans-serif'; g.fillText(L[i], x + 32, y + 34);
  }
  for (let n = 1; n <= 64; n++) {
    const i = n - 1, x = (i % 16) * 64, y = 448 + Math.floor(i / 16) * 64;
    g.fillStyle = '#2a1d22'; g.fillRect(x, y + 10, 64, 44); g.strokeStyle = '#8d7f86'; g.lineWidth = 3; g.strokeRect(x + 5, y + 15, 54, 34);
    g.fillStyle = '#efe6e4'; g.font = '700 30px "Inter Tight", Arial, sans-serif'; g.fillText(String(n), x + 32, y + 33);
  }
  atlas = new THREE.CanvasTexture(c);
  atlas.colorSpace = THREE.NoColorSpace;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.anisotropy = 2;
  return atlas;
}

// --- materials -------------------------------------------------------------------------------------
/** Baked static geometry: vertex colours are already tone mapped display values. */
/** Static room with two baked looks: aC as seen from mid/back rows, aC2 as seen from the front rows
 *  (no screen-coloured spill on the near ceiling/walls, step lights dimmed, a fine acoustic grid on the ceiling).
 *  uNear (0..1, from the camera's distance to the screen) blends between them. */
export function dualBakedMaterial(additive: boolean, yC: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uNear: { value: 0 }, uYC: { value: yC } },
    vertexShader: `attribute vec3 aC; attribute vec3 aC2; uniform float uNear; varying vec3 vC; varying vec3 vW;
      void main(){ vC = mix(aC, aC2, uNear); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uNear; uniform float uYC; varying vec3 vC; varying vec3 vW;
      void main(){
        vec3 c = vC;
        ${additive ? '' : `if (uNear > 0.0 && vW.y > uYC - 0.02) {
          vec2 q = vW.xz * vec2(1.0 / 0.62, 1.0 / 1.24);           // long ceiling panels, joints every 0.62 x 1.24 m
          vec2 d = (0.5 - abs(fract(q) - 0.5)) * vec2(0.62, 1.24);   // metres to the nearest joint
          vec2 w = fwidth(vW.xz) * 0.75 + 0.002;
          vec2 l = 1.0 - smoothstep(vec2(0.012) - w, vec2(0.012) + w, d);
          float hv = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
          c *= 1.0 + uNear * (hv - 0.5) * 0.16;                       // panel-to-panel variation
          c *= 1.0 - uNear * 0.62 * max(l.x, l.y);                    // dark gaps between the panels
          c *= mix(1.0, 0.72 + 0.5 * exp(-max(vW.z, 0.0) / 3.0), uNear); // brightest where the screen lights it
        }`}
        gl_FragColor = vec4(c, 1.0); ${additive ? '' : DITHER} }`,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    transparent: additive, depthWrite: !additive, side: additive ? THREE.DoubleSide : THREE.FrontSide,
  });
}

/** The static room as seen from mid/back rows, colours only. */
export const plainMaterial = () => new THREE.ShaderMaterial({
  vertexShader: 'attribute vec3 aC; varying vec3 vC; void main(){ vC = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }',
});

export function bakedMaterial(additive = false, map?: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map ?? null } },
    vertexShader: `attribute vec3 aC; varying vec3 vC; ${map ? 'varying vec2 vUv;' : ''}
      void main(){ vC = aC; ${map ? 'vUv = uv;' : ''} gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC; ${map ? 'varying vec2 vUv;' : ''}
      void main(){ gl_FragColor = vec4(vC${map ? ' * texture2D(map, vUv).rgb' : ''}, 1.0); ${additive ? '' : DITHER} }`,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    transparent: additive, depthWrite: !additive, side: additive ? THREE.DoubleSide : THREE.FrontSide,
  });
}

/** Screen: the film still, shown as is (display values), with the projector's gentle hot spot. */
export function screenMaterial(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uGain: { value: 1 }, uNear: { value: 0 }, uSharp: { value: 1 }, uTx: { value: new THREE.Vector2(1 / 2048, 1 / 857) } },
    vertexShader: `attribute float aHot; varying float vHot; varying vec2 vUv;
      void main(){ vHot = aHot; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform float uGain; uniform float uNear; uniform float uSharp; uniform vec2 uTx; varying float vHot; varying vec2 vUv;
      void main(){
        vec3 c;
        if (uSharp < 0.5) { // moving: plain sampling, no 16x anisotropy
          vec2 dx = dFdx(vUv) / uTx, dy = dFdy(vUv) / uTx;
          c = textureLod(map, vUv, max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))) - 0.5)).rgb;
        } else {
          c = texture2D(map, vUv).rgb;
          vec3 b = 0.5 * (texture2D(map, vUv + uTx * 1.5).rgb + texture2D(map, vUv - uTx * 1.5).rgb);
          c = max(c + (c - b) * 0.45, 0.0);                     // light unsharp mask (sharp still frame only)
        }
        c = clamp(c * vHot * uGain, 0.0, 1.0);
        vec3 cf = c * (1.5 - 0.5 * c);                            // mid/back rows: darks lifted ~1.5x, gentle shoulder
        cf = mix(vec3(dot(cf, vec3(0.2126, 0.7152, 0.0722))), cf, 0.92);
        vec3 cn = mix(c, c * c * (3.0 - 2.0 * c), 0.45);          // front rows: gentle S-curve, no lift, more colour
        cn = clamp(mix(vec3(dot(cn, vec3(0.2126, 0.7152, 0.0722))), cn, 1.15), 0.0, 1.0);
        c = mix(cf, cn, uNear);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

/** Instanced seats, plates and people: per-instance light probe evaluated per vertex, ACES + sRGB per vertex. */
export function instancedMaterial(kind: 'seat' | 'people' | 'plate'): THREE.ShaderMaterial {
  const people = kind === 'people', plate = kind === 'plate';
  return new THREE.ShaderMaterial({
    defines: { PEOPLE: people ? 1 : 0, PLATE: plate ? 1 : 0 },
    uniforms: { map: { value: plate ? getAtlas() : null }, uRim: { value: people ? 1.5 : 0.8 }, uFarZ: { value: -1e6 } },
    vertexShader: `
      attribute vec3 aAlb; attribute float aAo;
      attribute vec3 iAmb; attribute vec3 iKey; attribute vec3 iDir; attribute vec3 iTop;
      #if PEOPLE
      attribute vec3 iCloth; attribute vec3 iHair; attribute vec3 iSkin;
      #endif
      #if PLATE
      attribute vec2 iUv; varying vec2 vUv;
      #endif
      uniform float uRim;
      uniform float uFarZ; // instances nearer to the screen than this are left out (drawn by a simpler mesh while moving)
      varying vec3 vC;
      ${GLSL_DISPLAY}
      void main(){
        if ((modelMatrix * instanceMatrix[3]).z < uFarZ) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); vC = vec3(0.0); return; }
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vec3 v = normalize(cameraPosition - wp.xyz);
        vec3 alb = aAlb;
        #if PEOPLE
        alb = aAlb.x * iCloth + aAlb.y * iSkin + aAlb.z * iHair;
        #endif
        float kd = max(dot(n, iDir), 0.0);
        vec3 E = iAmb * (0.72 + 0.28 * n.y) + iKey * kd + iTop * max(n.y, 0.0);
        float rr = 1.0 - max(dot(n, v), 0.0); float rim = rr * rr * rr * max(dot(-v, iDir) * 0.8 + 0.2, 0.0);
        #if PEOPLE
        rim = rr * rr * max(dot(-v, iDir) * 0.8 + 0.2, 0.0) * (0.35 + 0.65 * max(n.y, 0.0)); // screen light catching hair and shoulders
        #endif
        #if PEOPLE
        E *= 0.35 + 0.65 * clamp(n.y * 0.6 + 0.55, 0.0, 1.0); // soft top-lit form, darker under the chin and shoulders
        #endif
        vec3 c = alb * E * aAo + rim * uRim * aAo * (iKey * (0.25 + alb * 1.5) + iTop * 0.08);
        #if !PEOPLE && !PLATE
        c += alb * rr * rr * (iAmb * 0.9 + iTop * 0.35 + iKey * 0.25) * aAo; // velvet sheen at grazing angles
        // nearest rows: darker and less saturated so the eye goes to the screen first
        vec3 io = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float near = 1.0 - smoothstep(2.0, 6.0, length(io.xz - cameraPosition.xz));
        c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.08 * near) * (1.0 - 0.12 * near);
        // plush backs: lit at the top, falling to near-black toward the floor
        c *= mix(0.06, 1.0, pow(smoothstep(0.4, 1.06, position.y), 1.6));
        // lower down the backs sink into cool shadow under the lit top
        c = mix(vec3(0.0042, 0.0026, 0.0075), c, smoothstep(0.42, 0.92, position.y));
        // every seat top catches the screen: a soft sheen in the screen colour along the upper edge
        c += (smoothstep(0.2, 0.95, n.y) * 0.3 + rr * rr * rr * 0.2) * (iKey + iTop * 0.6) * aAo; // seat tops and shoulders catch the screen
        c /= 1.0 + 2.4 * max(max(c.r, max(c.g, c.b)) - 0.12, 0.0); // small halls with a bright film: seats never outshine the screen
        #endif
        #if PLATE
        c += vec3(0.16, 0.145, 0.15); // the numbers are lightly backlit, so you can read them in the dark
        #endif
        vC = toDisplay(c);
        #if PLATE
        vUv = iUv + uv * vec2(0.0625);
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
        #if PEOPLE
        // Leave out the people in the two rows straight ahead, so the closest heads don't dominate the view.
        vec3 o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float ahead = cameraPosition.z - o.z;
        if (ahead > 0.4 && ahead < 2.75 && abs(o.x - cameraPosition.x) < 1.6) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
        #endif
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec3 vC;
      #if PLATE
      varying vec2 vUv;
      #endif
      void main(){
        #if PLATE
        gl_FragColor = vec4(vC * texture2D(map, vUv).rgb, 1.0);
        #else
        gl_FragColor = vec4(vC, 1.0);
        ${DITHER}
        #endif
      }`,
  });
}

/** Camera-facing soft glows (downlights, step lights, lens). Size in metres. */
export function glowPointsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 500 } },
    vertexShader: `attribute vec3 aC; attribute float aSize; uniform float uScale; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = aC;
        gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.1), 1.0, 160.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC;
      void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = max(1.0 - r2, 0.0); a = a * a * a + 2.5 * max(1.0 - r2 * 12.0, 0.0);
        gl_FragColor = vec4(vC * a, 1.0); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
}
