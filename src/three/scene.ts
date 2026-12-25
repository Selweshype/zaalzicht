// Builds one cinema hall in 3D from the hall spec (metres, same coordinates as src/hall/layout.ts):
// stadium risers with aisle steps, acoustic side walls with light slots, coffered ceiling with
// downlights, curved screen in black masking, projection booth + haze beam, exit signs, instanced
// seats with armrests/cupholders/number plates and instanced seated people. Lighting is baked per
// vertex (static) or evaluated per vertex from per-seat light probes (instanced). Owned by the 3D builder.
import * as THREE from 'three';
import type { Hall, SeatInfo } from '../data/types';
import { seatsOf } from '../hall/layout';
import { hash, mulberry32 } from '../data/demo';
import {
  ATLAS, LIGHT_DOWN, LIGHT_FACING, LIGHT_OMNI, MB, type Rig, type V3, bakedMaterial, plainMaterial, dualBakedMaterial, eRoom, eScreen, getAtlas,
  glowPointsMaterial, hexLin, instancedMaterial, letterUv, mix3, mul, numberCell, screenMaterial, toDisplay,
} from './kit';

const SCR_L = 7.5;
const SPILL = 2.7;
const ROOM_RATIO = 0.42;   // brightest room surface (side wall front) vs the screen's mean displayed luminance
const STRIP_RATIO = 0.62; // brightest wall strip vs the screen   // floor for the film's mean luminance when it lights the room     // extra screen-coloured spill on the room (irradiance near the screen)      // screen radiance scale (linear)
const BOUNCE = 0.011;   // share of screen light that bounces around the room
const NX = 8, NY = 4;   // screen light samples

export interface HallScene {
  group: THREE.Group;
  setArt(art: HTMLCanvasElement): void;
  setOccupied(occ: Set<string>): void;
  setPointScale(px: number): void;
  /** Skip drawing instanced rows more than 2 rows behind this row (they are behind the camera). */
  setViewRow(row: number): void;
  /** Full detail for the sharp still frame; simpler people while the camera moves (low resolution, a few pixels per head). */
  setDetail(full: boolean): void;
  /** The scene in small parts, opaque first, so a sharp frame can be drawn over several frames. */
  slices: number;
  /** Show only part i (0..slices-1), or everything with -1. */
  showSlice(i: number): void;
  /** Leave out room surfaces entirely behind this z (Infinity: draw everything). */
  setCut(z: number): void;
  /** Camera distance from the screen (z): blends the front-row look of the room. */
  setViewer(z: number): void;
  artSig(art: HTMLCanvasElement): number;
  dispose(): void;
}

interface ArtInfo { cells: V3[]; avg: V3; uv: [number, number, number, number]; sig: number }
function analyse(art: HTMLCanvasElement, aspect: number): ArtInfo {
  const aa = art.width / art.height;
  let sx = 0, sy = 0, sw = art.width, sh = art.height;
  if (aspect < aa) { sw = art.height * aspect; sx = (art.width - sw) / 2; } else { sh = art.width / aspect; sy = (art.height - sh) / 2; }
  const c = document.createElement('canvas');
  c.width = 32; c.height = 16;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(art, sx, sy, sw, sh, 0, 0, 32, 16);
  const d = g.getImageData(0, 0, 32, 16).data;
  const lin = (v: number) => { const c2 = v / 255; return c2 <= 0.04045 ? c2 / 12.92 : Math.pow((c2 + 0.055) / 1.055, 2.4); };
  const cells: V3[] = [];
  const avg: V3 = [0, 0, 0];
  let sig = 0;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const acc: V3 = [0, 0, 0];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const o = ((j * 4 + y) * 32 + i * 4 + x) * 4;
      acc[0] += lin(d[o]); acc[1] += lin(d[o + 1]); acc[2] += lin(d[o + 2]);
      sig = (Math.imul(sig, 31) + d[o] + d[o + 1] * 7 + d[o + 2] * 13) | 0;
    }
    cells.push(mul(acc, 1 / 16));
    avg[0] += acc[0] / 512; avg[1] += acc[1] / 512; avg[2] += acc[2] / 512;
  }
  return { cells, avg, uv: [sx / art.width, 1 - (sy + sh) / art.height, (sx + sw) / art.width, 1 - sy / art.height], sig };
}

