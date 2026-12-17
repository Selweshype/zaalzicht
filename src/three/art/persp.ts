// One-point perspective helpers: a camera looking straight down +Z, water/ground plane at h = 0.
import type { G, Pt, Rng } from './kit';
import { mix, poly, rgba } from './kit';

export interface Cam {
  vx: number; vy: number; // vanishing point on screen
  f: number;              // focal length in px
  eye: number;            // eye height above h = 0 (metres)
  cx: number;             // camera lateral position (metres)
  mirror: boolean;        // draw the reflection in a horizontal plane
  hm?: number;            // height of that mirror plane (default 0 = water)
}
export function proj(c: Cam, X: number, h: number, Z: number): Pt {
  const hh = c.mirror ? 2 * (c.hm ?? 0) - h : h;
  const Y = c.eye - hh;
  const z = Math.max(0.05, Z);
  return [c.vx + (c.f * (X - c.cx)) / z, c.vy + (c.f * Y) / z];
}
/** Quad on a plane X = const, spanning Z (u) and height (h). */
export function quadX(c: Cam, X: number, z0: number, z1: number, h0: number, h1: number): Pt[] {
  return [proj(c, X, h0, z0), proj(c, X, h1, z0), proj(c, X, h1, z1), proj(c, X, h0, z1)];
}
/** Quad on a plane Z = const (faces the camera). */
export function quadZ(c: Cam, Z: number, x0: number, x1: number, h0: number, h1: number): Pt[] {
  return [proj(c, x0, h0, Z), proj(c, x0, h1, Z), proj(c, x1, h1, Z), proj(c, x1, h0, Z)];
}

export type Gable = 'step' | 'neck' | 'bell' | 'spout' | 'cornice' | 'block';
/** Canal-house front profile in facade coordinates (u along the house width, h up). */
export function gableProfile(type: Gable, wd: number, base: number, he: number, hg: number): Array<[number, number]> {
  const p: Array<[number, number]> = [[0, base]];
  const top = he + hg;
  switch (type) {
    case 'step': {
      const steps = 4;
      p.push([0, he]);
      for (let i = 1; i <= steps; i++) {
        const u = (i * wd * 0.38) / steps;
        p.push([u - wd * 0.05, he + ((i - 1) * hg) / steps + hg / steps]);
        p.push([u, he + ((i - 1) * hg) / steps + hg / steps]);
        if (i < steps) p.push([u, he + (i * hg) / steps]);
      }
      p.push([wd * 0.38, top]);
      p.push([wd * 0.62, top]);
      for (let i = steps; i >= 1; i--) {
        const u = wd - (i * wd * 0.38) / steps;
        if (i < steps) p.push([u, he + (i * hg) / steps]);
        p.push([u, he + ((i - 1) * hg) / steps + hg / steps]);
        p.push([u + wd * 0.05, he + ((i - 1) * hg) / steps + hg / steps]);
      }
      p.push([wd, he]);
      break;
    }
    case 'neck': {
      p.push([0, he], [wd * 0.12, he + hg * 0.1], [wd * 0.26, he + hg * 0.42], [wd * 0.3, he + hg * 0.45]);
      p.push([wd * 0.3, top - hg * 0.12], [wd * 0.5, top], [wd * 0.7, top - hg * 0.12]);
      p.push([wd * 0.7, he + hg * 0.45], [wd * 0.74, he + hg * 0.42], [wd * 0.88, he + hg * 0.1], [wd, he]);
      break;
    }
    case 'bell': {
      p.push([0, he]);
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = Math.PI * t;
        const u = wd * (0.08 + 0.84 * t);
        const hh = he + hg * (0.55 * Math.sin(a) + 0.45 * Math.pow(Math.sin(a), 6));
        p.push([u, hh]);
      }
      p.push([wd, he]);
      break;
    }
    case 'spout': {
      p.push([0, he], [wd * 0.35, top - hg * 0.15], [wd * 0.35, top], [wd * 0.65, top], [wd * 0.65, top - hg * 0.15], [wd, he]);
      break;
    }
    case 'cornice': {
      p.push([0, he + hg * 0.25], [-0.25, he + hg * 0.3], [-0.25, he + hg * 0.42], [wd + 0.25, he + hg * 0.42], [wd + 0.25, he + hg * 0.3], [wd, he + hg * 0.25]);
      break;
    }
    case 'block': {
      p.push([0, he + hg * 0.2], [wd * 0.2, he + hg * 0.2], [wd * 0.2, top], [wd * 0.9, top], [wd * 0.9, he + hg * 0.2], [wd, he + hg * 0.2]);
      break;
    }
  }
  p.push([wd, base]);
  return p;
}

