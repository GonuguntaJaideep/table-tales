export type Bezier = [number, number, number, number];

export const Y_MIN = -1;
export const Y_MAX = 2;

/** CSS-compatible cubic-bezier easing: (0,0) -> (x1,y1) -> (x2,y2) -> (1,1). y may overshoot [0,1]. */
export function bezierEasing([x1, y1, x2, y2]: Bezier): (x: number) => number {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-6) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 40; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-6) break;
      if (e > 0) hi = t; else lo = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

const r3 = (n: number) => +n.toFixed(3);
export const toCss = (b: Bezier) => `cubic-bezier(${b.map(r3).join(', ')})`;

export function parseCss(text: string): Bezier | null {
  const m = text.match(/(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)/);
  if (!m) return null;
  const v = m.slice(1, 5).map(Number);
  if (v.some((n) => !Number.isFinite(n))) return null;
  return clampBezier(v as Bezier);
}

export function clampBezier([x1, y1, x2, y2]: Bezier): Bezier {
  const cx = (n: number) => Math.min(1, Math.max(0, n));
  const cy = (n: number) => Math.min(Y_MAX, Math.max(Y_MIN, n));
  return [cx(x1), cy(y1), cx(x2), cy(y2)].map(r3) as Bezier;
}