export function buildHall(hall: Hall, art: HTMLCanvasElement, occupied: Set<string>): HallScene {
  const group = new THREE.Group();
  const seats = seatsOf(hall);
  const R = hall.rows.length;
  const W = hall.roomWidth, hw = W / 2;
  const sc = hall.screen, sTop = sc.bottom + sc.height, curve = Math.max(0, sc.curve);
  const rowZ = (i: number) => hall.firstRowDistance + i * hall.rowDepth;
  const fl = (i: number) => i * hall.riser;
  const zb = (i: number) => rowZ(i) + Math.min(0.55, hall.rowDepth * 0.47);
  const zWall = -0.45;
  const zBack = rowZ(R - 1) + 1.75;
  const yC = Math.max(sTop + 1.5, fl(R - 1) + 3.9);
  const stageH = Math.max(0.2, Math.min(0.5, sc.bottom - 0.35));
  const zStage = curve + 0.75;
  const sw = hall.seatWidth;
  const wallLin = hexLin(hall.wallColor);
  const seatLin = mix3(mul(hexLin(hall.seatColor), 1.7), [0.06, 0.05, 0.05], 0.12);
  const slope = (z: number) => Math.max(0, Math.min(R - 1, (z - rowZ(0)) / hall.rowDepth)) * hall.riser;
  const floorAt = (z: number) => { let i = 0; while (i < R - 1 && z >= zb(i)) i++; return fl(i); };

  // Screen surface: cylinder section with sagitta `curve` (edges towards the audience).
  const Rad = curve > 0.01 ? (sc.width * sc.width / 4 + curve * curve) / (2 * curve) : 0;
  const phi = Rad ? Math.asin(sc.width / 2 / Rad) : 0;
  const scrPt = (u: number): [number, number, number, number] => { // u -1..1 -> x, z, nx, nz
    if (!Rad) return [u * sc.width / 2, 0, 0, 1];
    const t = u * phi; return [Rad * Math.sin(t), Rad * (1 - Math.cos(t)), -Math.sin(t), Math.cos(t)];
  };

  // Seats per row and the aisle intervals beside them.
  const byRow: SeatInfo[][] = Array.from({ length: R }, () => []);
  for (const s of seats) byRow[s.rowIndex].push(s);
  const runs = byRow.map((row) => {
    const xs = row.map((s) => s.x).sort((a, b) => a - b);
    const out: [number, number][] = [];
    for (const x of xs) {
      const last = out[out.length - 1];
      if (last && x - sw / 2 - last[1] < sw * 0.5) last[1] = x + sw / 2;
      else out.push([x - sw / 2, x + sw / 2]);
    }
    return out.map(([a, b]) => [a - 0.04, b + 0.04] as [number, number]);
  });
  const aisles = runs.map((rr) => {
    const out: [number, number][] = [];
    let x = -hw + 0.02;
    for (const [a, b] of rr) { if (a - x > 0.4) out.push([x, a - 0.03]); x = b + 0.03; }
    if (hw - 0.02 - x > 0.4) out.push([x, hw - 0.02]);
    return out;
  });
  const inRun = (i: number, x: number) => runs[i].some(([a, b]) => x > a - 0.05 && x < b + 0.05);

  // ---------------------------------------------------------------- light rig
  const L: number[] = [];
  const light = (p: V3, c: V3, kind: number, axis: V3 = [0, -1, 0]) => L.push(p[0], p[1], p[2], c[0], c[1], c[2], axis[0], axis[1], axis[2], kind);
  const WARM: V3 = [1, 0.62, 0.32];
  const st = new MB();      // static lit geometry
  const glow = new MB();
  // side-wall light strips: recoloured from the screen spill in applyArt (static verts, and their glow verts)
  const stripV: number[] = [], stripG: number[] = [];    // additive glows (emissive = display colour)
  const signs = new MB();   // atlas-textured self-lit signs
  const pts: number[] = [], ptC: number[] = [], ptS: number[] = [];
  const point = (p: V3, c: V3, size: number) => { pts.push(p[0], p[1], p[2]); ptC.push(c[0], c[1], c[2]); ptS.push(size); };

  // ---------------------------------------------------------------- floor, risers, aisle steps
  const carpet: V3 = [0.06, 0.045, 0.048];
  const aisleCarpet: V3 = [0.075, 0.055, 0.055];
  for (let i = 0; i < R; i++) {
    const z0 = i === 0 ? zStage : zb(i - 1), z1 = i === R - 1 ? zBack : zb(i), y = fl(i);
    const ao = (x: number, _y: number, z: number) => {
      if (!inRun(i, x)) return Math.abs(x) > hw - 0.4 ? 0.7 : 1;
      return z > rowZ(i) - 0.3 ? 0.35 : 0.7;
    };
    st.quad([-hw, y, z1], [hw, y, z1], [hw, y, z0], [-hw, y, z0], i === R - 1 ? aisleCarpet : carpet,
      { nu: Math.ceil(W / 0.9), nv: Math.max(2, Math.ceil((z1 - z0) / 0.45)), ao });
    if (i > 0) st.quad([hw, fl(i - 1), z0], [-hw, fl(i - 1), z0], [-hw, y, z0], [hw, y, z0], [0.02, 0.018, 0.02], { nu: Math.ceil(W / 2), ao: 0.6 });
  }
  const stepLed: V3 = [0.62, 0.46, 0.3];
  for (let i = 1; i < R; i++) {
    const n = Math.max(1, Math.round(hall.riser / 0.17));
    const t = Math.min(0.3, (hall.rowDepth * 0.7) / n);
    const zr = zb(i - 1), y0 = fl(i - 1);
    for (const [a, b] of aisles[i - 1]) {
      const lx = b - a > 0.7 ? [a + 0.14, b - 0.14] : [(a + b) / 2];
      for (let k = 1; k <= n; k++) {
        const yk = y0 + (k * hall.riser) / n, zf = zr - (n - k) * t;
        if (k < n) st.box(a, y0, zf, b, yk, zr, aisleCarpet, { skip: '-y+z', nu: Math.max(1, Math.round((b - a) / 1.2)), ao: 0.85 });
        // nosing strip + small LED step lights
        st.box(a, yk - 0.012, zf - 0.015, b, yk + 0.004, zf + 0.03, [0.02, 0.02, 0.02], { skip: '-y+z', emi: mul(WARM, 0.08) });
        for (const x of lx) { point([x, yk + 0.02, zf + 0.01], stepLed, 0.11); st.box(x - 0.03, yk - 0.01, zf - 0.016, x + 0.03, yk + 0.008, zf - 0.005, [0, 0, 0], { skip: '-y+z', emi: [2.2, 1.6, 1.0] }); }
      }
      light([(a + b) / 2, y0 + hall.riser, zr - 0.1], mul(WARM, 0.03), LIGHT_OMNI);
    }
  }

  // ---------------------------------------------------------------- stage, screen, masking, front wall
  const black: V3 = [0.006, 0.0055, 0.006];
  const bezel: V3 = [0.03, 0.026, 0.027]; // dark matte frame: catches a little spill, never reads as a light strip
  const stX = Math.min(hw - 0.05, sc.width / 2 + 0.9);
  st.box(-stX, 0, zWall, stX, stageH, zStage, [0.1, 0.09, 0.09], { skip: '-y-z', nu: Math.ceil(stX / 1.2), nv: 3 });
  {
    // stage front: warm lit nosing, a row of small floor LEDs and a soft wash onto the stage face and carpet
    st.box(-stX, stageH - 0.028, zStage - 0.01, stX, stageH + 0.004, zStage + 0.022, [0, 0, 0], { skip: '-y-z', emi: [0.07, 0.03, 0.01], nu: Math.ceil(stX / 1.2) });
    const zS2 = zStage + 0.42, hS2 = stageH * 0.5;
    const nl = Math.max(4, Math.round((2 * stX) / 0.75));
    void nl;
    const cc: V3 = [0.12, 0.05, 0.018];
    // a carpeted step in front of the stage, with its own (dimmer) lit nosing: a second edge that gives the floor depth
    st.box(-stX + 0.3, 0, zStage, stX - 0.3, hS2, zS2, [0.05, 0.04, 0.042], { skip: '-y-z', nu: Math.ceil(stX / 1.2), nv: 2 });
    st.box(-stX + 0.3, hS2 - 0.022, zS2 - 0.01, stX - 0.3, hS2 + 0.004, zS2 + 0.018, [0, 0, 0], { skip: '-y-z', emi: [0.045, 0.02, 0.007], nu: Math.ceil(stX / 1.2) });
    const gq = (p0: V3, p1: V3, p2: V3, p3: V3, c0: V3, c1: V3, n: V3) => {
      const i0 = glow.vert(p0[0], p0[1], p0[2], n[0], n[1], n[2], [0, 0, 0], c0, 1), i1 = glow.vert(p1[0], p1[1], p1[2], n[0], n[1], n[2], [0, 0, 0], c0, 1);
      const i2 = glow.vert(p2[0], p2[1], p2[2], n[0], n[1], n[2], [0, 0, 0], c1, 1), i3 = glow.vert(p3[0], p3[1], p3[2], n[0], n[1], n[2], [0, 0, 0], c1, 1);
      glow.idx.push(i0, i1, i2, i0, i2, i3, i0, i2, i1, i0, i3, i2);
    };
    gq([-stX, stageH - 0.03, zStage + 0.005], [stX, stageH - 0.03, zStage + 0.005], [stX, stageH * 0.35, zStage + 0.005], [-stX, stageH * 0.35, zStage + 0.005], cc, [0, 0, 0], [0, 0, 1]);
    gq([-stX + 0.3, 0.006, zS2], [stX - 0.3, 0.006, zS2], [stX - 0.3, 0.006, zS2 + 1.6], [-stX + 0.3, 0.006, zS2 + 1.6], mul(cc, 0.7), [0, 0, 0], [0, 1, 0]);
  }
  st.quad([-hw, -0.1, zWall], [hw, -0.1, zWall], [hw, yC, zWall], [-hw, yC, zWall], [0.05, 0.044, 0.046], { nu: Math.ceil(W / 2), nv: Math.ceil(yC / 2) });
  // masking: black border following the curve, plus side returns back to the wall
  const NS = 36;
  const mb = 0.32;
  for (let k = 0; k < NS; k++) {
    const [xa, za] = scrPt(-1 + (2 * k) / NS), [xb, zb2] = scrPt(-1 + (2 * (k + 1)) / NS);
    st.quad([xa, sTop, za + 0.01], [xb, sTop, zb2 + 0.01], [xb, sTop + mb, zb2 + 0.01], [xa, sTop + mb, za + 0.01], black);
    st.quad([xa, stageH, za + 0.01], [xb, stageH, zb2 + 0.01], [xb, sc.bottom, zb2 + 0.01], [xa, sc.bottom, za + 0.01], black);
    // thin bezel at the outer edge of the masking, and a fine lip right at the picture edge
    st.quad([xa, sTop + mb, za + 0.02], [xb, sTop + mb, zb2 + 0.02], [xb, sTop + mb + 0.045, zb2 + 0.02], [xa, sTop + mb + 0.045, za + 0.02], bezel);
    st.quad([xa, stageH + 0.02, za + 0.02], [xb, stageH + 0.02, zb2 + 0.02], [xb, stageH + 0.06, zb2 + 0.02], [xa, stageH + 0.06, za + 0.02], bezel);
  }
  for (const s of [-1, 1]) {
    const [xe, ze] = scrPt(s);
    const x0 = s < 0 ? xe - mb : xe, x1 = s < 0 ? xe : xe + mb;
    st.box(x0, stageH, zWall, x1, sTop + mb, ze + 0.01, black, { skip: '-y-z' });
    const bx = s < 0 ? xe - mb - 0.045 : xe + mb;
    st.box(bx, stageH + 0.02, ze, bx + 0.045, sTop + mb + 0.045, ze + 0.025, bezel, { skip: '-y-z' });
  }

  // lit columns on the front wall either side of the masking
  {
    const xe = Math.abs(scrPt(1)[0]) + mb;
    const free = hw - xe;
    if (free > 0.7) {
      for (const s of [-1, 1]) for (const f of free > 1.6 ? [0.35, 0.7] : [0.5]) {
        const x = s * (xe + free * f);
        st.quad([x - 0.025, 0.3, zWall + 0.02], [x + 0.025, 0.3, zWall + 0.02], [x + 0.025, yC - 0.5, zWall + 0.02], [x - 0.025, yC - 0.5, zWall + 0.02], [0, 0, 0], { emi: [0.0, 0.0, 0.0] });
        const cc: V3 = [0.16, 0.08, 0.03];
        const a0 = glow.vert(x, 0.3, zWall + 0.03, 0, 0, 1, [0, 0, 0], cc, 1), a1 = glow.vert(x, yC - 0.5, zWall + 0.03, 0, 0, 1, [0, 0, 0], cc, 1);
        for (const d of [-0.45, 0.45]) {
          const b0 = glow.vert(x + d, 0.3, zWall + 0.03, 0, 0, 1, [0, 0, 0], [0, 0, 0], 1), b1 = glow.vert(x + d, yC - 0.5, zWall + 0.03, 0, 0, 1, [0, 0, 0], [0, 0, 0], 1);
          glow.idx.push(a0, b0, b1, a0, b1, a1);
        }
        for (const t of [0.2, 0.5, 0.8]) light([x, 0.3 + (yC - 0.8) * t, zWall + 0.15], mul(WARM, 0.3), LIGHT_FACING, [0, 0, 1]);
      }
    }
  }

  // ---------------------------------------------------------------- side walls
  const wallBase = mix3(wallLin, [0.03, 0.026, 0.028], 0.5);
  const panelA = mix3(mul(wallLin, 1.2), [0.05, 0.04, 0.04], 0.6), panelB = mul(panelA, 0.78);
  const zp0 = curve + 2.6, zp1 = zBack - 0.25;
  const pw = 1.2, gap = 0.04;
  const ncol = Math.max(1, Math.floor((zp1 - zp0) / pw));
  const yTop = yC - 0.55;
  const wq = (s: number, za: number, zb3: number, ya: number, yb: number, inset: number, alb: V3, q: Parameters<MB['quad']>[5] = {}, m = st) => {
    const x = s * (hw - inset);
    if (s < 0) m.quad([x, ya, zb3], [x, ya, za], [x, yb, za], [x, yb, zb3], alb, q);
    else m.quad([x, ya, za], [x, ya, zb3], [x, yb, zb3], [x, yb, za], alb, q);
  };
  for (const s of [-1, 1]) {
    const nrm: V3 = [-s, 0, 0];
    // front stretch of the side wall (beside the screen): two receding warm strips
    {
      const za0 = zWall + 0.25, zb0 = zp0 - 0.1, yb0 = 2.25;
      const n0 = Math.max(1, Math.round((zb0 - za0) / 1.2));
      for (let c = 0; c < n0 && zb0 - za0 > 0.8; c++) {
        const za = za0 + ((zb0 - za0) * c) / n0 + 0.02, zb3 = za0 + ((zb0 - za0) * (c + 1)) / n0 - 0.02;
        wq(s, za, zb3, yb0, yTop, 0.05, c % 2 ? panelA : panelB, { nv: Math.ceil((yTop - yb0) / 1.1) });
      }
    }
    for (const yy of [2.6, 3.4, 4.2]) if (yy < yTop - 0.2 && zp0 - zWall > 1) {
      const nb = st.p.length / 3;
      wq(s, zWall + 0.25, zp0 - 0.15, yy - 0.026, yy + 0.026, 0.056, [0, 0, 0], { emi: [1.9, 0.5, 0.12], nu: Math.ceil((zp0 - zWall) / 1.2) });
      for (let q = nb; q < st.p.length / 3; q++) stripV.push(q);
      const gx = s * (hw - 0.06), cc: V3 = [0.075, 0.022, 0.006];
      for (const dir of [-1, 1]) {
        const a0 = glow.vert(gx, yy, zWall + 0.25, -s, 0, 0, [0, 0, 0], cc, 1), a1 = glow.vert(gx, yy, zp0 - 0.15, -s, 0, 0, [0, 0, 0], cc, 1);
        stripG.push(a0, a1);
        const a2 = glow.vert(gx, yy + dir * 0.22, zp0 - 0.15, -s, 0, 0, [0, 0, 0], [0, 0, 0], 1), a3 = glow.vert(gx, yy + dir * 0.22, zWall + 0.25, -s, 0, 0, [0, 0, 0], [0, 0, 0], 1);
        glow.idx.push(a0, a1, a2, a0, a2, a3, a0, a2, a1, a0, a3, a2);
      }
    }
    wq(s, zWall, zBack, -0.2, yC, 0, wallBase, { nu: Math.ceil((zBack - zWall) / 1.2), nv: Math.ceil(yC / 1.5) });
    for (let c = 0; c < ncol; c++) {
      const za = zp0 + c * pw + gap / 2, zb3 = za + pw - gap;
      const yb = slope((za + zb3) / 2) + 1.02;
      const alb = c % 2 ? panelA : panelB;
      const ins = 0.07;
      wq(s, za, zb3, yb, yTop, ins, alb, { nv: Math.ceil((yTop - yb) / 1.1), ao: (_x, y) => 0.8 + 0.2 * Math.min(1, (y - yb) / 2) });
      // panel edges (depth) facing the screen and the back
      const x0 = s < 0 ? -hw : hw - ins, x1 = s < 0 ? -hw + ins : hw;
      st.box(x0, yb, za, x1, yTop, zb3, mul(alb, 0.7), { skip: s < 0 ? '-x+x+y' : '+x-x+y', nv: 2 });
      // receding LED strips: one dash per panel on lines parallel to the stadium slope, each with a soft wash
      {
        const z0 = za + 0.03, z1 = zb3 - 0.03, ex = s * (hw - ins - 0.006), gx = s * (hw - ins - 0.012);
        const e: V3 = [1.9, 0.5, 0.12], cc: V3 = [0.075, 0.022, 0.006];
        let row = 0;
        for (let o = 1.1; slope((z0 + z1) / 2) + o < yTop - 0.2; o += 0.62, row++) {
          const dl = (z1 - z0) * 0.55, za2 = (row + c) % 2 ? z0 : z1 - dl, zb2s = za2 + dl;
          const y0 = slope(za2) + o, y1 = slope(zb2s) + o;
          const v0 = st.vert(ex, y0 - 0.022, za2, -s, 0, 0, [0, 0, 0], e, 1), v1 = st.vert(ex, y1 - 0.022, zb2s, -s, 0, 0, [0, 0, 0], e, 1);
          const v2 = st.vert(ex, y1 + 0.022, zb2s, -s, 0, 0, [0, 0, 0], e, 1), v3 = st.vert(ex, y0 + 0.022, za2, -s, 0, 0, [0, 0, 0], e, 1);
          if (s < 0) st.idx.push(v1, v0, v3, v1, v3, v2); else st.idx.push(v0, v1, v2, v0, v2, v3);
          stripV.push(v0, v1, v2, v3);
          for (const dir of [-1, 1]) {
            const h = dir > 0 ? 0.26 : 0.18;
            const a0 = glow.vert(gx, y0, za2, -s, 0, 0, [0, 0, 0], cc, 1), a1 = glow.vert(gx, y1, zb2s, -s, 0, 0, [0, 0, 0], cc, 1);
            stripG.push(a0, a1);
            const a2 = glow.vert(gx, y1 + dir * h, zb2s, -s, 0, 0, [0, 0, 0], [0, 0, 0], 1), a3 = glow.vert(gx, y0 + dir * h, za2, -s, 0, 0, [0, 0, 0], [0, 0, 0], 1);
            glow.idx.push(a0, a1, a2, a0, a2, a3);
          }
        }
        light([s * (hw - 0.9), (yb + yTop) / 2, (za + zb3) / 2], mul(WARM, 0.25), LIGHT_FACING, nrm);
      }
      // light slot every third gap: vertical warm line with a soft wash
      if ((c + 1) % 2 === 0 && c < ncol - 1) {
        const zg = zb3 + gap / 2, ys = yb + 0.05, ye = yTop - 0.05;
        wq(s, zg - 0.02, zg + 0.02, ys, ye, 0.02, [0, 0, 0], { emi: [2.2, 1.35, 0.65] });
        const gx = s * (hw - 0.085);
        const cc: V3 = [0.3, 0.18, 0.08];
        const nv = 6;
        for (let j = 0; j < nv; j++) {
          const ya2 = ys + ((ye - ys) * j) / nv, yb2 = ys + ((ye - ys) * (j + 1)) / nv;
          const fa = Math.sin((Math.PI * j) / nv) * 0.7 + 0.3, fb = Math.sin((Math.PI * (j + 1)) / nv) * 0.7 + 0.3;
          for (const side of [-1, 1]) {
            const zo = zg + side * 0.5;
            const i0 = glow.vert(gx, ya2, zg, nrm[0], 0, 0, [0, 0, 0], mul(cc, fa), 1);
            const i1 = glow.vert(gx, ya2, zo, nrm[0], 0, 0, [0, 0, 0], [0, 0, 0], 1);
            const i2 = glow.vert(gx, yb2, zo, nrm[0], 0, 0, [0, 0, 0], [0, 0, 0], 1);
            const i3 = glow.vert(gx, yb2, zg, nrm[0], 0, 0, [0, 0, 0], mul(cc, fb), 1);
            glow.idx.push(i0, i1, i2, i0, i2, i3);
          }
        }
        for (const f of [0.2, 0.5, 0.8]) light([s * (hw - 0.3), ys + (ye - ys) * f, zg], mul(WARM, 0.22), LIGHT_FACING, nrm);
      }
      // surround speaker on every fourth panel
      if (c % 4 === 2) {
        const zc = (za + zb3) / 2, yc = yTop - 1.3;
        const sx0 = s < 0 ? -hw + ins : hw - ins - 0.3, sx1 = s < 0 ? -hw + ins + 0.3 : hw - ins;
        st.box(sx0, yc - 0.33, zc - 0.24, sx1, yc + 0.33, zc + 0.24, [0.012, 0.012, 0.013], { skip: s < 0 ? '-x' : '+x' });
        wq(s, zc - 0.2, zc + 0.2, yc - 0.29, yc + 0.29, ins + 0.305, [0.03, 0.03, 0.032]);
      }
    }
    // diagonal LED line following the stadium slope, with a soft band of light
    const zs = [zp0, Math.max(zp0, rowZ(0)), Math.max(zp0, rowZ(R - 1)), zp1];
    for (let k = 0; k < 3; k++) {
      const za = zs[k], zb3 = zs[k + 1];
      if (zb3 - za < 0.01) continue;
      const ya = slope(za) + 0.93, yb = slope(zb3) + 0.93;
      const ex = s * (hw - 0.035), gx = s * (hw - 0.04);
      const e: V3 = [1.5, 0.9, 0.45];
      const v0 = st.vert(ex, ya - 0.02, za, -s, 0, 0, [0, 0, 0], e, 1), v1 = st.vert(ex, yb - 0.02, zb3, -s, 0, 0, [0, 0, 0], e, 1);
      const v2 = st.vert(ex, yb + 0.02, zb3, -s, 0, 0, [0, 0, 0], e, 1), v3 = st.vert(ex, ya + 0.02, za, -s, 0, 0, [0, 0, 0], e, 1);
      if (s < 0) st.idx.push(v1, v0, v3, v1, v3, v2); else st.idx.push(v0, v1, v2, v0, v2, v3);
      const gc: V3 = [0.16, 0.095, 0.045];
      for (const dir of [-1, 1]) {
        const h = dir > 0 ? 0.55 : 0.4;
        const a0 = glow.vert(gx, ya, za, -s, 0, 0, [0, 0, 0], gc, 1), a1 = glow.vert(gx, yb, zb3, -s, 0, 0, [0, 0, 0], gc, 1);
        const a2 = glow.vert(gx, yb + dir * h, zb3, -s, 0, 0, [0, 0, 0], [0, 0, 0], 1), a3 = glow.vert(gx, ya + dir * h, za, -s, 0, 0, [0, 0, 0], [0, 0, 0], 1);
        glow.idx.push(a0, a1, a2, a0, a2, a3);
      }
      for (let z = za; z < zb3; z += 2) light([s * (hw - 0.15), slope(z) + 0.93, z], mul(WARM, 0.09), LIGHT_FACING, nrm);
    }
    // ceiling cove line
    wq(s, zWall + 0.6, zBack, yC - 0.33, yC - 0.31, 0.05, [0, 0, 0], { emi: [0.9, 0.08, 0.14] });
    for (let z = zWall + 2; z < zBack; z += 3.5) light([s * (hw - 0.2), yC - 0.25, z], mul(WARM, 0.07), LIGHT_OMNI);
    // front exit: door + NOODUITGANG sign sticking out of the wall
    const zd0 = curve + 0.6, zd1 = zd0 + 1.1;
    if (zp0 - zd1 > 0.15) {
      wq(s, zd0, zd1, 0, 2.2, 0.01, [0.016, 0.016, 0.018]);
      wq(s, zd0 - 0.06, zd0, 0, 2.26, 0.03, [0.05, 0.05, 0.055]);
      wq(s, zd1, zd1 + 0.06, 0, 2.26, 0.03, [0.05, 0.05, 0.055]);
      wq(s, zd0 - 0.06, zd1 + 0.06, 2.2, 2.26, 0.03, [0.05, 0.05, 0.055]);
      exitSign(s, (zd0 + zd1) / 2, 2.62);
    }
  }
  function exitSign(s: number, zc: number, y: number) {
    const xa = s * (hw - 0.05), xb = s * (hw - 0.7);
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
    signs.box(x0, y - 0.11, zc - 0.025, x1, y + 0.11, zc + 0.025, [0, 0, 0], { skip: '+x-x+y-y', uv: ATLAS.exit, emi: [1, 1, 1] });
    st.box(x0, y - 0.115, zc - 0.03, x1, y + 0.115, zc + 0.03, [0.02, 0.02, 0.02], { skip: '+z-z' });
    point([(x0 + x1) / 2, y, zc], [0.02, 0.2, 0.07], 1.6);
    light([(x0 + x1) / 2, y, zc + 0.3], [0.004, 0.06, 0.02], LIGHT_OMNI);
  }

  // ---------------------------------------------------------------- ceiling: coffers + downlights
  const ceil: V3 = [0.026, 0.022, 0.024];
  st.quad([-hw, yC, zWall], [hw, yC, zWall], [hw, yC, zBack], [-hw, yC, zBack], ceil, { nu: Math.ceil(W / 1.6), nv: Math.ceil((zBack - zWall) / 1.6) });
  const beam: V3 = [0.03, 0.026, 0.027];
  const zBeams: number[] = [];
  for (let z = zWall + 1.9; z < zBack - 0.8; z += 3.2) zBeams.push(z);
  for (const z of zBeams) st.box(-hw, yC - 0.36, z - 0.14, hw, yC, z + 0.14, beam, { skip: '+y', nu: Math.ceil(W / 1.6) });
  const nc = Math.max(3, Math.round(W / 3.6)), cw = W / nc;
  for (let k = 1; k < nc; k++) st.box(-hw + k * cw - 0.12, yC - 0.3, zWall, -hw + k * cw + 0.12, yC, zBack, beam, { skip: '+y', nv: Math.ceil((zBack - zWall) / 1.6) });
  const zCells = [zWall, ...zBeams, zBack];
  for (let j = 0; j < zCells.length - 1; j++) {
    const zc = (zCells[j] + zCells[j + 1]) / 2;
    if (zCells[j + 1] - zCells[j] < 1.2) continue;
    for (let k = 0; k < nc; k++) {
      const xc = -hw + (k + 0.5) * cw;
      for (const dx of cw > 3 ? [-cw / 4, cw / 4] : [0]) {
        const x = xc + dx, y = yC - 0.005, r = 0.045;
        const c0 = st.vert(x, y - 0.002, zc, 0, -1, 0, [0, 0, 0], [2.6, 2.0, 1.4], 1);
        for (let a = 0; a < 8; a++) {
          const t0 = (a / 8) * Math.PI * 2, t1 = ((a + 1) / 8) * Math.PI * 2;
          const v0 = st.vert(x + Math.cos(t0) * r, y, zc + Math.sin(t0) * r, 0, -1, 0, [0, 0, 0], [0.5, 0.38, 0.26], 1);
          const v1 = st.vert(x + Math.cos(t1) * r, y, zc + Math.sin(t1) * r, 0, -1, 0, [0, 0, 0], [0.5, 0.38, 0.26], 1);
          st.idx.push(c0, v0, v1);
        }
        light([x, y - 0.1, zc], [0.2, 0.15, 0.1], LIGHT_DOWN);
      }
    }
  }

  // ---------------------------------------------------------------- back wall, booth window, back exits
  const yLast = fl(R - 1);
  st.quad([hw, yLast - 0.1, zBack], [-hw, yLast - 0.1, zBack], [-hw, yC, zBack], [hw, yC, zBack], wallBase, { nu: Math.ceil(W / 1.5), nv: Math.ceil((yC - yLast) / 1.5) });
  const yWin = Math.min(yC - 0.9, yLast + 3.0);
  st.box(-0.75, yWin - 0.42, zBack - 0.04, 0.75, yWin + 0.42, zBack, [0.004, 0.005, 0.007], { skip: '+z', emi: [0.03, 0.035, 0.05] });
  for (const s of [-1, 1]) st.box(s * 2.4 - 0.35, yWin - 0.25, zBack - 0.03, s * 2.4 + 0.35, yWin + 0.25, zBack, [0.004, 0.005, 0.007], { skip: '+z', emi: [0.015, 0.018, 0.025] });
  const lens: V3 = [0, yWin - 0.08, zBack - 0.06];
  point(lens, [0.9, 0.88, 0.85], 0.55);
  for (const s of [-1, 1]) {
    const x = s * (hw - 1.6);
    st.box(x - 0.55, yLast, zBack - 0.02, x + 0.55, yLast + 2.2, zBack, [0.016, 0.016, 0.018], { skip: '+z-y' });
    signs.quad([x + 0.32, yLast + 2.4, zBack - 0.03], [x - 0.32, yLast + 2.4, zBack - 0.03], [x - 0.32, yLast + 2.62, zBack - 0.03], [x + 0.32, yLast + 2.62, zBack - 0.03], [0, 0, 0], { uv: ATLAS.exit, emi: [1, 1, 1] });
    point([x, yLast + 2.5, zBack - 0.1], [0.02, 0.2, 0.07], 1.4);
  }

  // ---------------------------------------------------------------- seats (instanced)
  const seatGeo = seatGeometry(sw, seatLin);
  const armGeo = armGeometry();
  const plateGeo = plateGeometry();
  const nS = seats.length;
  const seatMat = instancedMaterial('seat');
  const seatMesh = new THREE.InstancedMesh(seatGeo, seatMat, nS);
  const plateMesh = new THREE.InstancedMesh(plateGeo, instancedMaterial('plate'), nS);
  const arms: { x: number; s: SeatInfo }[] = [];
  const m4 = new THREE.Matrix4();
  const plateUv = new Float32Array(nS * 2);
  seats.forEach((s, i) => {
    m4.makeTranslation(s.x, s.floorY, s.z);
    seatMesh.setMatrixAt(i, m4); plateMesh.setMatrixAt(i, m4);
    const [u, v] = numberCell(s.number); plateUv[i * 2] = u; plateUv[i * 2 + 1] = v;
  });
  plateGeo.setAttribute('iUv', new THREE.InstancedBufferAttribute(plateUv, 2));
  for (let r = 0; r < R; r++) {
    const row = [...byRow[r]].sort((a, b) => a.x - b.x);
    const love = hall.rows[r].kind === 'love';
    row.forEach((s, k) => {
      const prev = row[k - 1];
      const joined = prev && s.x - prev.x < sw * 1.5;
      if (!joined) arms.push({ x: s.x - sw / 2, s });
      if (!(love && k % 2 === 0 && row[k + 1] && row[k + 1].x - s.x < sw * 1.5)) arms.push({ x: s.x + sw / 2, s });
    });
    // row letters at both ends of every run, angled towards the back so you can read them from behind
    for (const [a, b] of runs[r]) {
      for (const [ex, dir] of [[a, -1], [b, 1]] as [number, number][]) {
        const cx = ex + dir * 0.03, z = rowZ(r) + 0.42, y = fl(r) + 0.48, h = 0.055, u = 0.04;
        signs.quad([cx - u, y - h, z + dir * u], [cx + u, y - h, z - dir * u], [cx + u, y + h, z - dir * u], [cx - u, y + h, z + dir * u], [0, 0, 0], { uv: letterUv(r), emi: [0.9, 0.9, 0.9] });
      }
    }
  }
  const armMesh = new THREE.InstancedMesh(armGeo, seatMat, arms.length);
  arms.forEach((a, i) => { m4.makeTranslation(a.x, a.s.floorY, a.s.z); armMesh.setMatrixAt(i, m4); });
  const armRows = arms.map((a) => a.s.rowIndex);

  // Far rows while the camera moves: each seat a few pixels wide, so six faces instead of dozens, and no armrests.
  const farGeo = farSeatGeometry(sw, seatLin), farMat = instancedMaterial('seat');
  const farMesh = new THREE.InstancedMesh(farGeo, farMat, nS);
  farMesh.instanceMatrix = seatMesh.instanceMatrix;
  farMesh.frustumCulled = false;
  farMesh.visible = false;
  group.add(farMesh);
  const FAR = 8; // metres ahead of the camera
  let camZ = 1e6;

  // ---------------------------------------------------------------- people (instanced)
  const personGeo = personGeometry();
  const personMat = instancedMaterial('people'), hairMat = instancedMaterial('people');
  let people: THREE.InstancedMesh | null = null;
  let hairMesh: THREE.InstancedMesh | null = null;
  const hairGeo = hairGeometry();
  const personLo = coarse(personGeo), hairLo = coarse(hairGeo), seatLo = coarse(seatGeo), armLo = coarse(armGeo);
  let detail = true;
  let peopleRows: number[] = [], hairRows: number[] = [];
  let viewRow = R;
  const upTo = (rows: number[], r: number) => { let n = 0; while (n < rows.length && rows[n] <= r) n++; return n; };
  const seatRows = seats.map((x) => x.rowIndex);

  // ---------------------------------------------------------------- meshes
  const rig: Rig = { scr: new Float32Array(NX * NY * 10), ns: NX * NY, L: new Float32Array(L), nl: L.length / 10, sky: [0.012, 0.010, 0.010], gnd: [0.004, 0.0035, 0.0035], bounce: [0, 0, 0] };
  // front rail: a low padded barrier in front of row A (a scale cue from the front row)
  {
    const rA = seats.filter((q) => q.rowIndex === 0);
    if (rA.length) {
      const zR = Math.min(...rA.map((q) => q.z)) - 0.85, fy = rA[0].floorY;
      const x0 = Math.min(...rA.map((q) => q.x)) - 0.45, x1 = Math.max(...rA.map((q) => q.x)) + 0.45;
      if (zR > zStage + 0.6) {
        st.box(x0, fy, zR - 0.06, x1, fy + 0.8, zR + 0.06, [0.03, 0.02, 0.022], { skip: '-y', nu: Math.ceil((x1 - x0) / 1.2), nv: 2 });
        st.box(x0 - 0.02, fy + 0.8, zR - 0.1, x1 + 0.02, fy + 0.9, zR + 0.1, [0.07, 0.035, 0.04], { nu: Math.ceil((x1 - x0) / 1.2) });
      }
    }
  }
  const stGeo = new THREE.BufferGeometry();
  stGeo.setAttribute('position', new THREE.Float32BufferAttribute(st.p, 3));
  // Faces sorted from the back wall to the screen: everything behind the camera is cut off with a draw range, and the
  // nearest surfaces are drawn first, so what they hide costs no pixels.
  // The moving version also leaves out faces that point at the screen (you only see those from the stage).
  const sortFaces = (keep: (i: number) => boolean) => {
    const f: [number, number][] = [];
    for (let i = 0; i < st.idx.length; i += 3) if (keep(i)) f.push([Math.min(st.p[st.idx[i] * 3 + 2], st.p[st.idx[i + 1] * 3 + 2], st.p[st.idx[i + 2] * 3 + 2]), i]);
    f.sort((a, b) => b[0] - a[0]);
    return { idx: f.flatMap(([, i]) => [st.idx[i], st.idx[i + 1], st.idx[i + 2]]), z: f.map(([z]) => z) };
  };
  const stFull = sortFaces(() => true), stMove = sortFaces((i) => st.n[st.idx[i] * 3 + 2] > -0.7);
  stGeo.setIndex(stFull.idx);
  stGeo.userData.coarse = stMove.idx;
  const stLo = coarse(stGeo);
  let zCut = Infinity;
  const nV = st.count;
  const roomE = new Float32Array(nV * 3);
  const tmp: V3 = [0, 0, 0];
  for (let v = 0; v < nV; v++) {
    tmp[0] = tmp[1] = tmp[2] = 0;
    eRoom(rig, st.p[v * 3], st.p[v * 3 + 1], st.p[v * 3 + 2], st.n[v * 3], st.n[v * 3 + 1], st.n[v * 3 + 2], tmp);
    roomE[v * 3] = tmp[0]; roomE[v * 3 + 1] = tmp[1]; roomE[v * 3 + 2] = tmp[2];
  }
  const stCol = new THREE.Float32BufferAttribute(new Float32Array(nV * 3), 3);
  stGeo.setAttribute('aC', stCol);
  const stCol2 = new THREE.Float32BufferAttribute(new Float32Array(nV * 3), 3);
  stGeo.setAttribute('aC2', stCol2);
  const stMat = dualBakedMaterial(false, yC);
  const stPlain = plainMaterial();
  const stMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(stGeo, stMat);
  // front-row look: which emissive bits are step/floor lights, coves or front-wall columns (dimmed from up close)
  const dimEmi = (x: number, y: number, z: number) => y < 0.75 || y > yC - 0.45 || (z < zWall + 0.15 && Math.abs(x) > sc.width / 2 + 0.3);
  stMesh.frustumCulled = false;
  group.add(stMesh);

  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glow.p, 3));
  glowGeo.setAttribute('aC', new THREE.Float32BufferAttribute(glow.e, 3));
  {
    const g2 = new Float32Array(glow.e.length);
    for (let v = 0; v < g2.length / 3; v++) {
      const gy = glow.p[v * 3 + 1];
      const k = gy < 0.02 ? 0.45 : dimEmi(glow.p[v * 3], gy, glow.p[v * 3 + 2]) ? 0.1 : 1;
      g2[v * 3] = glow.e[v * 3] * k; g2[v * 3 + 1] = glow.e[v * 3 + 1] * k; g2[v * 3 + 2] = glow.e[v * 3 + 2] * k;
    }
    glowGeo.setAttribute('aC2', new THREE.Float32BufferAttribute(g2, 3));
  }
  glowGeo.setIndex(glow.idx);
  const glowMat = dualBakedMaterial(true, yC);
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.renderOrder = 2;
  group.add(glowMesh);

  const signGeo = new THREE.BufferGeometry();
  signGeo.setAttribute('position', new THREE.Float32BufferAttribute(signs.p, 3));
  signGeo.setAttribute('uv', new THREE.Float32BufferAttribute(signs.t, 2));
  signGeo.setAttribute('aC', new THREE.Float32BufferAttribute(signs.e, 3));
  signGeo.setIndex(signs.idx);
  const signMesh = new THREE.Mesh(signGeo, bakedMaterial(false, getAtlas()));
  group.add(signMesh);

  const ptGeo = new THREE.BufferGeometry();
  ptGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  ptGeo.setAttribute('aC', new THREE.Float32BufferAttribute(ptC, 3));
  ptGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(ptS, 1));
  const ptMat = glowPointsMaterial();
  const ptMesh = new THREE.Points(ptGeo, ptMat);
  ptMesh.renderOrder = 3;
  group.add(ptMesh);

  group.add(seatMesh, armMesh, plateMesh);

  // Screen
  const tex = new THREE.CanvasTexture(art);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 16; // three clamps this to what the GPU supports
  const scrGeo = new THREE.BufferGeometry();
  const SX = 40, SY = 6;
  const sp: number[] = [], suv: number[] = [], shot: number[] = [], sidx: number[] = [];
  for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) {
    const u = -1 + (2 * i) / SX, v = j / SY;
    const [x, z] = scrPt(u);
    sp.push(x, sc.bottom + v * sc.height, z);
    suv.push(i / SX, v);
    const dv = v * 2 - 1;
    shot.push(1.1 - 0.1 * u * u - 0.08 * dv * dv);
  }
  for (let j = 0; j < SY; j++) for (let i = 0; i < SX; i++) { const a = j * (SX + 1) + i; sidx.push(a, a + 1, a + SX + 2, a, a + SX + 2, a + SX + 1); }
  scrGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scrGeo.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2));
  scrGeo.setAttribute('aHot', new THREE.Float32BufferAttribute(shot, 1));
  scrGeo.setIndex(sidx);
  const scrMat = screenMaterial(tex);
  const scrMesh = new THREE.Mesh(scrGeo, scrMat);
  group.add(scrMesh);

  // Film-dependent additive layer: halo around the screen + haze beam from the booth.
  let artGlow: THREE.Mesh | null = null;
  const probeP: number[] = [], probeKind: number[] = [];

  function buildArtGlow(avg: V3) {
    const g = new MB();
    const lum = Math.max(1e-4, 0.2126 * avg[0] + 0.7152 * avg[1] + 0.0722 * avg[2]);
    const tint = mix3(mul(avg, 1 / Math.max(avg[0], avg[1], avg[2], 1e-4)), [1, 1, 1], 0.35);
    const k = Math.min(1, 0.35 + lum * 3);
    // halo: bands around the screen edge
    const hc = mul(tint, 0.42 * k), off = Math.min(1.8, sc.height * 0.2);
    const band = (pa: V3, pb: V3, da: V3) => {
      const i0 = g.vert(pa[0], pa[1], pa[2], 0, 0, 1, [0, 0, 0], hc, 1), i1 = g.vert(pb[0], pb[1], pb[2], 0, 0, 1, [0, 0, 0], hc, 1);
      const i2 = g.vert(pb[0] + da[0], pb[1] + da[1], pb[2] + da[2], 0, 0, 1, [0, 0, 0], [0, 0, 0], 1), i3 = g.vert(pa[0] + da[0], pa[1] + da[1], pa[2] + da[2], 0, 0, 1, [0, 0, 0], [0, 0, 0], 1);
      g.idx.push(i0, i1, i2, i0, i2, i3);
    };
    const ec = mul(tint, 0.4 * k);
    const edge = (pa: V3, pb: V3, da: V3) => {
      const i0 = g.vert(pa[0], pa[1], pa[2], 0, 0, 1, [0, 0, 0], ec, 1), i1 = g.vert(pb[0], pb[1], pb[2], 0, 0, 1, [0, 0, 0], ec, 1);
      const i2 = g.vert(pb[0] + da[0], pb[1] + da[1], pb[2] + da[2], 0, 0, 1, [0, 0, 0], [0, 0, 0], 1), i3 = g.vert(pa[0] + da[0], pa[1] + da[1], pa[2] + da[2], 0, 0, 1, [0, 0, 0], [0, 0, 0], 1);
      g.idx.push(i0, i1, i2, i0, i2, i3);
    };
    for (let kk = 0; kk < NS; kk++) {
      const [xa, za] = scrPt(-1 + (2 * kk) / NS), [xb, zb2] = scrPt(-1 + (2 * (kk + 1)) / NS);
      band([xa, sTop, za + 0.05], [xb, sTop, zb2 + 0.05], [0, off, 0]);
      band([xa, sc.bottom, za + 0.05], [xb, sc.bottom, zb2 + 0.05], [0, -Math.min(off, sc.bottom - 0.05), 0]);
      // a thin hot rim right at the picture edge, and the picture's light pooling on the stage below it
      edge([xa, sTop, za + 0.04], [xb, sTop, zb2 + 0.04], [0, 0.07, 0]);
      edge([xa, sc.bottom, za + 0.04], [xb, sc.bottom, zb2 + 0.04], [0, -0.07, 0]);
      edge([xa, stageH + 0.008, za + 0.06], [xb, stageH + 0.008, zb2 + 0.06], [0, 0, Math.max(0.3, zStage - za - 0.06)]);
    }
    for (const s of [-1, 1]) {
      const [xe, ze] = scrPt(s);
      band([xe, sc.bottom, ze + 0.05], [xe, sTop, ze + 0.05], [s * off, 0, 0]);
      edge([xe, sc.bottom, ze + 0.04], [xe, sTop, ze + 0.04], [s * 0.07, 0, 0]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
    geo.setAttribute('aC', new THREE.Float32BufferAttribute(g.e, 3));
    geo.setIndex(g.idx);
    if (artGlow) { group.remove(artGlow); artGlow.geometry.dispose(); (artGlow.material as THREE.Material).dispose(); }
    artGlow = new THREE.Mesh(geo, bakedMaterial(true));
    artGlow.renderOrder = 4;
    group.add(artGlow);
  }

  // Per-seat light probes (backrest top) and per-head probes.
  const probes = (pts2: V3[], art2: ArtInfo) => {
    const n = pts2.length;
    const amb = new Float32Array(n * 3), key = new Float32Array(n * 3), dir = new Float32Array(n * 3), top = new Float32Array(n * 3);
    const t: V3 = [0, 0, 0];
    const am = Math.max(art2.avg[0], art2.avg[1], art2.avg[2], 1e-4);
    const sp = mix3(mul(art2.avg, 1 / am), [1, 0.85, 0.75], 0.15);
    pts2.forEach(([x, y, z], i) => {
      // screen: irradiance on a surface facing each sample, plus the mean direction
      let kr = 0, kg = 0, kb = 0, dx = 0, dy = 0, dz = 0;
      for (let s = 0; s < rig.ns; s++) {
        const o = s * 10;
        const ex = rig.scr[o] - x, ey = rig.scr[o + 1] - y, ez = rig.scr[o + 2] - z;
        const a = rig.scr[o + 6];
        const r2 = ex * ex + ey * ey + ez * ez + a * 0.35, rl = Math.sqrt(r2);
        const cs = -(rig.scr[o + 3] * ex + rig.scr[o + 4] * ey + rig.scr[o + 5] * ez) / rl;
        if (cs <= 0) continue;
        const f = (a * cs) / r2;
        const lr = rig.scr[o + 7] * f, lg = rig.scr[o + 8] * f, lb = rig.scr[o + 9] * f;
        kr += lr; kg += lg; kb += lb;
        const w = lr + lg + lb;
        dx += (ex / rl) * w; dy += (ey / rl) * w; dz += (ez / rl) * w;
      }
      const dl = Math.hypot(dx, dy, dz) || 1;
      { const fall = Math.exp(-Math.max(0, z - 2) / 4.5); kr *= fall; kg *= fall; kb *= fall; }
      key.set([kr * 0.8, kg * 0.8, kb * 0.8], i * 3); dir.set([dx / dl, dy / dl, dz / dl], i * 3);
      t[0] = t[1] = t[2] = 0; eRoom(rig, x, y, z, 0, 1, 0, t);
      top.set([t[0], t[1], t[2]], i * 3);
      const h: V3 = [0, 0, 0];
      for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) eRoom(rig, x, y, z, nx, 0, nz, h);
      // house lights at pre-show level + screen light bounced off the room (tints the seat backs)
      const g = gNow * 3.0 * Math.exp(-Math.max(0, z) / 4.5);
      amb.set([h[0] / 4 + rig.bounce[0] + kr * 0.4 + sp[0] * g * 0.4 + 0.005, h[1] / 4 + rig.bounce[1] + kg * 0.4 + sp[1] * g * 0.4 + 0.004, h[2] / 4 + rig.bounce[2] + kb * 0.4 + sp[2] * g * 0.4 + 0.004], i * 3);
      top.set([t[0] + kr * 0.3 + sp[0] * g * 0.6, t[1] + kg * 0.3 + sp[1] * g * 0.6, t[2] + kb * 0.3 + sp[2] * g * 0.6], i * 3);
    });
    return { amb, key, dir, top };
  };
  const setProbes = (geo: THREE.BufferGeometry, p: ReturnType<typeof probes>) => {
    for (const [name, arr] of [['iAmb', p.amb], ['iKey', p.key], ['iDir', p.dir], ['iTop', p.top]] as [string, Float32Array][]) {
      const at = geo.getAttribute(name) as THREE.InstancedBufferAttribute | undefined;
      if (at && at.array.length === arr.length) { (at.array as Float32Array).set(arr); at.needsUpdate = true; }
      else geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, 3));
    }
  };
  void probeP; void probeKind;

  let gNow = 1;
  let art2: ArtInfo = analyse(art, sc.width / sc.height);
  let occ = occupied;

  function applyArt(info: ArtInfo) {
    art2 = info;
    const area = (sc.width * sc.height) / (NX * NY);
    let gN = 1;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      const [x, z, nx, nz] = scrPt(-1 + (2 * (i + 0.5)) / NX);
      const c = info.cells[(NY - 1 - j) * NX + i];
      rig.scr.set([x, sc.bottom + ((j + 0.5) * sc.height) / NY, z, nx, 0, nz, area, c[0] * SCR_L * gN, c[1] * SCR_L * gN, c[2] * SCR_L * gN], k * 10);
    }
    rig.bounce = mul(info.avg, SCR_L * BOUNCE * Math.min(1.6, (sc.width * sc.height) / 90));
    const mx = Math.max(info.avg[0], info.avg[1], info.avg[2], 1e-4);
    const spillAvg = mix3(mul(info.avg, 1 / mx), [1, 0.85, 0.75], 0.15);
    // colour per screen column, so the left wall picks up the left of the image, etc.
    const cols: V3[] = [];
    for (let i = 0; i < NX; i++) {
      const c: V3 = [0, 0, 0];
      for (let j = 0; j < NY; j++) { const q = info.cells[j * NX + i]; c[0] += q[0]; c[1] += q[1]; c[2] += q[2]; }
      const m2 = Math.max(c[0], c[1], c[2], 1e-4);
      cols.push(mix3(mix3(mul(c, 1 / m2), [1, 0.85, 0.75], 0.15), spillAvg, 0.35));
    }
    const spillAt = (x: number): V3 => {
      const u = Math.max(0, Math.min(NX - 1.001, ((x / (sc.width / 2) + 1) / 2) * NX - 0.5));
      const i = Math.floor(u), t = u - i;
      return mix3(cols[i], cols[Math.min(NX - 1, i + 1)], t);
    };
    const spillD = 3.0; // strong falloff: bright within ~3-4 m of the screen, near-black by mid-hall
    // FIXED PRINCIPLE, whatever the film: the screen is the brightest thing. Measure the screen's mean displayed
    // luminance D, then scale all screen-driven light so the brightest room surface displays at ROOM_RATIO * D.
    const dl = (x: number) => { const t = Math.pow(Math.max(0, x), 1 / 2.2); return t * (1.5 - 0.5 * Math.min(1, t)); };
    let D = 0;
    for (const c of info.cells) D += (0.2126 * dl(c[0]) + 0.7152 * dl(c[1]) + 0.0722 * dl(c[2])) / info.cells.length;
    const dispLum = (x: number) => { const o = new Float32Array(3); toDisplay(x, x, x, o, 0); return o[1]; };
    const invDisp = (y: number) => { let a = 0, b = 50; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (dispLum(m) < y) a = m; else b = m; } return a; };
    {
      const rp: V3 = [hw - 0.05, sc.bottom + sc.height * 0.5, 1.2], er: V3 = [0, 0, 0];
      eScreen(rig, rp[0], rp[1], rp[2], -1, 0, 0, er);
      const eRef = 0.2126 * er[0] + 0.7152 * er[1] + 0.0722 * er[2] + SPILL * Math.exp(-rp[2] / spillD) * 0.65 * 0.8;
      const pl = 0.2126 * panelA[0] + 0.7152 * panelA[1] + 0.0722 * panelA[2];
      gN = Math.min(6, Math.max(0.03, invDisp(ROOM_RATIO * D) / Math.max(1e-5, pl * eRef)));
    }
    for (let k = 0; k < rig.ns; k++) { rig.scr[k * 10 + 7] *= gN; rig.scr[k * 10 + 8] *= gN; rig.scr[k * 10 + 9] *= gN; }
    rig.bounce = mul(rig.bounce, gN);
    gNow = gN;
    const stripPeak = invDisp(STRIP_RATIO * D);
    // static colours
    // strips take the screen's hue (per column), bright near the screen and fading toward the back
    const stripCol = (x: number, z: number): V3 => {
      const h = mix3(spillAt(x), [1, 0.16, 0.24], 0.75), m = Math.max(h[0], h[1], h[2]);
      return mul(h, (stripPeak / m) * (0.4 + 0.6 * Math.exp(-Math.max(0, z) / 5)));
    };
    const emi = Float32Array.from(st.e);
    for (const v of stripV) { const c = stripCol(st.p[v * 3], st.p[v * 3 + 2]); emi[v * 3] = c[0]; emi[v * 3 + 1] = c[1]; emi[v * 3 + 2] = c[2]; }
    {
      const gA = glowGeo.getAttribute('aC') as THREE.BufferAttribute, gB = glowGeo.getAttribute('aC2') as THREE.BufferAttribute;
      for (const v of stripG) {
        const c = mul(stripCol(glow.p[v * 3], glow.p[v * 3 + 2]), 0.042);
        gA.setXYZ(v, c[0], c[1], c[2]); gB.setXYZ(v, c[0], c[1], c[2]);
      }
      gA.needsUpdate = true; gB.needsUpdate = true;
    }
    const out = stCol.array as Float32Array, out2 = stCol2.array as Float32Array;
    const e: V3 = [0, 0, 0], es: V3 = [0, 0, 0], e2: V3 = [0, 0, 0];
    for (let v = 0; v < nV; v++) {
      // screen spill: the room glows in the film's colour, strongest near the screen end
      const pz = Math.max(0, st.p[v * 3 + 2]), f = gN * SPILL * Math.exp(-pz / spillD) * (0.65 + 0.35 * Math.max(0, -st.n[v * 3 + 2]));
      const spillC = spillAt(st.p[v * 3]);
      e[0] = roomE[v * 3] + rig.bounce[0] + spillC[0] * f; e[1] = roomE[v * 3 + 1] + rig.bounce[1] + spillC[1] * f; e[2] = roomE[v * 3 + 2] + rig.bounce[2] + spillC[2] * f;
      es[0] = es[1] = es[2] = 0;
      const px = st.p[v * 3], py = st.p[v * 3 + 1], pzz = st.p[v * 3 + 2];
      eScreen(rig, px, py, pzz, st.n[v * 3], st.n[v * 3 + 1], st.n[v * 3 + 2], es);
      { const fall = Math.exp(-Math.max(0, pzz - 2) / 4.5); es[0] *= fall; es[1] *= fall; es[2] *= fall; }
      const ao = st.o[v];
      if (st.p[v * 3 + 2] < zWall + 0.6 && st.n[v * 3 + 2] > 0.7) { const fK = 0.3; e[0] *= fK; e[1] *= fK; e[2] *= fK; es[0] *= fK; es[1] *= fK; es[2] *= fK; } // plain dark surround
      if (st.p[v * 3 + 1] > yC - 0.5) { const cK = 0.4; e[0] *= cK; e[1] *= cK; e[2] *= cK; es[0] *= cK; es[1] *= cK; es[2] *= cK; }
      toDisplay(st.a[v * 3] * (e[0] + es[0]) * ao + emi[v * 3], st.a[v * 3 + 1] * (e[1] + es[1]) * ao + emi[v * 3 + 1], st.a[v * 3 + 2] * (e[2] + es[2]) * ao + emi[v * 3 + 2], out, v * 3);
      // front-row look: a faint warm tint instead of coloured spill, little direct screen light on the ceiling, dim step lights
      const f2 = f * 0.7, ceilK = py > yC - 0.5 ? 0.7 : 0.75, ek = dimEmi(px, py, pzz) ? 0.12 : 1;
      e2[0] = roomE[v * 3] * 0.7 + rig.bounce[0] * 0.6 + f2 * spillC[0] + es[0] * ceilK;
      e2[1] = roomE[v * 3 + 1] * 0.7 + rig.bounce[1] * 0.6 + f2 * spillC[1] + es[1] * ceilK;
      e2[2] = roomE[v * 3 + 2] * 0.7 + rig.bounce[2] * 0.6 + f2 * spillC[2] + es[2] * ceilK;
      toDisplay(st.a[v * 3] * e2[0] * ao + emi[v * 3] * ek, st.a[v * 3 + 1] * e2[1] * ao + emi[v * 3 + 1] * ek, st.a[v * 3 + 2] * e2[2] * ao + emi[v * 3 + 2] * ek, out2, v * 3);
    }
    stCol.needsUpdate = true; stCol2.needsUpdate = true;
    tex.repeat.set(info.uv[2] - info.uv[0], info.uv[3] - info.uv[1]);
    tex.offset.set(info.uv[0], info.uv[1]);
    tex.updateMatrix();
    // uv transform is baked into the screen geometry to keep the shader minimal
    const uvA = scrGeo.getAttribute('uv') as THREE.BufferAttribute;
    for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) {
      const q = j * (SX + 1) + i;
      uvA.setXY(q, info.uv[0] + (info.uv[2] - info.uv[0]) * (i / SX), info.uv[1] + (info.uv[3] - info.uv[1]) * (j / SY));
    }
    uvA.needsUpdate = true;
    setProbes(seatGeo, probes(seats.map((s) => [s.x, s.floorY + 0.95, s.z + 0.32]), info));
    for (const n of ['iAmb', 'iKey', 'iDir', 'iTop']) farGeo.setAttribute(n, seatGeo.getAttribute(n));
    setProbes(plateGeo, probes(seats.map((s) => [s.x, s.floorY + 0.95, s.z + 0.32]), info));
    setProbes(armGeo, probes(arms.map((a) => [a.x, a.s.floorY + 0.7, a.s.z]), info));
    buildArtGlow(info.avg);
    buildPeople();
  }

  function buildPeople() {
    if (people) { group.remove(people); people.dispose(); }
    if (hairMesh) { group.remove(hairMesh); hairMesh.dispose(); }
    const hairOf: number[] = [], hairM: THREE.Matrix4[] = [];
    const list = seats.filter((s) => occ.has(s.id));
    people = new THREE.InstancedMesh(personGeo, personMat, Math.max(1, list.length));
    people.count = list.length;
    peopleRows = list.map((x) => x.rowIndex);
    const cloth = new Float32Array(list.length * 3), hair = new Float32Array(list.length * 3), skin = new Float32Array(list.length * 3);
    const CL = ['#1d2230', '#151515', '#2b2b30', '#3d1d22', '#2f3324', '#27364d', '#4a3a2a', '#3a3a3f', '#5b5048', '#1f2a25', '#442a3a', '#6a6a70'];
    const HR = ['#0d0a08', '#1a120c', '#2a1c12', '#3d2716', '#5a3a1e', '#7a5a34', '#9c8c7a', '#1c1c1c', '#4b2a18'];
    const SK = ['#e8c4a8', '#d6a888', '#b98564', '#8d5a3c', '#6a4028', '#f0d0b8'];
    const q = new THREE.Quaternion(), e = new THREE.Euler(), sc3 = new THREE.Vector3(), p = new THREE.Vector3();
    list.forEach((s, i) => {
      const r = mulberry32(hash(s.id + hall.id));
      const k = 0.84 + r() * 0.16;
      e.set((r() - 0.5) * 0.08, (r() - 0.5) * 0.25, (r() - 0.5) * 0.1);
      q.setFromEuler(e);
      sc3.set(k * (0.95 + r() * 0.1), k, k);
      p.set(s.x + (r() - 0.5) * 0.06, s.floorY - 0.1 + (r() - 0.5) * 0.08, s.z + 0.04 + (r() - 0.5) * 0.05);
      m4.compose(p, q, sc3);
      people!.setMatrixAt(i, m4);
      const style = r();
      if (style > 0.2) { // short crop = no extra volume; otherwise bob, volume or long hair
        const sy = style > 0.72 ? 1.4 + r() * 0.5 : 1 + r() * 0.18, sx = 1 + r() * 0.14, sz = 1.02 + r() * 0.12;
        const loc = new THREE.Matrix4().makeTranslation(HC[0], HC[1] - HRY * (sy - 1), HC[2])
          .multiply(new THREE.Matrix4().makeScale(sx, sy, sz)).multiply(new THREE.Matrix4().makeTranslation(-HC[0], -HC[1], -HC[2]));
        hairOf.push(i); hairM.push(m4.clone().multiply(loc));
      }
      cloth.set(hexLin(CL[Math.floor(r() * CL.length)], 0.6), i * 3);
      hair.set(hexLin(HR[Math.floor(r() * HR.length)], 0.55), i * 3);
      skin.set(hexLin(SK[Math.floor(r() * SK.length)], 0.45), i * 3);
    });
    personGeo.setAttribute('iCloth', new THREE.InstancedBufferAttribute(cloth, 3));
    personGeo.setAttribute('iHair', new THREE.InstancedBufferAttribute(hair, 3));
    personGeo.setAttribute('iSkin', new THREE.InstancedBufferAttribute(skin, 3));
    const hp = probes(list.map((s) => [s.x, s.floorY + 1.1, s.z + 0.05]), art2);
    setProbes(personGeo, hp);
    group.add(people);
    hairMesh = new THREE.InstancedMesh(hairGeo, hairMat, Math.max(1, hairOf.length));
    hairMesh.count = hairOf.length;
    hairM.forEach((mm, k) => hairMesh!.setMatrixAt(k, mm));
    const sub = (a: Float32Array) => { const o = new Float32Array(hairOf.length * 3); hairOf.forEach((i, k) => o.set(a.subarray(i * 3, i * 3 + 3), k * 3)); return o; };
    for (const [n, a] of [['iCloth', cloth], ['iHair', hair], ['iSkin', skin]] as [string, Float32Array][]) hairGeo.setAttribute(n, new THREE.InstancedBufferAttribute(sub(a), 3));
    setProbes(hairGeo, { amb: sub(hp.amb), key: sub(hp.key), dir: sub(hp.dir), top: sub(hp.top) });
    hairRows = hairOf.map((i) => list[i].rowIndex);
    group.add(hairMesh);
    applyDetail();
    applyViewRow();
  }
  function cutStatic() {
    const { z } = detail ? stFull : stMove;
    let a = 0, b = z.length;
    while (a < b) { const m = (a + b) >> 1; if (z[m] > zCut) a = m + 1; else b = m; }
    stMesh.geometry.setDrawRange(a * 3, (z.length - a) * 3);
  }
  // while moving away from the front rows the room needs no ceiling grid or dither: a much cheaper pixel
  const pickRoomMat = () => { stMesh.material = detail || stMat.uniforms.uNear.value > 0 ? stMat : stPlain; };
  function applyFar() {
    const z = detail ? -1e6 : camZ - FAR;
    seatMat.uniforms.uFarZ.value = hairMat.uniforms.uFarZ.value = z;
    let n = 0;
    if (!detail) while (n < nS && seats[n].z < z) n++;
    farMesh.count = n; farMesh.visible = n > 0;
  }
  function applyDetail() {
    applyFar();
    stMesh.geometry = detail ? stGeo : stLo;
    pickRoomMat();
    cutStatic();
    plateMesh.visible = detail; // numbers are unreadable at the moving resolution
    seatMesh.geometry = detail ? seatGeo : seatLo;
    armMesh.geometry = detail ? armGeo : armLo;
    scrMat.uniforms.uSharp.value = detail ? 1 : 0;
    if (people) people.geometry = detail ? personGeo : personLo;
    if (hairMesh) hairMesh.geometry = detail ? hairGeo : hairLo;
  }
  function applyViewRow() {
    const r = viewRow + 2;
    seatMesh.count = plateMesh.count = upTo(seatRows, r);
    armMesh.count = upTo(armRows, r);
    if (people) people.count = upTo(peopleRows, r);
    if (hairMesh) hairMesh.count = upTo(hairRows, r);
  }

  applyArt(art2);

  return {
    group,
    setArt(a) { tex.image = a; tex.needsUpdate = true; applyArt(analyse(a, sc.width / sc.height)); },
    setOccupied(o) { if (o !== occ) { occ = o; buildPeople(); } },
    setPointScale(px) { ptMat.uniforms.uScale.value = px; },
    setViewer(z) { camZ = z; applyFar(); const k = Math.max(0, Math.min(1, (9 - z) / 5)); stMat.uniforms.uNear.value = k; glowMat.uniforms.uNear.value = k; scrMat.uniforms.uNear.value = k; pickRoomMat(); },
    setCut(z) { if (z !== zCut) { zCut = z; cutStatic(); } },
    setViewRow(r) { if (r !== viewRow) { viewRow = r; applyViewRow(); } },
    slices: 8,
    showSlice(i) {
      const parts: (THREE.Object3D | null)[][] = [[seatMesh], [armMesh, plateMesh], [people], [hairMesh], [stMesh], [stMesh], [scrMesh, signMesh]];
      const known = new Set(parts.flat());
      for (const o of group.children) o.visible = o === farMesh ? false : i < 0 ? o !== plateMesh || detail : i < parts.length ? parts[i].includes(o) : !known.has(o); // last part: the additive glows
      cutStatic();
      const { start, count } = stGeo.drawRange, half = Math.floor(count / 6) * 3;
      if (i === 4) stGeo.setDrawRange(start, half); else if (i === 5) stGeo.setDrawRange(start + half, count - half);
    },
    setDetail(full) { if (full !== detail) { detail = full; applyDetail(); } },
    artSig(a) { return analyse(a, sc.width / sc.height).sig; },
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
      });
      [personGeo, personLo, hairGeo, hairLo, seatGeo, seatLo, armGeo, armLo, stGeo, stLo, stMat, stPlain, seatMat, personMat, hairMat, farGeo, farMat].forEach((g) => g.dispose());
      tex.dispose();
    },
  };
}

