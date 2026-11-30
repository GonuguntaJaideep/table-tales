import { bezierEasing, type Bezier } from './bezier';

/** A property animated from `from` to `to`, with its own timing and easing curve. */
export interface Track { from: number; to: number; duration: number; delay: number; curve: Bezier }
/** Extra overshoot-and-settle on the Y axis: peak = `intensity` px upward, shaped by `curve`. */
export interface Bounce { enabled: boolean; intensity: number; duration: number; delay: number; curve: Bezier }
export interface AnimConfig { delay: number; opacity: Track; movement: Track; bounce: Bounce }
export interface Values { opacity: number; y: number }

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const progress = (t: number, delay: number, dur: number) => (dur <= 0 ? (t >= delay ? 1 : 0) : clamp01((t - delay) / dur));

export function totalDuration(c: AnimConfig): number {
  const ends = [c.opacity.delay + c.opacity.duration, c.movement.delay + c.movement.duration];
  if (c.bounce.enabled) ends.push(c.bounce.delay + c.bounce.duration);
  return c.delay + Math.max(...ends);
}

export function compile(c: AnimConfig) {
  const eo = bezierEasing(c.opacity.curve);
  const em = bezierEasing(c.movement.curve);
  const eb = bezierEasing(c.bounce.curve);
  const total = totalDuration(c);
  const at = (ms: number): Values => {
    const t = ms - c.delay;
    const o = c.opacity, m = c.movement, b = c.bounce;
    const opacity = o.from + (o.to - o.from) * eo(progress(t, o.delay, o.duration));
    let y = m.from + (m.to - m.from) * em(progress(t, m.delay, m.duration));
    if (b.enabled) y -= b.intensity * Math.sin(Math.PI * eb(progress(t, b.delay, b.duration)));
    return { opacity: Math.min(1, Math.max(0, opacity)), y };
  };
  return { total, at };
}

/** Drives one element/target from a config using requestAnimationFrame. */
export class Player {
  private raf = 0;
  constructor(private apply: (v: Values) => void) {}

  /** Show the first frame without playing. */
  reset(c: AnimConfig) { this.stop(); this.apply(compile(c).at(0)); }

  play(c: AnimConfig, onDone?: () => void) {
    this.stop();
    const { at, total } = compile(c);
    const start = performance.now();
    this.apply(at(0));
    const tick = (now: number) => {
      const t = now - start;
      if (t >= total) { this.apply(at(total)); this.raf = 0; onDone?.(); return; }
      this.apply(at(t));
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
}
