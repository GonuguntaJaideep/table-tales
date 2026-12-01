/** Size of the saved photo in pixels (square). Plenty for the card, small enough to store many. */
export const OWN_PHOTO_SIZE = 512

/** How the card's collage should treat an own photo: a round picture filling most of its square. */
export const OWN_PHOTO_SHAPE = { aspect: 1, area: 0.78 }

/** The biggest centred square inside a w × h picture. */
export function centredSquare(width: number, height: number): { x: number; y: number; side: number } {
  const side = Math.min(width, height)
  return { x: Math.round((width - side) / 2), y: Math.round((height - side) / 2), side }
}

/**
 * Turns a photo from the person's device into a round, plated-looking picture:
 * cropped to the centre square, sized down, set in a thin white rim, transparent outside the circle.
 * Drawing it onto a canvas also drops everything hidden in the file (location, camera details).
 * Returns a data URL.
 */
export async function prepareOwnPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('That file is not a picture.')
  // "from-image" applies the camera's rotation, so phone photos aren't sideways.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const size = OWN_PHOTO_SIZE
  const rim = Math.round(size * 0.025)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot prepare pictures.')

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
  bitmap.close()

  // WebP keeps the transparent corners and is small; PNG is the fallback for browsers that can't write WebP.
  const webp = canvas.toDataURL('image/webp', 0.86)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png')
}
