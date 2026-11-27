/**
 * The ONLY file that knows how backgrounds are removed.
 * Everything else calls cutout(file) and gets a transparent PNG back, so the
 * underlying library or model can be swapped without touching the rest of the app.
 *
 * Note: @imgly/background-removal is licensed AGPL-3.0. Its AI model files are
 * downloaded once from imgly's CDN and cached by the browser; the photos
 * themselves never leave the user's device.
 */

/** progress is a number from 0 to 1. */
export async function cutout(file: File, onProgress?: (progress: number) => void): Promise<Blob> {
  // Loaded on demand so the heavy library is not part of the initial page load.
  const { removeBackground } = await import('@imgly/background-removal')

  return removeBackground(file, {
    model: 'isnet_fp16',
    output: { format: 'image/png' },
    progress: (_key, current, total) => {
      if (total > 0) onProgress?.(Math.min(current / total, 1))
    },
  })
}