const HC: V3 = [0, 1.235, 0.09], HRY = 0.118;
/** Hair volume cap (top + back of the head), scaled per person into bob / volume / long shapes. */
function hairGeometry(): THREE.BufferGeometry {
  const m = new MB();
  const rx = 0.09, rz = 0.107, LAT = 7, LON = 12;
  for (let j = 0; j <= LAT; j++) for (let i = 0; i < LON; i++) {
    const t = (i / LON) * Math.PI * 2, front = Math.sin(t) < -0.25;
    const th = (j / LAT) * Math.PI * (front ? 0.36 : 0.62);
    const x = Math.cos(t) * Math.sin(th), y = Math.cos(th), z = Math.sin(t) * Math.sin(th);
    m.vert(HC[0] + x * rx, HC[1] + y * HRY, HC[2] + z * rz, x, y, z, [0, 0, 1], undefined, 0.75 + 0.25 * y);
  }
  for (let j = 0; j < LAT; j++) for (let i = 0; i < LON; i++) {
    const a = j * LON + i, b = j * LON + ((i + 1) % LON), c = (j + 1) * LON + ((i + 1) % LON), d = (j + 1) * LON + i;
    m.idx.push(a, b, c, a, c, d);
  }
  const g = m.litGeometry(), lo: number[] = [];
  for (const [r0, r1] of [[0, 2], [2, 4], [4, 7]]) gridFaces(lo, r0 * LON, r1 * LON, LON, 2, false);
  g.userData.coarse = lo;
  return g;
}

