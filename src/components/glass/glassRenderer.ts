/**
 * Glass for small UI pieces (buttons, chips, count badges, meter dots).
 *
 * The optics are the same as the landing page's FluidGlass (src/features/landing/FluidGlass.jsx), ported shader
 * for shader: a signed-distance "pill" ray-marched in 3D, light refracted INTO the glass (Snell's law, index of
 * refraction `IOR`), followed through up to three internal bounces (so total internal reflection happens),
 * refracted OUT again onto the page behind, with a slightly different index per colour channel (dispersion).
 * Surface reflection uses the Schlick Fresnel term and a studio "softbox" environment. Tint is Beer-Lambert
 * absorption: colour^(distance travelled inside). The piece also casts a soft shadow with a caustic glow, which
 * is ray-marched into a small shadow map in a first pass. The one difference: the pill's length is a uniform here,
 * so one shape can be a circle (a badge), a chip, or a wide button, always with the same proportions of height
 * to thickness.
 *
 * Why one shared canvas: a browser allows only ~16 WebGL contexts and the app shows dozens of pieces. So ONE
 * hidden WebGL canvas draws each piece in turn and the result is copied into a small normal <canvas> that sits
 * behind the piece's own label. Pieces stay real page elements, so scrolling, clipping and stacking just work.
 */
export type GlassTint = 'coral' | 'orange' | 'ink' | 'clear'

/** `color` is the glass's tint colour; `tint` how strongly it absorbs (FluidGlass multiplies this by 1.6). */
type Look = { color: [number, number, number]; tint: number; solid: number }

const LOOKS: Record<GlassTint, Look> = {
  coral: { color: [0.92, 0.22, 0.12], tint: 0.42, solid: 1 },
  orange: { color: [0.949, 0.549, 0.157], tint: 0.5, solid: 1 },
  ink: { color: [0.1, 0.07, 0.05], tint: 0.6, solid: 1 },
  clear: { color: [0.72, 0.65, 0.58], tint: 0.22, solid: 0.3 },
}

// The FluidGlass demo's settings: refraction 1.4 (index 1 + 0.5 x 1.4), dispersion 1, frost 0, reflection 1,
// shadow 0.5, elevation 0.4, tint 0.2.
const IOR = 1.7
const DISPERSION = 1
const REFLECTION = 1
// Shadow and elevation are lower than the demo (0.5 and 0.4): on a white page a long hard shadow reads as a ghost copy.
const SHADOW = 0.25
const ELEVATION = 0.05
const SHADOW_SIZE = 160

const VERTEX = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`

// Taken from FluidGlass.jsx: the page behind is transparent here (the real page shows through), so the media and
// text textures are gone and `uPadCss` fades the shadow out before the edge of the small canvas.
const SUPERSAMPLE = `
  float rim = tr.mode > 1.5 ? 1.0 - smoothstep(0.3, 0.55, clamp(-dot(rd, tr.n), 0.0, 1.0)) : tr.mode;
  if (rim > 0.0) {
    vec2 offsets[3] = vec2[3](vec2(0.33, 0.33), vec2(-0.33, 0.25), vec2(0.25, -0.33));
    float scatter = (length(tx) + length(ty)) / max(uBound, 1.0);
    for (int k = 0; k < 3; k++) {
      vec2 sub = w + offsets[k] * pixel;
      vec3 subDir = normalize(vec3(sub, 0.0) - camera);
      Trace st = traceSurface(ro, subDir, eps, pixel);
      if (st.mode > 1.5 && (uTint.a > 0.0 || bandOf(clamp(-dot(subDir, st.n), 0.0, 1.0), scatter) < 1.0)) {
        traceInterior(st, subDir, eps);
      }
      color += shadeTrace(st, subDir, background, tone, sub, tx, ty, rx, ry);
    }
    color *= 0.25;
  }`

const fragmentFor = (supersample: boolean) => `#version 300 es
precision highp float;
uniform vec2 uView;
uniform float uRatio;
uniform float uFocal;
uniform vec3 uCenter;
uniform mat3 uInverse;
uniform float uScale;
uniform float uBound;
uniform float uHalf;
uniform float uPadCss;
uniform float uRef;
uniform float uSee;
uniform float uIor;
uniform float uDispersion;
uniform float uReflection;
uniform vec4 uTint;
uniform float uShadow;
uniform vec3 uLight;
uniform float uPass;
uniform sampler2D uShadowMap;
uniform vec4 uShadowBox;
uniform vec2 uShadowSize;
out vec4 fragColor;

