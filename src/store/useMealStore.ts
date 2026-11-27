import { create } from 'zustand'
import { cutout } from '../features/cutout/cutout'
import { friendlyName, validateImage } from '../lib/images'

/** One uploaded food photo and the state of its background removal. */
export type Ingredient = {
  id: string
  name: string
  /** Kept so a failed cut-out can be retried. */
  file: File
  /** Object URL pointing at the original photo, held in browser memory. */
  originalUrl: string
  status: 'queued' | 'processing' | 'ready' | 'error'
  /** 0 to 1 while processing. */
  progress: number
  /** Object URL of the transparent PNG once status is 'ready'. */
  cutoutUrl?: string
}

type MealState = {
  ingredients: Ingredient[]
  /** Messages about rejected files, shown in the tray. */
  errors: string[]
  addFiles: (files: File[]) => void
  retry: (id: string) => void
  removeIngredient: (id: string) => void
}

export const useMealStore = create<MealState>((set, get) => {
  const update = (id: string, patch: Partial<Ingredient>) =>
    set((s) => ({ ingredients: s.ingredients.map((i) => (i.id === id ? { ...i, ...patch } : i)) }))

  // The AI model is heavy, so photos are processed one at a time.
  let queue: Promise<void> = Promise.resolve()

  function enqueue(id: string) {
    update(id, { status: 'queued', progress: 0 })
    queue = queue.then(async () => {
      const item = get().ingredients.find((i) => i.id === id)
      if (!item) return // removed while waiting in the queue

      update(id, { status: 'processing' })
      try {
        const blob = await cutout(item.file, (progress) => update(id, { progress }))
        if (!get().ingredients.some((i) => i.id === id)) return // removed mid-processing
        update(id, { status: 'ready', progress: 1, cutoutUrl: URL.createObjectURL(blob) })
      } catch (error) {
        console.error('Background removal failed', error)
        update(id, { status: 'error' })
      }
    })
  }

  return {
    ingredients: [],
    errors: [],

    addFiles: (files) => {
      const added: Ingredient[] = []
      const errors: string[] = []

      for (const file of files) {
        const problem = validateImage(file)
        if (problem) {
          errors.push(problem)
          continue
        }
        added.push({
          id: crypto.randomUUID(),
          name: friendlyName(file.name),
          file,
          originalUrl: URL.createObjectURL(file),
          status: 'queued',
          progress: 0,
        })
      }

      set((s) => ({ ingredients: [...s.ingredients, ...added], errors }))
      added.forEach((item) => enqueue(item.id))
    },

    retry: (id) => enqueue(id),

    removeIngredient: (id) =>
      set((s) => {
        const gone = s.ingredients.find((i) => i.id === id)
        // Free the memory the browser holds for these images.
        if (gone) {
          URL.revokeObjectURL(gone.originalUrl)
          if (gone.cutoutUrl) URL.revokeObjectURL(gone.cutoutUrl)
        }
        return { ingredients: s.ingredients.filter((i) => i.id !== id) }
      }),
  }
})