// ------------------------------------------------------------------ seat model (seat-local: origin = floor under the eye, -z = towards the screen)
function seatGeometry(sw: number, fabric: V3): THREE.BufferGeometry {
  const m = new MB();
  const bw = sw - 0.075, h = bw / 2, y0 = 0.4, y1 = 1.02, rr = 0.1;
  // outline (counter-clockwise seen from behind) with normals
  const P: { x: number; y: number; nx: number; ny: number }[] = [];
  P.push({ x: -h, y: y0, nx: 0, ny: -1 }, { x: h, y: y0, nx: 0, ny: -1 });
  P.push({ x: h, y: y0, nx: 1, ny: 0 });
  for (let a = 0; a <= 3; a++) { const t = (a / 3) * (Math.PI / 2); P.push({ x: h - rr + Math.cos(t) * rr, y: y1 - rr + Math.sin(t) * rr, nx: Math.cos(t), ny: Math.sin(t) }); }
  for (let a = 0; a <= 3; a++) { const t = Math.PI / 2 + (a / 3) * (Math.PI / 2); P.push({ x: -h + rr + Math.cos(t) * rr, y: y1 - rr + Math.sin(t) * rr, nx: Math.cos(t), ny: Math.sin(t) }); }
  P.push({ x: -h, y: y0, nx: -1, ny: 0 });
  const zf = (x: number, y: number) => 0.17 + (y - y0) * 0.2 - 0.05 * (x / h) * (x / h);
  const th = (y: number) => 0.15 - (y - y0) * 0.1;
  const ao = (y: number) => 0.55 + 0.45 * (y - y0) / (y1 - y0);
  const back = mul(fabric, 0.95);
  // back face (seen from the rows behind) and front face, fanned from the centre
  const cy = (y0 + y1) / 2;
  const cB = m.vert(0, cy, zf(0, cy) + th(cy), 0, -0.15, 1, back, undefined, ao(cy));
  const cF = m.vert(0, cy, zf(0, cy), 0, 0.2, -1, fabric, undefined, ao(cy));
  const bi: number[] = [], fi: number[] = [], front: number[] = [];
  for (const p of P) {
    const a = (0.1 * p.x) / (h * h);
    bi.push(m.vert(p.x, p.y, zf(p.x, p.y) + th(p.y), a, -0.15, 1, back, undefined, ao(p.y)));
    fi.push(m.vert(p.x, p.y, zf(p.x, p.y), -a, 0.2, -1, fabric, undefined, ao(p.y)));
  }
  for (let j = 0; j < P.length; j++) {
    const k = (j + 1) % P.length;
    if (P[j].x === P[k].x && P[j].y === P[k].y) continue;
    m.idx.push(cB, bi[j], bi[k]);
    front.push(m.idx.length); m.idx.push(cF, fi[k], fi[j]);
  }
  // rim band with smooth outward normals
  for (let j = 0; j < P.length; j++) {
    const k = (j + 1) % P.length;
    const a = P[j], b = P[k];
    if (a.x === b.x && a.y === b.y) continue;
    const flat = j < 2 || j === P.length - 1;
    const ex = b.y - a.y, ey = -(b.x - a.x), el = Math.hypot(ex, ey) || 1;
    const na = flat ? [ex / el, ey / el] : [a.nx, a.ny], nb = flat ? [ex / el, ey / el] : [b.nx, b.ny];
    const f0 = m.vert(a.x, a.y, zf(a.x, a.y), na[0], na[1], 0, fabric, undefined, ao(a.y));
    const f1 = m.vert(b.x, b.y, zf(b.x, b.y), nb[0], nb[1], 0, fabric, undefined, ao(b.y));
    const b1 = m.vert(b.x, b.y, zf(b.x, b.y) + th(b.y), nb[0], nb[1], 0, back, undefined, ao(b.y));
    const b0 = m.vert(a.x, a.y, zf(a.x, a.y) + th(a.y), na[0], na[1], 0, back, undefined, ao(a.y));
    m.idx.push(f0, f1, b1, f0, b1, b0);
  }
  // seat cushion and a darker seat pan
  m.box(-h + 0.005, 0.3, -0.31, h - 0.005, 0.45, 0.2, fabric, { skip: '-y+z', ao: (_x, y, z) => (y > 0.44 ? 0.75 : 0.45) * (z < -0.2 ? 0.9 : 1) });
  const pan = m.idx.length;
  m.box(-h + 0.02, 0.2, -0.26, h - 0.02, 0.3, 0.16, [0.015, 0.014, 0.016], { skip: '+y+z', ao: 0.35 });
  const g = m.litGeometry(), hidden = new Set(front);
  g.userData.coarse = m.idx.filter((_v, i) => i < pan && !hidden.has(i - (i % 3))); // without the parts you never see from behind
  return g;
}
/** A seat as seen from several rows behind: the back in two bands (it is lit at the top) and its top edge. */
function farSeatGeometry(sw: number, fabric: V3): THREE.BufferGeometry {
  const m = new MB(), h = (sw - 0.075) / 2, back = mul(fabric, 0.95);
  const row = (x: number, y: number, z: number, ny: number, nz: number, ao: number) => [m.vert(-x, y, z, 0, ny, nz, back, undefined, ao), m.vert(x, y, z, 0, ny, nz, back, undefined, ao)];
  const r0 = row(h, 0.4, 0.32, -0.15, 0.99, 0.55), r1 = row(h, 0.88, 0.37, -0.15, 0.99, 0.9), r2 = row(h - 0.05, 1.02, 0.38, -0.15, 0.99, 1);
  const t0 = row(h - 0.05, 1.02, 0.38, 1, 0, 1), t1 = row(h - 0.05, 1.02, 0.29, 1, 0, 1);
  for (const [a, b] of [[r0, r1], [r1, r2], [t0, t1]]) m.idx.push(a[0], a[1], b[1], a[0], b[1], b[0]);
  return m.litGeometry();
}
function armGeometry(): THREE.BufferGeometry {
  const m = new MB();
  const dark: V3 = [0.03, 0.028, 0.03], pad: V3 = [0.085, 0.078, 0.08], rim: V3 = [0.14, 0.135, 0.14];
  m.box(-0.028, 0, -0.24, 0.028, 0.62, 0.3, dark, { skip: '-y', ao: (_x, y) => 0.3 + 0.6 * (y / 0.62) });
  m.box(-0.042, 0.62, -0.3, 0.042, 0.665, 0.34, pad, { skip: '-y', ao: 0.95 });
  const solid = m.idx.length;
  // cupholder ring at the front of the armrest
  const cz = -0.215, r0 = 0.047, r1 = 0.036, ya = 0.6, yb = 0.705, N = 6;
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * Math.PI * 2, t1 = ((i + 1) / N) * Math.PI * 2;
    const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
    const a = m.vert(c0 * r0, ya, cz + s0 * r0, c0, 0, s0, rim, undefined, 0.7), b = m.vert(c1 * r0, ya, cz + s1 * r0, c1, 0, s1, rim, undefined, 0.7);
    const c = m.vert(c1 * r0, yb, cz + s1 * r0, c1, 0, s1, rim, undefined, 1), d = m.vert(c0 * r0, yb, cz + s0 * r0, c0, 0, s0, rim, undefined, 1);
    m.idx.push(a, c, b, a, d, c);
    const e = m.vert(c0 * r1, yb, cz + s0 * r1, 0, 1, 0, rim, undefined, 1), f = m.vert(c1 * r1, yb, cz + s1 * r1, 0, 1, 0, rim, undefined, 1);
    const g2 = m.vert(c0 * r0, yb, cz + s0 * r0, 0, 1, 0, rim, undefined, 1), h2 = m.vert(c1 * r0, yb, cz + s1 * r0, 0, 1, 0, rim, undefined, 1);
    m.idx.push(e, h2, g2, e, f, h2);
  }
  const g = m.litGeometry();
  // no cupholders, and no faces that point at the screen or lie under the pad
  g.userData.coarse = m.idx.filter((_v, i) => { const v = m.idx[i - (i % 3)] * 3; return i < solid && m.n[v + 2] > -0.7 && !(m.n[v + 1] > 0.7 && m.p[v + 1] < 0.63); });
  return g;
}
function plateGeometry(): THREE.BufferGeometry {
  const m = new MB();
  const y = 0.93, z = 0.17 + (y - 0.4) * 0.2 + 0.15 - (y - 0.4) * 0.1 + 0.002, w = 0.034, hh = 0.022;
  m.quad([-w, y - hh, z - hh * 0.15], [w, y - hh, z - hh * 0.15], [w, y + hh, z + hh * 0.15], [-w, y + hh, z + hh * 0.15], [1, 1, 1], { ao: 1 });
  return m.litGeometry();
}
/** Seated person, seen mostly from behind: torso + shoulders + neck + head. aAlb holds part weights (cloth, skin, hair). */
function personGeometry(): THREE.BufferGeometry {
  const m = new MB();
  const CLOTH: V3 = [1, 0, 0], SKIN: V3 = [0, 1, 0], HAIR: V3 = [0, 0, 1];
  const N = 8;
  const rings: [number, number, number, number, V3][] = [
    [0.42, 0.19, 0.13, 0.1, CLOTH], [0.78, 0.205, 0.125, 0.12, CLOTH], [0.99, 0.215, 0.11, 0.13, CLOTH],
    [1.055, 0.16, 0.09, 0.13, CLOTH], [1.09, 0.075, 0.06, 0.12, CLOTH], [1.1, 0.05, 0.048, 0.11, SKIN], [1.15, 0.046, 0.046, 0.1, SKIN],
  ];
  const ringStart: number[] = [];
  for (const [y, rx, rz, zc, part] of rings) {
    ringStart.push(m.count);
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const k = 1 / Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), 1 / 3); // rounded square
      m.vert(c * rx * k, y, zc + s * rz * k, c, 0, s, part, undefined, y < 0.9 ? 0.6 : 0.9);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) {
    const a = ringStart[r] + i, b = ringStart[r] + ((i + 1) % N), c = ringStart[r + 1] + ((i + 1) % N), d = ringStart[r + 1] + i;
    m.idx.push(a, c, b, a, d, c);
  }
  // head: ellipsoid, hair on top and back
  const hc: V3 = [0, 1.235, 0.085], rx = 0.082, ry = 0.112, rz = 0.1, LAT = 8, LON = 12;
  const hs = m.count;
  for (let j = 0; j <= LAT; j++) {
    const th = (j / LAT) * Math.PI, sy = Math.cos(th), sr = Math.sin(th);
    for (let i = 0; i < LON; i++) {
      const t = (i / LON) * Math.PI * 2, x = Math.cos(t) * sr, z = Math.sin(t) * sr;
      const yr = sy * ry, zr = z * rz;
      const hair = yr > 0.03 || (zr > -0.03 && yr > -0.075);
      m.vert(hc[0] + x * rx, hc[1] + yr, hc[2] + zr, x, sy, z, hair ? HAIR : SKIN, undefined, 1);
    }
  }
  for (let j = 0; j < LAT; j++) for (let i = 0; i < LON; i++) {
    const a = hs + j * LON + i, b = hs + j * LON + ((i + 1) % LON), c = hs + (j + 1) * LON + ((i + 1) % LON), d = hs + (j + 1) * LON + i;
    m.idx.push(a, b, c, a, c, d);
  }
  const g = m.litGeometry();
  g.computeVertexNormals();
  const lo: number[] = [];
  const keep = [0, 2, 4, 6];
  for (let r = 0; r < keep.length - 1; r++) gridFaces(lo, ringStart[keep[r]], ringStart[keep[r + 1]], N, 2, true);
  for (let j = 0; j < LAT; j += 2) gridFaces(lo, hs + j * LON, hs + (j + 2) * LON, LON, 2, false);
  g.userData.coarse = lo;
  return g;
}
/** Faces between two rings of n points (starting at vertices a and b), using every step-th point. */
function gridFaces(idx: number[], a: number, b: number, n: number, step: number, up: boolean) {
  for (let i = 0; i < n; i += step) {
    const j = (i + step) % n;
    if (up) idx.push(a + i, b + j, a + j, a + i, b + i, b + j); else idx.push(a + i, a + j, b + j, a + i, b + j, b + i);
  }
}
/** The same vertices and instance data with the coarse faces stored by the geometry builder. */
function coarse(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const lo = new THREE.BufferGeometry();
  lo.attributes = g.attributes; // shared object: later light-probe updates reach both
  lo.setIndex(g.userData.coarse as number[]);
  return lo;
}
