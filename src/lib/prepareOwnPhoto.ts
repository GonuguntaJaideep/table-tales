/** Size of the saved photo in pixels (square). Plenty for the card, small enough to store many. */
export const OWN_PHOTO_SIZE = 512

/** What the card's collage needs to know to size a picture: its shape, and how much of its square it fills. */
export type PhotoShape = { aspect: number; area: number }

/** A round photo fills most of its square. */
export const OWN_PHOTO_SHAPE: PhotoShape = { aspect: 1, area: 0.78 }

/** A prepared photo: the picture itself (a data URL) and its measured shape. */
export type OwnPhoto = PhotoShape & { src: string }

/** The biggest centred square inside a w × h picture. */
export function centredSquare(width: number, height: number): { x: number; y: number; side: number } {
  const side = Math.min(width, height)
  return { x: Math.round((width - side) / 2), y: Math.round((height - side) / 2), side }
}

/** Finds the box around everything that is not see-through, and how many pixels that is. Null when nothing is. */
export function measureAlpha(rgba: Uint8ClampedArray, width: number, height: number, threshold = 40) {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  let covered = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] <= threshold) continue
      covered++
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (covered === 0) return null
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, covered }
}

function newCanvas(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('This browser cannot prepare pictures.')
  return { canvas, ctx }
}

/** WebP keeps transparency and is small; PNG is the fallback for browsers that can't write WebP. */
function encode(canvas: HTMLCanvasElement): string {
  const webp = canvas.toDataURL('image/webp', 0.86)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png')
}

/** A round, plated-looking picture: centre square, thin white rim, transparent outside the circle. */
function roundCrop(bitmap: ImageBitmap): OwnPhoto {
  const size = OWN_PHOTO_SIZE
  const rim = Math.round(size * 0.025)
  const { canvas, ctx } = newCanvas(size)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.save()
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2 - rim, 0, Math.PI * 2)
  ctx.clip()
  const { x, y, side } = centredSquare(bitmap.width, bitmap.height)
  ctx.drawImage(bitmap, x, y, side, side, 0, 0, size, size)
  ctx.restore()
  return { src: encode(canvas), ...OWN_PHOTO_SHAPE }
}

/** The food alone: background removed, trimmed to the food, centred in a square like the library photos. */
async function cutOut(bitmap: ImageBitmap): Promise<OwnPhoto> {
  const { removeBackground } = await import('./removeBackground') // loaded only now: it is large
  const cut = await removeBackground(bitmap)

  // Measure on a smaller copy: much faster, and plenty accurate for a bounding box.
  const probeSize = 256
  const probe = newCanvas(probeSize)
  probe.ctx.drawImage(cut, 0, 0, probeSize, probeSize)
  const box = measureAlpha(probe.ctx.getImageData(0, 0, probeSize, probeSize).data, probeSize, probeSize)
  if (!box || box.covered < probeSize * probeSize * 0.02) throw new Error('No food found in the picture.')

  const scaleX = cut.width / probeSize
  const scaleY = cut.height / probeSize
  const sx = box.x * scaleX
  const sy = box.y * scaleY
  const sw = box.w * scaleX
  const sh = box.h * scaleY
  const size = OWN_PHOTO_SIZE
  const fit = (size * 0.92) / Math.max(sw, sh)
  const out = newCanvas(size)
  out.ctx.imageSmoothingQuality = 'high'
  out.ctx.drawImage(cut, sx, sy, sw, sh, (size - sw * fit) / 2, (size - sh * fit) / 2, sw * fit, sh * fit)

  const final = measureAlpha(out.ctx.getImageData(0, 0, size, size).data, size, size, 24)
  if (!final) throw new Error('No food found in the picture.')
  return {
    src: encode(out.canvas),
    aspect: Math.round((final.w / final.h) * 1000) / 1000,
    area: Math.round((final.covered / (size * size)) * 1000) / 1000,
  }
}

/**
 * Turns a photo from the person's device into something the card can draw.
 * With `removeBg` the food is cut out (like the library photos); if that fails for any reason,
 * or isn't wanted, it becomes a round plated-looking photo instead. `cutOut` in the answer says which.
 * Drawing onto a canvas also drops everything hidden in the file (location, camera details).
 */
export async function prepareOwnPhoto(file: File, removeBg = true): Promise<OwnPhoto & { cutOut: boolean }> {
  if (!file.type.startsWith('image/')) throw new Error('That file is not a picture.')
  // "from-image" applies the camera's rotation, so phone photos aren't sideways.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    if (removeBg) {
      try {
        return { ...(await cutOut(bitmap)), cutOut: true }
      } catch (error) {
        console.warn('Background removal did not work, using a round photo instead.', error)
      }
    }
    return { ...roundCrop(bitmap), cutOut: false }
  } finally {
    bitmap.close()
  }
}
