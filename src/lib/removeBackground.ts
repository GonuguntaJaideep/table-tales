/**
 * Cuts the food out of a photo, in the browser. Nothing is uploaded.
 *
 * Uses U²-Net-P ("u2netp", Apache-2.0, 4.5 MB, in public/models) run by ONNX Runtime Web (MIT).
 * It is loaded only when someone adds their own photo, so the rest of the app doesn't pay for it.
 */
import * as ort from 'onnxruntime-web/wasm'

// Vite turns these into hashed files in the build, so the runtime works from any folder.
ort.env.wasm.wasmPaths = {
  wasm: new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', import.meta.url).href,
  mjs: new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', import.meta.url).href,
}
ort.env.wasm.numThreads = 1 // multi-threading needs special server headers that GitHub Pages can't send

const MODEL_URL = `${import.meta.env.BASE_URL}models/u2netp.onnx`
const INPUT = 320
const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]

let session: Promise<ort.InferenceSession> | undefined
const getSession = () => (session ??= ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] }))

/** Squash an image into the 320 × 320 square the model expects, as normalised planar RGB. */
function toTensor(source: CanvasImageSource): ort.Tensor {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = INPUT
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('This browser cannot prepare pictures.')
  ctx.drawImage(source, 0, 0, INPUT, INPUT)
  const { data } = ctx.getImageData(0, 0, INPUT, INPUT)
  const plane = INPUT * INPUT
  const input = new Float32Array(3 * plane)
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) input[c * plane + i] = (data[i * 4 + c] / 255 - MEAN[c]) / STD[c]
  }
  return new ort.Tensor('float32', input, [1, 3, INPUT, INPUT])
}

/** Stretches the model's output to 0..1 and sharpens the edge a little (soft mid-greys become clean edges). */
export function shapeMask(raw: ArrayLike<number>): Float32Array {
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < raw.length; i++) {
    min = Math.min(min, raw[i])
    max = Math.max(max, raw[i])
  }
  const span = max - min || 1
  const out = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) {
    const t = (raw[i] - min) / span
    const u = Math.min(1, Math.max(0, (t - 0.3) / 0.4)) // 0.3 and below is background, 0.7 and above is food
    out[i] = u * u * (3 - 2 * u)
  }
  return out
}

/** Returns a copy of the picture with everything but the main subject made transparent. */
export async function removeBackground(source: ImageBitmap): Promise<HTMLCanvasElement> {
  const model = await getSession()
  const result = await model.run({ [model.inputNames[0]]: toTensor(source) })
  const mask = shapeMask(result[model.outputNames[0]].data as Float32Array)

  // The mask is 320 × 320; scale it up to the photo's size and use it as the transparency.
  const small = document.createElement('canvas')
  small.width = small.height = INPUT
  const sctx = small.getContext('2d')
  if (!sctx) throw new Error('This browser cannot prepare pictures.')
  const maskPixels = sctx.createImageData(INPUT, INPUT)
  for (let i = 0; i < mask.length; i++) maskPixels.data[i * 4 + 3] = Math.round(mask[i] * 255)
  sctx.putImageData(maskPixels, 0, 0)

  const out = document.createElement('canvas')
  out.width = source.width
  out.height = source.height
  const octx = out.getContext('2d')
  if (!octx) throw new Error('This browser cannot prepare pictures.')
  octx.drawImage(source, 0, 0)
  octx.globalCompositeOperation = 'destination-in' // keep the photo only where the mask is opaque
  octx.imageSmoothingQuality = 'high'
  octx.drawImage(small, 0, 0, source.width, source.height)
  return out
}
