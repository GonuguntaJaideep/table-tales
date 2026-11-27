import { toBlob } from 'html-to-image'

/** Width of the saved image in pixels. 1080 x 1350 is the standard portrait size for social apps. */
export const EXPORT_WIDTH = 1080

export const EXPORT_FILENAME = 'my-craving.png'

/** How much to scale the on-screen card so the saved image is EXPORT_WIDTH wide. */
export function pixelRatioFor(cardWidthOnScreen: number): number {
  return cardWidthOnScreen > 0 ? EXPORT_WIDTH / cardWidthOnScreen : 1
}

/**
 * Takes a picture of the card element and returns it as a PNG file.
 * The caller should make sure the card is still (no animations running) first.
 */
export async function cardToPng(card: HTMLElement): Promise<File> {
  // Wait until the web fonts have loaded, or the picture could use a fallback font.
  await document.fonts.ready

  const blob = await toBlob(card, {
    pixelRatio: pixelRatioFor(card.offsetWidth),
    cacheBust: true,
  })
  if (!blob) throw new Error('The card could not be turned into an image.')
  return new File([blob], EXPORT_FILENAME, { type: 'image/png' })
}

/** Saves a file to the person's device through the browser's normal download. */
export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  // Give the browser a moment to start the download before freeing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** True when this browser can open the system share sheet with a picture attached. */
export function canShareFile(file: File): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/** Opens the system share sheet. Returns false if the person closed it without sharing. */
export async function shareFile(file: File, title: string): Promise<boolean> {
  try {
    await navigator.share({ files: [file], title })
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return false
    throw error
  }
}