// The pill from FluidGlass: outline radius 0.294, rounded slab 0.16 + 0.16 thick. Its length (uHalf) is a uniform.
float field(vec3 p) {
  float outline = length(vec2(max(abs(p.x) - (uHalf - 0.294), 0.0), p.y)) - 0.294;
  vec2 q = vec2(outline + 0.16, abs(p.z) - 0.16);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16;
}

float map(vec3 w) {
  return field(uInverse * (w - uCenter)) * uScale;
}

vec3 normalAt(vec3 w) {
  float e = 0.35;
  vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * map(w + k.xyy * e) +
    k.yyx * map(w + k.yyx * e) +
    k.yxy * map(w + k.yxy * e) +
    k.xxx * map(w + k.xxx * e)
  );
}

// What the glass sees behind itself: the page, which is white. FluidGlass refracts a video here; the page is not
// available to a shader, so a white backdrop of strength uSee stands in (low = see-through, 1 = solid).
vec4 content(vec2 w, vec2 gx, vec2 gy) {
  return vec4(vec3(uSee), uSee);
}

vec3 studio(vec3 d) {
  vec2 a = vec2(atan(d.x, d.z), d.y);
  float key = smoothstep(0.42, 0.22, abs(a.x + 0.62)) * smoothstep(0.3, 0.12, abs(a.y - 0.5));
  float strip = smoothstep(0.12, 0.05, abs(a.x - 0.95)) * smoothstep(0.8, 0.35, abs(a.y - 0.05));
  float dome = smoothstep(0.0, 1.0, d.z) * 0.04;
  return vec3(18.0) * key + vec3(8.0) * strip + vec3(dome);
}

vec4 light(vec3 d, float weight) {
  vec3 c = studio(d) * weight;
  float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
  return vec4(min(c, vec3(a)), a);
}

vec2 landing(vec3 o, vec3 d, vec2 fallback) {
  if (d.z > -0.0005) return fallback;
  return o.xy + d.xy * (-o.z / d.z);
}

float shadowAt(vec2 w, out float caustic) {
  caustic = 0.0;
  if (uShadow <= 0.0) return 0.0;
  vec3 p = vec3(w, 0.0);
  vec2 footprint = uCenter.xy - uLight.xy / uLight.z * uCenter.z; // FluidGlass has "+" here, which puts the shadow box on the wrong side of the glass
  if (length(w - footprint) > uBound * 1.6) return 0.0;
  float t = 2.0;
  float occlusion = 1.0;
  float deepest = 1e5;
  for (int i = 0; i < 28; i++) {
    float h = map(p + uLight * t);
    deepest = min(deepest, h);
    if (h > 0.0) occlusion = min(occlusion, 6.0 * h / t);
    if (t > uCenter.z * 2.6 + uBound * 2.0) break;
    t += clamp(abs(h) * 0.8, 2.0, uBound * 0.25);
  }
  if (deepest > 0.0) return (1.0 - clamp(occlusion, 0.0, 1.0)) * 0.36;
  float depth = -deepest / max(uRef, 1.0);
  caustic = smoothstep(0.12, 0.5, depth) * (uIor - 1.0) * 2.0;
  return exp(-depth * 14.0) * 0.42;
}

vec2 shadowSample(vec2 w) {
  if (uShadow <= 0.0) return vec2(0.0);
  vec2 uv = (w - uShadowBox.xy) / uShadowBox.zw;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec2(0.0);
  vec2 s = textureLod(uShadowMap, uv, 0.0).rg;
  return vec2(s.x * 0.42, s.y * 2.0);
}

vec2 lighting(vec2 w, float under) {
  vec2 s = shadowSample(w);
  float dark = s.x * uShadow;
  float glow = clamp(s.y * uShadow, 0.0, 1.0) * mix(0.12, 0.3, under);
  return vec2(dark * mix(0.45, 1.0, under), glow);
}

vec4 shade(vec4 color, vec2 factors) {
  vec3 rgb = color.rgb * (1.0 - factors.x);
  float alpha = color.a + factors.x - color.a * factors.x;
  rgb = vec3(factors.y) + rgb * (1.0 - factors.y);
  alpha = factors.y + alpha * (1.0 - factors.y);
  return vec4(rgb, alpha);
}

