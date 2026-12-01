import { create } from 'zustand'
import { deleteOwnPhoto, loadOwnPhotos, saveOwnPhoto } from '../lib/ownPhotos'
import { NOTE_MAX_LENGTH } from '../features/card/cardConfig'
import type { OrderLine } from '../features/plating/buildTable'
import {
  addToOrder,
  decrementInOrder,
  removeFromOrder,
  type OrderResult,
} from '../features/plating/order'

/** The store keeps only what the person decided: their order and their note.
    The table layout and the card sentence are always derived from the order. */
type CravingState = {
  order: OrderLine[]
  /** The optional note shown on the card. */
  note: string
  /** Returns the refusal message when the table can't take another one. */
  addFood: (foodId: string) => OrderResult
  decrementFood: (foodId: string) => void
  removeFood: (foodId: string) => void
  setNote: (note: string) => void
  /** Photos the person took of dishes, as { dishId: dataUrl }. Kept in this browser (IndexedDB), never uploaded. */
  ownPhotos: Record<string, string>
  loadOwnPhotos: () => Promise<void>
  setOwnPhoto: (foodId: string, dataUrl: string) => Promise<void>
  removeOwnPhoto: (foodId: string) => Promise<void>
  /** Starts over: empties the table and the note. */
  clearTable: () => void
}

export const useCravingStore = create<CravingState>((set, get) => ({
  order: [],
  note: '',
  ownPhotos: {},

  addFood: (foodId) => {
    const result = addToOrder(get().order, foodId)
    if (result.ok) set({ order: result.order })
    return result
  },
  decrementFood: (foodId) => set((s) => ({ order: decrementInOrder(s.order, foodId) })),
  removeFood: (foodId) => set((s) => ({ order: removeFromOrder(s.order, foodId) })),
  setNote: (note) => set({ note: note.slice(0, NOTE_MAX_LENGTH) }),
  loadOwnPhotos: async () => set({ ownPhotos: await loadOwnPhotos() }),
  setOwnPhoto: async (foodId, dataUrl) => {
    set((s) => ({ ownPhotos: { ...s.ownPhotos, [foodId]: dataUrl } })) // show it at once, save in the background
    await saveOwnPhoto(foodId, dataUrl).catch(() => undefined)
  },
  removeOwnPhoto: async (foodId) => {
    set((s) => {
      const rest = { ...s.ownPhotos }
      delete rest[foodId]
      return { ownPhotos: rest }
    })
    await deleteOwnPhoto(foodId).catch(() => undefined)
  },
  clearTable: () => set({ order: [], note: '' }),
}))
