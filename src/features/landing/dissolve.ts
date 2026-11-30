import { bezierEasing, type Bezier } from './bezier';

/** Mirrors public/particle-dissolve-preset.json. */
export interface DissolveConfig {
  particle: { spacing_px: number; starting_size_px: number; minimum_size_px: number; size_retained_per_interval: number; shrink_interval_ms: number };
  movement: { duration_ms: number; spread_distance_px: number; random_movement_percent: number; outward_direction_bias_percent: number; cubic_bezier: Bez };
  opacity: { fade_begins_at_percent: number; cubic_bezier: Bez };
  shrinking: { cubic_bezier: Bez };
}
type Bez = { x1: number; y1: number; x2: number; y2: number };
const arr = (b: Bez): Bezier => [b.x1, b.y1, b.x2, b.y2];

export interface CaptureSources {
  glCanvas: HTMLCanvasElement;           // FluidGlass canvas: video @80% + glass lens
  heading: HTMLElement;                  // h1, possibly mid-animation
  cta: HTMLElement;                      // CTA <button>
}

/** Flattens what's on screen (video, lens, blended heading, CTA label) into one opaque 2D canvas at CSS-pixel size. */
function capture(src: CaptureSources, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(src.glCanvas, 0, 0, w, h);

  // Heading: white text with mix-blend-mode: difference, exactly as the page composites it.
  const hs = getComputedStyle(src.heading);
  const hr = src.heading.getBoundingClientRect();
  ctx.save();
  ctx.globalAlpha = parseFloat(hs.opacity);
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#fff';
  ctx.font = `${hs.fontWeight} ${hs.fontSize} ${hs.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(src.heading.textContent || '');
  const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
  const lineH = parseFloat(hs.lineHeight) || hr.height;
  ctx.fillText(src.heading.textContent || '', hr.left + hr.width / 2, hr.top + (lineH - (asc + desc)) / 2 + asc);
  ctx.restore();

  // CTA label (the glass itself is already in the GL canvas).
  const bs = getComputedStyle(src.cta);
  const br = src.cta.getBoundingClientRect();
  const wrapperOpacity = parseFloat(getComputedStyle(src.cta.parentElement!).opacity);
  ctx.save();
  ctx.globalAlpha = wrapperOpacity;
  ctx.fillStyle = bs.color;
  ctx.font = `${bs.fontWeight} ${bs.fontSize} ${bs.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(src.cta.textContent || '', br.left + br.width / 2, br.top + br.height / 2 + 0.5);
  ctx.restore();
  return c;
}

const VERT = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uGrid;
uniform vec2 uView;
uniform float uSpacing;
uniform float uMove;
uniform float uSpread;
uniform float uRandom;
uniform float uBias;
uniform float uSize;
uniform float uAlpha;
uniform float uDpr;
out vec4 vColor;
uint pcg(uint v) { uint s = v * 747796405u + 2891336009u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint seed) { return float(pcg(seed)) / 4294967295.0; }
void main() {
  float id = float(gl_VertexID);
  float ix = mod(id, uGrid.x);
  float iy = floor(id / uGrid.x);
  vec2 cell = vec2(ix, iy);
  vec4 c = texture(uTex, (cell + 0.5) / uGrid);
  vec2 p = (cell + 0.5) * uSpacing;
  vec2 d0 = p - 0.5 * uView;
  float L = length(d0);
  d0 = L > 0.0 ? d0 / L : vec2(0.0);
  uint n = uint(gl_VertexID);
  float a = rnd(n) * 6.2831853;
  float r = sqrt(rnd(n ^ 0x9e3779b9u));
  vec2 rnd = vec2(cos(a), sin(a)) * r;
  p += (d0 * uBias + rnd * uRandom) * uSpread * uMove;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
  // A GPU point can't render below 1px, so sub-pixel particles stay at full brightness; size only
  // has a visible effect once particles are larger than 1 device pixel.
  gl_PointSize = max(1.0, uSpacing * uSize * uDpr);
  float al = c.a * uAlpha;
  vColor = vec4(c.rgb * al, al);
}`;
const FRAG = `#version 300 es
precision mediump float;
in vec4 vColor;
out vec4 fragColor;
void main() { fragColor = vColor; }`;

function program(gl: WebGL2RenderingContext) {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  return p;
}

/**
 * Captures the page, then disperses it as one particle per pixel (GPU-simulated from a time uniform).
 * `hidePage` runs on the first particle frame; `restorePage` runs if `restore` is requested.
 * Resolves when the animation completes.
 */
export function runDissolve(src: CaptureSources, cfg: DissolveConfig, hidePage: () => void): Promise<{ cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1;
    let snap: HTMLCanvasElement;
    try { snap = capture(src, w, h); } catch (e) { reject(e); return; }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:100;pointer-events:none;';
    document.body.appendChild(canvas);
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { canvas.remove(); reject(new Error('webgl2 unavailable')); return; }

    const spacing = Math.max(0.5, cfg.particle.spacing_px);
    const cols = Math.ceil(w / spacing), rows = Math.ceil(h / spacing);
    const prog = program(gl);
    gl.useProgram(prog);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, snap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u('uTex'), 0);
    gl.uniform2f(u('uGrid'), cols, rows);
    gl.uniform2f(u('uView'), w, h);
    gl.uniform1f(u('uSpacing'), spacing);
    gl.uniform1f(u('uSpread'), cfg.movement.spread_distance_px);
    gl.uniform1f(u('uRandom'), cfg.movement.random_movement_percent / 100);
    gl.uniform1f(u('uBias'), cfg.movement.outward_direction_bias_percent / 100);
    gl.uniform1f(u('uDpr'), dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);

    const eMove = bezierEasing(arr(cfg.movement.cubic_bezier));
    const eFade = bezierEasing(arr(cfg.opacity.cubic_bezier));
    const eShrink = bezierEasing(arr(cfg.shrinking.cubic_bezier));
    const dur = cfg.movement.duration_ms;
    const intervals = cfg.movement.duration_ms / cfg.particle.shrink_interval_ms;
    const minRel = cfg.particle.minimum_size_px / cfg.particle.starting_size_px;
    const fadeStart = cfg.opacity.fade_begins_at_percent / 100;

    const draw = (t: number) => {
      // Size is relative to the grid spacing: 1 at the start (so the handoff is seamless), decaying by
      // `size_retained_per_interval` per interval, floored at minimum/starting size.
      const n = Math.max(0, eShrink(t)) * intervals;
      const size = Math.max(minRel, Math.pow(cfg.particle.size_retained_per_interval, n));
      const fade = fadeStart >= 1 ? 0 : Math.min(1, Math.max(0, eFade(Math.min(1, Math.max(0, (t - fadeStart) / (1 - fadeStart))))));
      gl.uniform1f(u('uMove'), eMove(t));
      gl.uniform1f(u('uSize'), size);
      gl.uniform1f(u('uAlpha'), 1 - fade);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, cols * rows);
    };

    const cleanup = () => {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };

    draw(0);          // identical to the live page
    hidePage();       // swap in the same frame: no flash
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      draw(t);
      if (t < 1) requestAnimationFrame(tick);
      else resolve({ cleanup });
    };
    requestAnimationFrame(tick);
  });
}
