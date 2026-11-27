export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_FILE_MB = 15

/** Returns a human-readable problem with the file, or null if it is fine. */
export function validateImage(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return `"${file.name}" isn't a JPG, PNG or WebP image.`
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return `"${file.name}" is larger than ${MAX_FILE_MB} MB.`
  }
  return null
}

/** "grilled-salmon_2.JPG" -> "grilled salmon 2" */
export function friendlyName(filename: string): string {
  return filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Food'
}