struct Trace {
  float mode;
  float cover;
  vec3 p;
  vec3 n;
  vec3 q;
  vec3 inside;
  vec3 exitNormal;
  vec3 exitDir;
  float escaped;
  float travel;
  float bounces;
};

Trace traceSurface(vec3 ro, vec3 rd, float eps, float pixel) {
  Trace tr;
  tr.mode = 0.0;
  tr.cover = 0.0;
  tr.p = vec3(0.0);
  tr.n = vec3(0.0, 0.0, 1.0);
  tr.q = vec3(0.0);
  tr.inside = vec3(0.0, 0.0, -1.0);
  tr.exitNormal = vec3(0.0, 0.0, 1.0);
  tr.exitDir = vec3(0.0, 0.0, -1.0);
  tr.escaped = 0.0;
  tr.travel = 0.0;
  tr.bounces = 0.0;
  vec3 oc = ro - uCenter;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - uBound * uBound;
  float disc = b * b - c;
  if (disc <= 0.0) return tr;
  float sq = sqrt(disc);
  float t = max(-b - sq, 0.0);
  float tEnd = -b + sq;
  float closest = 1e5;
  float closestT = t;
  bool hit = false;
  for (int i = 0; i < 96; i++) {
    float d = map(ro + rd * t);
    if (d < closest) {
      closest = d;
      closestT = t;
    }
    if (d < eps) {
      hit = true;
      break;
    }
    t += d * 0.9;
    if (t > tEnd) break;
  }
  if (!hit && closest < pixel * 0.35) {
    hit = true;
    t = closestT;
  }
  if (!hit) {
    tr.cover = clamp(1.0 - closest / (pixel * 1.2), 0.0, 1.0);
    if (tr.cover > 0.0) {
      tr.mode = 1.0;
      tr.p = ro + rd * closestT;
      tr.n = normalAt(tr.p);
    }
    return tr;
  }
  tr.mode = 2.0;
  tr.p = ro + rd * t;
  tr.n = normalAt(tr.p);
  return tr;
}

void traceInterior(inout Trace tr, vec3 rd, float eps) {
  vec3 inside = refract(rd, tr.n, 1.0 / uIor);
  vec3 q = tr.p + inside * eps * 4.0;
  vec3 exitDir = inside;
  bool escaped = false;
  for (int bounce = 0; bounce < 3; bounce++) {
    for (int i = 0; i < 64; i++) {
      float d = map(q);
      if (d > -eps) break;
      float stepLength = max(-d * 0.9, eps);
      q += inside * stepLength;
      tr.travel += stepLength;
    }
    vec3 n2 = normalAt(q);
    tr.exitNormal = n2;
    vec3 out1 = refract(inside, -n2, uIor);
    if (dot(out1, out1) > 0.0) {
      exitDir = out1;
      escaped = true;
      break;
    }
    inside = reflect(inside, -n2);
    q += inside * eps * 4.0;
    tr.bounces += 1.0;
  }
  if (!escaped) exitDir = inside;
  if (exitDir.z > -0.2) exitDir = normalize(vec3(exitDir.xy, -0.2 - abs(exitDir.z)));
  tr.q = q;
  tr.inside = inside;
  tr.exitDir = exitDir;
  tr.escaped = escaped ? 1.0 : 0.0;
}

float bandOf(float cosi, float scatter) {
  return max(smoothstep(0.42, 0.12, cosi), smoothstep(0.06, 0.24, scatter));
}