export interface House {
  side: -1 | 1; z0: number; wd: number; base: number; he: number; hg: number; gable: Gable;
  color: string; lit: number[]; // per window: 0 = dark, 1..n = colour index
  floors: number; cols: number;
}

/** Draw one house facade on the plane X = side * xf. */
export function drawHouse(g: G, c: Cam, hs: House, xf: number, fogAt: (Z: number) => [string, number], winCols: string[], glow: G | null, rnd: Rng): void {
  const X = hs.side * xf;
  const zm = hs.z0 + hs.wd / 2;
  const [fog, ft] = fogAt(zm);
  const prof = gableProfile(hs.gable, hs.wd, hs.base, hs.he, hs.hg).map(([u, h]) => proj(c, X, h, hs.z0 + u));
  poly(g, prof);
  g.fillStyle = mix(hs.color, fog, ft);
  g.fill();
  // facade edge (pilaster line) catches a bit of light
  const e0 = proj(c, X, hs.base, hs.z0), e1 = proj(c, X, hs.he, hs.z0);
  g.strokeStyle = rgba(fog, 0.25 * (1 - ft * 0.5));
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(e0[0], e0[1]); g.lineTo(e1[0], e1[1]); g.stroke();
  // windows
  const fh = (hs.he - hs.base - 0.6) / hs.floors;
  const far = zm > 260;
  for (let fl = 0; fl < hs.floors; fl++) {
    for (let k = 0; k < hs.cols; k++) {
      const li = hs.lit[fl * hs.cols + k];
      const uc = (hs.wd * (k + 0.5)) / hs.cols;
      const ww = Math.min(1.15, (hs.wd / hs.cols) * 0.55);
      const wh = fh * (fl === 0 ? 0.62 : 0.56);
      const h0 = hs.base + 0.4 + fl * fh + fh * 0.18;
      const q = quadX(c, X, hs.z0 + uc - ww / 2, hs.z0 + uc + ww / 2, h0, h0 + wh);
      if (far && !li) continue;
      if (li) {
        const col = winCols[li - 1];
        const a = c.mirror ? 0.55 : 0.92;
        poly(g, q);
        g.fillStyle = mixA2(col, fog, ft * 0.7, a);
        g.fill();
        if (!far && !c.mirror) {
          // mullion cross
          const m0 = proj(c, X, h0 + wh * 0.62, hs.z0 + uc - ww / 2), m1 = proj(c, X, h0 + wh * 0.62, hs.z0 + uc + ww / 2);
          const n0 = proj(c, X, h0, hs.z0 + uc), n1 = proj(c, X, h0 + wh, hs.z0 + uc);
          g.strokeStyle = rgba('#0a0d12', 0.55);
          g.lineWidth = Math.max(0.6, (c.f * 0.08) / zm);
          g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.moveTo(n0[0], n0[1]); g.lineTo(n1[0], n1[1]); g.stroke();
        }
        if (glow) { poly(glow, q); glow.fillStyle = rgba(col, (c.mirror ? 0.35 : 0.8) * (1 - ft * 0.6)); glow.fill(); }
      } else {
        poly(g, q);
        g.fillStyle = rgba(fog, 0.18 + rnd() * 0.12);
        g.fill();
      }
    }
  }
}
function mixA2(a: string, b: string, t: number, al: number): string {
  const m = mix(a, b, t).match(/\d+/g)!;
  return `rgba(${m[0]},${m[1]},${m[2]},${al})`;
}
