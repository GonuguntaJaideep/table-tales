/*
 * Click-only, transparent ripple overlay.
 *
 * Adapted from liquid-ripple 0.1.1 (https://github.com/AsimRauf/liquid-ripple),
 * MIT License, (c) 2026 Axistify — see LICENSE-liquid-ripple in this folder.
 *
 * Changes from upstream:
 *  - Fragment shader no longer paints a coloured gradient, caustics or ambient
 *    swell. It emits only a neutral white highlight / soft dark shade, in
 *    premultiplied alpha, so the canvas is fully transparent while idle.
 *  - Pointer/ambient code removed; ripples spawn only via drop().
 *  - Ported to plain JS, palette code removed.
 *
 * NOTE: this does NOT refract the page behind it (a WebGL canvas cannot read
 * DOM pixels). It draws a transparent specular/shading response only.
 */

const VERTEX_SHADER = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

function fragmentShader(maxRipples: number) {
  return `
precision highp float;

uniform vec2  u_res;
uniform float u_time;
uniform float u_amplitude;
uniform float u_ringSpeed;
uniform float u_decay;
uniform float u_wavelength;
uniform float u_life;
uniform float u_specular;
uniform float u_shade;

uniform vec3  u_ripples[${maxRipples}];

// Ripple-only height field (upstream's ambient swell removed so the idle
// canvas is perfectly clear).
float height(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < ${maxRipples}; i++) {
    vec3 r = u_ripples[i];
    if (r.z < 0.0) continue;
    float age = u_time - r.z;
    if (age < 0.0 || age > u_life) continue;
    float d = distance(p, r.xy);
    // k = how far behind the travelling front this pixel is.
    float k = age * u_ringSpeed - d;
    if (k < -0.1 || k > 0.45) continue;
    // A click makes three crests: a full one, a softer one, and a thin last one.
    float c1 = exp(-pow(k / 0.05, 2.0));
    float c2 = 0.55 * exp(-pow((k - 0.15) / 0.05, 2.0));
    float c3 = 0.4 * exp(-pow((k - 0.27) / 0.016, 2.0));
    // Slow fade with distance and age, then a long soft goodbye, so it can cross the whole page.
    float env = exp(-age * u_decay * 0.3)
              * (1.0 - smoothstep(u_life * 0.55, u_life, age))
              * (0.45 + 0.55 / (1.0 + d * 1.4));
    // Smooth window so the edge of the wave packet never makes a hard line.
    float win = smoothstep(-0.1, -0.02, k) * (1.0 - smoothstep(0.33, 0.45, k));
    h += u_amplitude * 2.0 * env * win * (c1 + c2 + c3);
  }
  return h;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = uv;
  p.x *= u_res.x / u_res.y;

  float e  = 0.0025;
  float h  = height(p);
  float hx = height(p + vec2(e, 0.0));
  float hy = height(p + vec2(0.0, e));
  vec3  n  = normalize(vec3(h - hx, h - hy, e * 14.0));

  // Highlight where the surface faces the light; soft shade where it faces away.
  vec3  light = normalize(vec3(0.35, 0.5, 0.8));
  float spec  = pow(max(dot(n, light), 0.0), 18.0);
  float hi    = clamp(spec * u_specular * 1.6, 0.0, 0.9);

  // Soft sheen wherever the surface is tilted at all, so the whole ring catches light.
  float slope = length(vec2(h - hx, h - hy)) / e;
  float sheen = smoothstep(2.0, 8.0, slope) * 0.32;

  vec2  l2    = normalize(light.xy);
  float lo    = clamp(max(-dot(n.xy, l2), 0.0) * u_shade, 0.0, 0.16);

  // Premultiplied: white highlight + black shade, no hue.
  float lit = clamp(hi + sheen, 0.0, 0.9);
  gl_FragColor = vec4(vec3(lit), lit + lo);
}
`
}

// The reference ringSpeed is kept as is; this scales it so one ripple reaches the far corner of the screen.
const TRAVEL = 1.05

const UNIFORMS = [
  'res', 'time', 'amplitude', 'ringSpeed', 'decay', 'wavelength',
  'life', 'specular', 'shade', 'ripples',
]

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

export interface RippleWave {
  amplitude: number
  ringSpeed: number
  decay: number
  wavelength: number
  specular: number
  [extra: string]: number
}

export interface ClickRipples {
  drop(clientX: number, clientY: number): void
  destroy(): void
}

export function createClickRipples(
  canvas: HTMLCanvasElement,
  { wave, maxRipples = 24, dprCap = 1.5 }: { wave: RippleWave; maxRipples?: number; dprCap?: number },
): ClickRipples | null {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null

  const maybeGl = canvas.getContext('webgl', {
    antialias: false,
    alpha: true,
    premultipliedAlpha: true,
  })
  if (!maybeGl) return null
  const gl: WebGLRenderingContext = maybeGl

  const feel: RippleWave & { life: number; shade: number } = { life: 6.5, shade: 8, ...wave }
  const ripples = new Float32Array(maxRipples * 3).fill(-1)
  let cursor = 0

  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentShader(maxRipples))
  const prog = gl.createProgram()
  if (!vs || !fs || !prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  gl.useProgram(prog)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(prog, 'a_pos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  const u: Record<string, WebGLUniformLocation | null> = {}
  for (const name of UNIFORMS) u[name] = gl.getUniformLocation(prog, `u_${name}`)
  gl.uniform1f(u.amplitude, feel.amplitude)
  gl.uniform1f(u.ringSpeed, feel.ringSpeed * TRAVEL)
  gl.uniform1f(u.decay, feel.decay)
  gl.uniform1f(u.wavelength, feel.wavelength)
  gl.uniform1f(u.life, feel.life)
  gl.uniform1f(u.specular, feel.specular)
  gl.uniform1f(u.shade, feel.shade)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)

  let sized = { w: -1, h: -1 }
  function syncSize() {
    const dpr = Math.min(dprCap, window.devicePixelRatio || 1)
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr))
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr))
    if (w !== sized.w || h !== sized.h) {
      sized = { w, h }
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
  }

  // Render only while at least one ripple is alive; clear and stop otherwise.
  let clock = 0
  let last = 0
  let raf = 0
  let lastSpawn = -Infinity
  let destroyed = false

  function frame(now: number) {
    if (destroyed) return
    clock += Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    syncSize()
    gl.clear(gl.COLOR_BUFFER_BIT)
    if (clock - lastSpawn > feel.life) {
      raf = 0 // idle: leave a cleared, transparent canvas and stop the loop
      return
    }
    gl.uniform2f(u.res, canvas.width, canvas.height)
    gl.uniform1f(u.time, clock)
    gl.uniform3fv(u.ripples, ripples)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    raf = requestAnimationFrame(frame)
  }

  function drop(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = (clientX - rect.left) / rect.width
    const ny = (clientY - rect.top) / rect.height
    ripples[cursor * 3] = nx * (canvas.clientWidth / Math.max(1, canvas.clientHeight))
    ripples[cursor * 3 + 1] = 1 - ny
    ripples[cursor * 3 + 2] = clock
    cursor = (cursor + 1) % maxRipples
    lastSpawn = clock
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  return {
    drop,
    destroy() {
      destroyed = true
      cancelAnimationFrame(raf)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(prog)
      // Do not call loseContext() here: React's dev double-mount would reuse this same canvas,
      // and getContext() would hand back the dead context (a grey, broken canvas). The canvas
      // is removed with the intro, which frees the context on its own.
    },
  }
}
