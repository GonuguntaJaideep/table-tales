import { create } from 'zustand'
import type { OrderLine } from '../features/plating/buildTable'
import {
  addToOrder,
  decrementInOrder,
  removeFromOrder,
  type OrderResult,
} from '../features/plating/order'

/** The store only keeps the order. The table layout is always derived from it
    with buildTable(), never stored, so the two can't disagree. */
type CravingState = {
  order: OrderLine[]
  /** Returns the refusal message when the table can't take another one. */
  addFood: (foodId: string) => OrderResult
  decrementFood: (foodId: string) => void
  removeFood: (foodId: string) => void
  clearTable: () => void
}

export const useCravingStore = create<CravingState>((set, get) => ({
  order: [],

  addFood: (foodId) => {
    const result = addToOrder(get().order, foodId)
    if (result.ok) set({ order: result.order })
    return result
  },
  decrementFood: (foodId) => set((s) => ({ order: decrementInOrder(s.order, foodId) })),
  removeFood: (foodId) => set((s) => ({ order: removeFromOrder(s.order, foodId) })),
  clearTable: () => set({ order: [] }),
}))