vec4 shadeTrace(Trace tr, vec3 rd, vec4 background, vec4 tone, vec2 w, vec2 tx, vec2 ty, vec2 rx, vec2 ry) {
  if (tr.mode < 0.5) return background;
  vec3 mirrorDir = reflect(rd, tr.n);
  if (tr.mode < 1.5) {
    vec4 edgeTone = tone * uReflection * 0.8 + light(mirrorDir, uReflection) * 0.5;
    return mix(background, edgeTone + background * (1.0 - edgeTone.a), tr.cover * 0.7);
  }
  float cosi = clamp(-dot(rd, tr.n), 0.0, 1.0);
  float f0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
  float fresnel = f0 + (1.0 - f0) * pow(1.0 - cosi, 5.0);
  float band = bandOf(cosi, (length(tx) + length(ty)) / max(uBound, 1.0));

  vec4 mirror = tone * uReflection;
  vec4 transmitted = tone;
  if (band < 1.0) {
    mirror = mirrorDir.z < -0.0005 ? content(landing(tr.p, mirrorDir, w), rx, ry) * uReflection : light(mirrorDir, uReflection);
    vec2 hitT = landing(tr.q, tr.exitDir, w);
    vec4 green = content(hitT, tx, ty);
    vec4 red = green;
    vec4 blue = green;
    if (tr.escaped > 0.5 && uDispersion > 0.0) {
      vec3 spread = vec3(-1.0, 0.0, 1.0) * uDispersion * 0.06;
      vec3 dirR = refract(tr.inside, -tr.exitNormal, uIor + spread.x);
      vec3 dirB = refract(tr.inside, -tr.exitNormal, uIor + spread.z);
      if (dot(dirR, dirR) > 0.0 && dirR.z < -0.2) red = content(landing(tr.q, dirR, hitT), tx, ty);
      if (dot(dirB, dirB) > 0.0 && dirB.z < -0.2) blue = content(landing(tr.q, dirB, hitT), tx, ty);
    }
    vec2 factors = lighting(hitT, 0.0);
    red = shade(red, factors);
    green = shade(green, factors);
    blue = shade(blue, factors);
    transmitted = mix(vec4(red.r, green.g, blue.b, green.a), tone, band);
    mirror = mix(mirror, tone * uReflection, band);
  }

  vec3 tint = pow(max(uTint.rgb, vec3(0.001)), vec3(uTint.a * tr.travel / max(uRef, 1.0)));
  transmitted.rgb *= tint;
  float body = (1.0 - dot(tint, vec3(0.3333))) * 0.7;
  transmitted += vec4(uTint.rgb * body, body) * (1.0 - transmitted.a);

  vec4 reflected = mirrorDir.z < -0.0005 ? mirror * fresnel : light(mirrorDir, uReflection * fresnel);
  vec4 glass = reflected + transmitted * (1.0 - reflected.a);
  float edge = 1.0 - smoothstep(0.04, 0.3, cosi);
  glass = mix(glass, mirror + background * (1.0 - mirror.a), edge);
  vec2 facing = normalize(vec2(-0.42, 0.55));
  float rimLight = pow(1.0 - cosi, 3.0) * (0.25 + 0.75 * abs(dot(normalize(tr.n.xy + 1e-5), facing))) * 0.55 * uReflection;
  rimLight *= smoothstep(0.0, 0.08, cosi);
  glass = vec4(rimLight) + glass * (1.0 - rimLight);
  return glass;
}

