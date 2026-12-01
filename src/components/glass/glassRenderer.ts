/**
 * Glass shader, shared by every small glass surface in the app (buttons, chips, count badges, meter dots).
 *
 * Why this design: a browser allows only ~16 WebGL contexts, and the app can show dozens of glass pieces.
 * So ONE hidden WebGL canvas draws each piece in turn, and the result is copied into a small normal
 * <canvas> that sits behind the piece's own label. Because every piece is a real element in the page,
 * scrolling, clipping, the drawer and the sticky header all keep working with no extra code.
 */
export type GlassTint = 'coral' | 'orange' | 'ink' | 'clear'

type Look = { color: [number, number, number]; opacity: number; shadow: number }

// `opacity` is how solid the glass is when it is filled; empty glass is always see-through.
const LOOKS: Record<GlassTint, Look> = {
  coral: { color: [0.92, 0.26, 0.17], opacity: 0.95, shadow: 1 },
  orange: { color: [0.949, 0.549, 0.157], opacity: 0.92, shadow: 0.9 },
  ink: { color: [0.17, 0.13, 0.1], opacity: 0.93, shadow: 0.9 },
  clear: { color: [0.9, 0.85, 0.78], opacity: 0.5, shadow: 0.5 },
}
const EMPTY_OPACITY = 0.55
export const GLASS_PAD = 10 // css px of room around each piece for its soft shadow

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uPx; uniform vec2 uBox; uniform float uPad; uniform float uDpr;
uniform vec3 uTint; uniform vec3 uBase; uniform float uFill; uniform float uOpacity; uniform float uShadow;
uniform vec2 uMouse; uniform float uHover; uniform float uTime; uniform float uSolid;
out vec4 outColor;

float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float sd(vec2 p) { vec2 h = uBox * 0.5; return sdBox(p, h, min(h.x, h.y)); }

