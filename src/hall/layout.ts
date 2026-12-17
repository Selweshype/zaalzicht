// Hall geometry shared by the 2D seat map and the 3D view, so both always agree.
// Owned by the lead. Builders consume it; they do not change it.
import type { Hall, SeatInfo } from '../data/types';

export const EYE_HEIGHT = 1.15; // metres above the floor, seated adult

const cache = new Map<string, SeatInfo[]>();

export function seatsOf(hall: Hall): SeatInfo[] {
  const hit = cache.get(hall.id);
  if (hit) return hit;
  const { screen } = hall;
  const cy = screen.bottom + screen.height / 2;
  const out: SeatInfo[] = [];
  hall.rows.forEach((row, rowIndex) => {
    const gaps = new Set(row.gaps ?? []);
    const units = row.seats + gaps.size; // each aisle gap is one seat width
    const rowWidth = units * hall.seatWidth;
    const left = -rowWidth / 2 + hall.seatWidth / 2 + (row.offset ?? 0) * hall.seatWidth;
    const z = hall.firstRowDistance + rowIndex * hall.rowDepth;
    const floorY = rowIndex * hall.riser;
    const eyeY = floorY + EYE_HEIGHT;
    let slot = 0;
    for (let n = 1; n <= row.seats; n++) {
      const x = left + slot * hall.seatWidth;
      slot += 1 + (gaps.has(n) ? 1 : 0);
      const dy = cy - eyeY;
      const distance = Math.hypot(x, dy, z);
      const a1 = Math.atan2(screen.width / 2 - x, z);
      const a2 = Math.atan2(-screen.width / 2 - x, z);
      const hAngle = ((a1 - a2) * 180) / Math.PI;
      const offAxis = (Math.atan2(Math.abs(x), z) * 180) / Math.PI;
      const vAngle = (Math.atan2(dy, z) * 180) / Math.PI;
      out.push({
        id: `${row.label}${n}`,
        row: row.label,
        rowIndex,
        number: n,
        kind: row.kind ?? 'standard',
        x, floorY, eyeY, z,
        distance, hAngle, offAxis, vAngle,
        score: viewScore(hAngle, offAxis, vAngle),
      });
    }
  });
  cache.set(hall.id, out);
  return out;
}

// 0–100. Peaks where the screen fills ~38° of view (THX-style), on the centre line,
// without craning the neck. Deliberately simple and explainable in the UI.
export function viewScore(hAngle: number, offAxis: number, vAngle: number): number {
  let s = 100;
  s -= Math.abs(hAngle - 38) * 1.5;
  s -= offAxis * 1.6;
  s -= Math.max(0, vAngle - 10) * 2.6;
  s -= Math.max(0, -vAngle - 4) * 1.5;
  return Math.round(Math.min(99, Math.max(5, s)));
}

export function seatById(hall: Hall, id: string): SeatInfo | undefined {
  return seatsOf(hall).find((s) => s.id === id);
}

export function bestSeat(hall: Hall, taken: Set<string>): SeatInfo | undefined {
  let best: SeatInfo | undefined;
  for (const s of seatsOf(hall)) {
    if (taken.has(s.id) || s.kind === 'wheelchair') continue;
    if (!best || s.score > best.score) best = s;
  }
  return best;
}

/** Plain-language verdict for a seat, Dutch. */
export function seatVerdict(s: SeatInfo): string {
  if (s.score >= 88) return 'Topplek';
  if (s.score >= 75) return 'Prima zicht';
  if (s.score >= 60) return 'Redelijk';
  if (s.vAngle > 18) return 'Te dichtbij';
  if (s.offAxis > 18) return 'Erg schuin';
  return 'Matig zicht';
}
