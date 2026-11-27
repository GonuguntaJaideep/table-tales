import { create } from 'zustand'

/** One food or drink placed on the table. The same food can appear many times. */
export type TableItem = {
  id: string
  /** Points at an entry in FOODS. */
  foodId: string
}

type CravingState = {
  items: TableItem[]
  addFood: (foodId: string) => void
  removeItem: (id: string) => void
  clearTable: () => void
}

export const useCravingStore = create<CravingState>((set) => ({
  items: [],
  addFood: (foodId) =>
    set((s) => ({ items: [...s.items, { id: crypto.randomUUID(), foodId }] })),
  removeItem: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
  clearTable: () => set({ items: [] }),
}))
