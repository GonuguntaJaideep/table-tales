import { create } from 'zustand'
import { friendlyName, validateImage } from '../lib/images'

/** One uploaded food photo. Milestone 3 will add a cut-out version of it. */
export type Ingredient = {
  id: string
  name: string
  /** Object URL pointing at the original photo, held in browser memory. */
  originalUrl: string
}

type MealState = {
  ingredients: Ingredient[]
  /** Messages about rejected files, shown in the tray. */
  errors: string[]
  addFiles: (files: File[]) => void
  removeIngredient: (id: string) => void
  clearErrors: () => void
}

export const useMealStore = create<MealState>((set) => ({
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
        originalUrl: URL.createObjectURL(file),
      })
    }

    set((s) => ({ ingredients: [...s.ingredients, ...added], errors }))
  },

  removeIngredient: (id) =>
    set((s) => {
      const gone = s.ingredients.find((i) => i.id === id)
      // Free the memory the browser holds for this photo.
      if (gone) URL.revokeObjectURL(gone.originalUrl)
      return { ingredients: s.ingredients.filter((i) => i.id !== id) }
    }),

  clearErrors: () => set({ errors: [] }),
}))