// The soft colour field the glass bends: two drifting blobs plus a blob that follows the pointer.
vec3 backdrop(vec2 uv) {
  float t = uTime * 0.5;
  vec2 a = uv - vec2(0.28 + 0.08 * sin(t), 0.42);
  vec2 b = uv - vec2(0.72 + 0.08 * cos(t * 1.3), 0.58);
  vec2 m = uv - uMouse;
  float bl = 0.55 * exp(-7.0 * dot(a, a)) + 0.45 * exp(-7.0 * dot(b, b)) + 0.5 * uHover * exp(-9.0 * dot(m, m));
  vec3 c = mix(uBase, uTint, uFill * (0.74 + 0.42 * bl));
  return c + (bl - 0.35) * 0.1 * uFill;
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y);
  vec2 p = frag - uPx * 0.5;
  float d = sd(p);
  float m = clamp(0.5 - d, 0.0, 1.0);

  float bevel = min(min(uBox.x, uBox.y) * 0.5, 9.0 * uDpr);
  float depth = clamp(-d / bevel, 0.0, 1.0);
  float edge = 1.0 - depth;
  vec2 g = vec2(sd(p + vec2(1.0, 0.0)) - sd(p - vec2(1.0, 0.0)), sd(p + vec2(0.0, 1.0)) - sd(p - vec2(0.0, 1.0))) * 0.5;
  vec2 gn = g / (length(g) + 1e-5);
  vec2 bend = g * edge * edge * 1.6;
  vec2 uv = p / uBox + 0.5;

  // What the glass sees through itself: the soft colour field, bent and split a little per channel (dispersion).
  vec2 uvR = uv - bend * 0.18;
  vec3 seen = vec3(backdrop(uvR + bend * 0.03).r, backdrop(uvR).g, backdrop(uvR - bend * 0.03).b);

  // Tinted glass absorbs more light along a longer path: the grazing rim is deeper and more solid than the middle.
  float path = 0.55 + 1.05 * edge * edge;
  vec3 body = mix(seen, uTint * (0.98 + 0.12 * edge), uFill);
  body *= 1.0 - 0.2 * edge * smoothstep(-0.1, 1.0, g.y) * (0.3 + 0.7 * uFill); // lower rim sits in shade
  body *= mix(1.06, 0.92, smoothstep(0.1, 0.95, uv.y)) * mix(1.0, 1.0, uFill); // lighter on top, deeper below
  float alpha = uOpacity * (0.42 + 0.58 * edge * edge + 0.1 * path * (1.0 - edge));
  alpha = mix(alpha, 1.0, uSolid * 0.55 * uFill);

  // Light gathered by the curved back wall: a bright crescent inside the lower edge.
  float caustic = pow(max(gn.y, 0.0), 1.6) * exp(-pow((edge - 0.42) / 0.2, 2.0)) * (0.35 + 0.65 * uFill);
  vec3 causticCol = mix(uTint, vec3(1.0, 0.93, 0.85), 0.6);

  // Reflections: a window-light streak across the top, a crisp top-left rim, a soft bottom-right kick, and the pointer.
  vec2 w = (uv - vec2(0.5, 0.24)) / vec2(0.36, 0.1);
  float streak = exp(-dot(w, w)) * smoothstep(0.0, 0.3, depth) * 0.6;
  float rim = pow(edge, 3.0);
  float s1 = pow(max(dot(gn, normalize(vec2(-0.6, -0.8))), 0.0), 5.0) * rim;
  float s3 = pow(max(dot(gn, normalize(vec2(0.6, 0.8))), 0.0), 8.0) * rim * 0.45;
  vec2 toMouse = (uMouse - 0.5) * (uBox / min(uBox.x, uBox.y));
  float s2 = pow(max(dot(gn, toMouse / (length(toMouse) + 1e-4)), 0.0), 4.0) * rim * uHover * 0.6;
  float line = smoothstep(0.86, 1.0, edge); // thin bright edge where the glass meets the air
  float lineLit = line * (0.35 + 0.65 * max(dot(gn, normalize(vec2(-0.5, -0.85))), 0.0));

  float shine = streak + s1 * 0.95 + s2 + lineLit * 0.55;
  vec3 col = body + causticCol * caustic * 0.55 + vec3(shine) + mix(vec3(1.0), uTint, 0.4) * s3 * 0.5;
  float a = clamp(alpha + caustic * 0.25 + shine * 0.85 + s3 * 0.3, 0.0, 1.0) * m;

  // Soft shadow under the piece, tinted by the glass, fading to nothing well before the canvas edge.
  float ds = max(sd(p - vec2(0.0, 2.5 * uDpr)), 0.0);
  float sh = exp(-ds / (3.2 * uDpr)) * (1.0 - smoothstep(0.0, uPad - 2.0 * uDpr, ds));
  float sa = sh * 0.2 * uShadow * (1.0 - m);
  vec3 shc = mix(vec3(0.17, 0.13, 0.1), uTint * 0.7, uFill * 0.85);

  outColor = vec4(col * a + shc * sa * (1.0 - a), a + sa * (1.0 - a));
}`

type Entry = {
  canvas: HTMLCanvasElement
  host: HTMLElement
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  look: Look
  fill: number
  fillTarget: number
  hover: number
  hoverTarget: number
  mouse: [number, number]
  time: number
  solid: number
}

let gl: WebGL2RenderingContext | null = null
let glCanvas: HTMLCanvasElement | null = null
let uniforms: Record<string, WebGLUniformLocation | null> = {}
let failed = false
const entries = new Set<Entry>()
const active = new Set<Entry>()
let frame = 0

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function fail() {
  failed = true
  gl = null
  // Pieces fall back to a flat colour (see glass.css).
  entries.forEach((e) => e.host.classList.add('glass-host--flat'))
  return false
}

function setup(): boolean {
  if (gl) return true
  if (failed) return false
  glCanvas = document.createElement('canvas')
  gl = glCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl) return fail()
  const context = gl
  const compile = (type: number, src: string) => {
    const s = context.createShader(type)!
    context.shaderSource(s, src)
    context.compileShader(s)
    return s
  }
  const program = context.createProgram()!
  context.attachShader(program, compile(context.VERTEX_SHADER, VERTEX))
  context.attachShader(program, compile(context.FRAGMENT_SHADER, FRAGMENT))
  context.linkProgram(program)
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    console.error(context.getProgramInfoLog(program))
    return fail()
  }
  context.useProgram(program)
  context.bindVertexArray(context.createVertexArray())
  const count = context.getProgramParameter(program, context.ACTIVE_UNIFORMS) as number
  for (let i = 0; i < count; i++) {
    const info = context.getActiveUniform(program, i)
    if (info) uniforms[info.name] = context.getUniformLocation(program, info.name)
  }
  glCanvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault()
    uniforms = {}
    fail()
  })
  return true
}

function draw(e: Entry) {
  if (!gl || !glCanvas || e.w === 0 || e.h === 0) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const pad = GLASS_PAD * dpr
  const W = Math.ceil(e.w * dpr + pad * 2)
  const H = Math.ceil(e.h * dpr + pad * 2)
  if (glCanvas.width < W || glCanvas.height < H) {
    glCanvas.width = Math.max(glCanvas.width, W)
    glCanvas.height = Math.max(glCanvas.height, H)
  }
  if (e.canvas.width !== W || e.canvas.height !== H) {
    e.canvas.width = W
    e.canvas.height = H
  }
  gl.viewport(0, 0, W, H)
  const u = uniforms
  gl.uniform2f(u.uPx, W, H)
  gl.uniform2f(u.uBox, e.w * dpr, e.h * dpr)
  gl.uniform1f(u.uPad, pad)
  gl.uniform1f(u.uDpr, dpr)
  gl.uniform3f(u.uTint, e.look.color[0], e.look.color[1], e.look.color[2])
  gl.uniform3f(u.uBase, 0.93, 0.89, 0.82)
  gl.uniform1f(u.uFill, e.fill)
  gl.uniform1f(u.uOpacity, EMPTY_OPACITY + (e.look.opacity - EMPTY_OPACITY) * e.fill)
  gl.uniform1f(u.uShadow, e.look.shadow * (0.2 + 0.8 * e.fill))
  gl.uniform2f(u.uMouse, e.mouse[0], e.mouse[1])
  gl.uniform1f(u.uHover, e.hover)
  gl.uniform1f(u.uTime, e.time)
  gl.uniform1f(u.uSolid, e.solid)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  // The drawn region sits in the bottom-left of the big canvas, so copy from its bottom rows.
  e.ctx.clearRect(0, 0, W, H)
  e.ctx.drawImage(glCanvas, 0, glCanvas.height - H, W, H, 0, 0, W, H)
}

function tick() {
  frame = 0
  active.forEach((e) => {
    e.hover += (e.hoverTarget - e.hover) * 0.18
    e.fill += (e.fillTarget - e.fill) * 0.2
    if (e.hoverTarget > 0) e.time += 0.016
    const settled = Math.abs(e.hoverTarget - e.hover) < 0.01 && Math.abs(e.fillTarget - e.fill) < 0.01
    if (settled) {
      e.hover = e.hoverTarget
      e.fill = e.fillTarget
      if (e.hoverTarget === 0) active.delete(e)
    }
    draw(e)
  })
  if (active.size) frame = requestAnimationFrame(tick)
}

function wake(e: Entry) {
  if (reducedMotion()) {
    e.hover = 0
    e.fill = e.fillTarget
    draw(e)
    return
  }
  active.add(e)
  if (!frame) frame = requestAnimationFrame(tick)
}

/** Start drawing glass into `canvas` behind its parent. Returns `update` (change the look) and `cleanup`. */
export function registerGlass(canvas: HTMLCanvasElement, tint: GlassTint, filled: boolean, solid = 0) {
  const host = canvas.parentElement!
  const ctx = canvas.getContext('2d')
  if (!ctx || !setup()) {
    host.classList.add('glass-host--flat')
    return { update(_tint: GlassTint, _filled: boolean) {}, cleanup() {} }
  }
  const e: Entry = {
    canvas, host, ctx, w: 0, h: 0, look: LOOKS[tint],
    fill: filled ? 1 : 0, fillTarget: filled ? 1 : 0, hover: 0, hoverTarget: 0, mouse: [0.5, 0.5], time: 0, solid,
  }
  entries.add(e)

  const resize = new ResizeObserver(() => {
    // offsetWidth ignores scale transforms (the hover lift), so the shape isn't re-drawn mid-animation.
    e.w = host.offsetWidth
    e.h = host.offsetHeight
    canvas.style.width = `${e.w + GLASS_PAD * 2}px`
    canvas.style.height = `${e.h + GLASS_PAD * 2}px`
    canvas.style.left = `${-GLASS_PAD}px`
    canvas.style.top = `${-GLASS_PAD}px`
    draw(e)
  })
  resize.observe(host)

  const move = (ev: PointerEvent) => {
    const r = host.getBoundingClientRect()
    e.mouse = [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]
    e.hoverTarget = 1
    wake(e)
  }
  const leave = () => {
    e.hoverTarget = 0
    wake(e)
  }
  host.addEventListener('pointermove', move)
  host.addEventListener('pointerleave', leave)

  return {
    update(nextTint: GlassTint, nextFilled: boolean) {
      e.look = LOOKS[nextTint]
      e.fillTarget = nextFilled ? 1 : 0
      wake(e)
    },
    cleanup() {
      resize.disconnect()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      entries.delete(e)
      active.delete(e)
    },
  }
}