void main() {
  vec2 w = gl_FragCoord.xy / uRatio;
  if (uPass > 0.5) {
    float caustic;
    float dark = shadowAt(uShadowBox.xy + gl_FragCoord.xy / uShadowSize * uShadowBox.zw, caustic);
    fragColor = vec4(dark / 0.42, caustic * 0.5, 0.0, 1.0);
    return;
  }
  vec3 camera = vec3(uView * 0.5, uFocal);
  vec3 ro = camera;
  vec3 rd = normalize(vec3(w, 0.0) - camera);
  float pixel = 1.0 / uRatio;
  float eps = 0.25 * pixel;

  Trace tr = traceSurface(ro, rd, eps, pixel);
  if (tr.mode > 1.5) traceInterior(tr, rd, eps);
  vec2 hitT = tr.mode > 1.5 ? landing(tr.q, tr.exitDir, w) : w;
  vec2 hitR = tr.mode > 0.5 ? landing(tr.p, reflect(rd, tr.n), w) : w;
  vec2 tx = dFdx(hitT);
  vec2 ty = dFdy(hitT);
  vec2 rx = dFdx(hitR);
  vec2 ry = dFdy(hitR);

  vec4 background = shade(vec4(0.0), lighting(w, 1.0)); // outside the glass the real page shows through
  vec4 tone = vec4(0.0);
  vec4 color = shadeTrace(tr, rd, background, tone, w, tx, ty, rx, ry);
  ${supersample ? SUPERSAMPLE : ''}
  float edgeDist = min(min(w.x, uView.x - w.x), min(w.y, uView.y - w.y));
  fragColor = color * clamp(edgeDist / (uPadCss * 0.7), 0.0, 1.0);
}`

type Entry = {
  canvas: HTMLCanvasElement
  host: HTMLElement
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  pad: number
  look: Look
  fill: number
  fillTarget: number
  hover: number
  hoverTarget: number
  mouse: [number, number]
  shadow: boolean
}

type Program = { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation | null> }

let gl: WebGL2RenderingContext | null = null
let glCanvas: HTMLCanvasElement | null = null
let shadowMap: WebGLTexture | null = null
let shadowTarget: WebGLFramebuffer | null = null
let vertex: WebGLShader | null = null
const programs = new Map<boolean, Program>()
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

function compile(context: WebGL2RenderingContext, type: number, source: string) {
  const shader = context.createShader(type)!
  context.shaderSource(shader, source)
  context.compileShader(shader)
  return shader
}

function setup(): boolean {
  if (gl) return true
  if (failed) return false
  glCanvas = document.createElement('canvas')
  const context = glCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!context) return fail()
  gl = context
  vertex = compile(context, context.VERTEX_SHADER, VERTEX)
  context.bindVertexArray(context.createVertexArray())

  shadowMap = context.createTexture()
  context.bindTexture(context.TEXTURE_2D, shadowMap)
  context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, SHADOW_SIZE, SHADOW_SIZE, 0, context.RGBA, context.UNSIGNED_BYTE, null)
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR)
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR)
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE)
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE)
  shadowTarget = context.createFramebuffer()
  context.bindFramebuffer(context.FRAMEBUFFER, shadowTarget)
  context.framebufferTexture2D(context.FRAMEBUFFER, context.COLOR_ATTACHMENT0, context.TEXTURE_2D, shadowMap, 0)
  context.bindFramebuffer(context.FRAMEBUFFER, null)

  glCanvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault()
    fail()
  })
  return true
}

/** The shader is compiled once per quality level (extra rim samples when the screen is not high-density). */
function programFor(supersample: boolean): Program | null {
  const cached = programs.get(supersample)
  if (cached) return cached
  const context = gl!
  const program = context.createProgram()!
  context.attachShader(program, vertex!)
  context.attachShader(program, compile(context, context.FRAGMENT_SHADER, fragmentFor(supersample)))
  context.linkProgram(program)
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    console.error(context.getProgramInfoLog(program))
    fail()
    return null
  }
  const uniforms: Program['uniforms'] = {}
  const count = context.getProgramParameter(program, context.ACTIVE_UNIFORMS) as number
  for (let i = 0; i < count; i++) {
    const info = context.getActiveUniform(program, i)
    if (info) uniforms[info.name] = context.getUniformLocation(program, info.name)
  }
  const entry = { program, uniforms }
  programs.set(supersample, entry)
  return entry
}

/** Column-major 3x3 of (rotation)^T / unit: maps a point in the page to the glass's own space. */
function inverseMatrix(tiltX: number, tiltY: number, unit: number): Float32Array {
  const cx = Math.cos(tiltX), sx = Math.sin(tiltX), cy = Math.cos(tiltY), sy = Math.sin(tiltY)
  // R = Rx * Ry (row-major)
  const r = [cy, 0, sy, sx * sy, cx, -sx * cy, -cx * sy, sx, cx * cy]
  const out = new Float32Array(9)
  for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) out[col * 3 + row] = r[col * 3 + row] / unit // R^T[row][col] = R[col][row]
  return out
}

function draw(e: Entry) {
  if (!gl || !glCanvas || e.w === 0 || e.h === 0) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const viewW = e.w + e.pad * 2
  const viewH = e.h + e.pad * 2
  const W = Math.ceil(viewW * dpr)
  const H = Math.ceil(viewH * dpr)
  const prog = programFor(dpr < 1.75)
  if (!prog) return
  if (glCanvas.width < W || glCanvas.height < H) {
    glCanvas.width = Math.max(glCanvas.width, W)
    glCanvas.height = Math.max(glCanvas.height, H)
  }
  if (e.canvas.width !== W || e.canvas.height !== H) {
    e.canvas.width = W
    e.canvas.height = H
  }

  // Geometry, as in FluidGlass: the pill's height sets the unit; the camera hovers high above the page.
  const focal = Math.max(viewW, viewH) * 1.6
  // Perspective makes a raised object look bigger than its footprint; shrink it so it fills its element exactly.
  const rough = e.h / 2 / 0.294
  const unit = (rough * (focal - rough * (0.35 + ELEVATION))) / focal
  const half = e.w / 2 / rough
  const height = unit * (0.35 + ELEVATION)
  const cx = viewW / 2
  const cy = viewH / 2
  const bound = Math.hypot(e.w / 2, unit * 0.33) * 1.08 + 2
  // The demo's light is low and to the side (-0.42, 0.55, 1), which throws the shadow far down and right. For buttons on
  // a white page the light is almost overhead, so the shadow sits just under the glass.
  const light = [-0.06, 0.16, 1]
  const lightLength = Math.hypot(light[0], light[1], light[2])
  const footprint = bound * 1.6 * (SHADOW_SIZE / (SHADOW_SIZE - 6)) + 1
  const footX = cx - (light[0] / light[2]) * height
  const footY = cy - (light[1] / light[2]) * height
  // Hovering tips the glass a little toward the pointer.
  const tiltX = (e.mouse[1] - 0.5) * 0.5 * e.hover
  const tiltY = -(e.mouse[0] - 0.5) * 0.5 * e.hover

  gl.useProgram(prog.program)
  const u = prog.uniforms
  gl.uniform2f(u.uView, viewW, viewH)
  gl.uniform1f(u.uRatio, dpr)
  gl.uniform1f(u.uFocal, focal)
  gl.uniform3f(u.uCenter, cx, cy, height)
  gl.uniformMatrix3fv(u.uInverse, false, inverseMatrix(tiltX, tiltY, unit))
  gl.uniform1f(u.uScale, unit)
  gl.uniform1f(u.uBound, bound)
  // FluidGlass divides distances by the bound (sized for a roughly round shape). A long button would dilute the tint
  // and shadow falloff, so those use the size the piece would have as a circle of the same height.
  gl.uniform1f(u.uRef, Math.hypot(e.h / 2, unit * 0.33) * 1.08 + 2)
  gl.uniform1f(u.uHalf, half)
  gl.uniform1f(u.uPadCss, e.pad)
  gl.uniform1f(u.uIor, IOR)
  gl.uniform1f(u.uDispersion, DISPERSION)
  gl.uniform1f(u.uReflection, REFLECTION)
  const tint = e.look.tint * e.fill * 1.6
  gl.uniform4f(u.uTint, e.look.color[0], e.look.color[1], e.look.color[2], tint)
  const see = Math.min(0.15 + 0.4 * e.fill + e.look.solid * 0.5 * e.fill, 1)
  gl.uniform1f(u.uSee, see)
  gl.uniform1f(u.uShadow, e.shadow ? SHADOW : 0)
  gl.uniform3f(u.uLight, light[0] / lightLength, light[1] / lightLength, light[2] / lightLength)
  gl.uniform4f(u.uShadowBox, footX - footprint, footY - footprint, footprint * 2, footprint * 2)
  gl.uniform2f(u.uShadowSize, SHADOW_SIZE, SHADOW_SIZE)
  gl.uniform1i(u.uShadowMap, 2)
  gl.activeTexture(gl.TEXTURE2)

  // Pass 1: the shadow and caustic map. Pass 2: the glass itself.
  gl.bindTexture(gl.TEXTURE_2D, null)
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget)
  gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE)
  gl.uniform1f(u.uPass, 1)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.bindTexture(gl.TEXTURE_2D, shadowMap)

  gl.viewport(0, 0, W, H)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform1f(u.uPass, 0)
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
export function registerGlass(canvas: HTMLCanvasElement, tint: GlassTint, filled: boolean, shadow = false) {
  const host = canvas.parentElement!
  const ctx = canvas.getContext('2d')
  if (!ctx || !setup()) {
    host.classList.add('glass-host--flat')
    return { update(_tint: GlassTint, _filled: boolean) {}, cleanup() {} }
  }
  const e: Entry = {
    canvas, host, ctx, w: 0, h: 0, pad: 10, look: LOOKS[tint],
    fill: filled ? 1 : 0, fillTarget: filled ? 1 : 0, hover: 0, hoverTarget: 0, mouse: [0.5, 0.5], shadow,
  }
  entries.add(e)

  const resize = new ResizeObserver(() => {
    // offsetWidth ignores scale transforms (the hover lift), so the shape isn't re-drawn mid-animation.
    e.w = host.offsetWidth
    e.h = host.offsetHeight
    // Room for the soft shadow and caustic, which reach about half the piece's height beyond it.
    e.pad = Math.min(Math.max(Math.round(e.h * 1.0), 14), 60)
    canvas.style.width = `${e.w + e.pad * 2}px`
    canvas.style.height = `${e.h + e.pad * 2}px`
    canvas.style.left = `${-e.pad}px`
    canvas.style.top = `${-e.pad}px`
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
