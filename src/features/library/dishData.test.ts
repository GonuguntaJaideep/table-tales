import { describe, expect, it } from 'vitest'
import { ALLERGENS, DISH_DATA } from './dishData'
import { FOODS, FOODS_BY_ID } from './foods'

const words = (text: string) => text.toLowerCase().match(/[a-z]+/g)?.filter((w) => w.length > 2) ?? []

describe('dish data', () => {
  it('has data for every food and none for foods that do not exist', () => {
    expect(Object.keys(DISH_DATA).sort()).toEqual(FOODS.map((f) => f.id).sort())
  })

  it('keeps titles to 20 characters and subtitles to 28', () => {
    for (const f of FOODS) {
      expect(f.name.length, `${f.id} title`).toBeLessThanOrEqual(20)
      expect(f.subtitle.length, `${f.id} subtitle`).toBeGreaterThan(0)
      expect(f.subtitle.length, `${f.id} subtitle`).toBeLessThanOrEqual(28)
    }
  })

  it('never repeats a title word in the subtitle', () => {
    for (const f of FOODS) {
      const title = new Set(words(f.name))
      expect(words(f.subtitle).filter((w) => title.has(w)), f.id).toEqual([])
    }
  })

  it('only uses allergens from the approved list, without repeats', () => {
    for (const f of FOODS) {
      expect(new Set(f.allergens).size, f.id).toBe(f.allergens.length)
      for (const a of f.allergens) expect(ALLERGENS, f.id).toContain(a)
    }
  })

  it('keeps the diet mark honest about the allergens', () => {
    for (const f of FOODS) {
      if (f.diet === 'vegan') for (const a of ['milk', 'egg', 'fish', 'shellfish'] as const) expect(f.allergens, `${f.id} vegan`).not.toContain(a)
      if (f.diet === 'veg') for (const a of ['egg', 'fish', 'shellfish'] as const) expect(f.allergens, `${f.id} veg`).not.toContain(a)
      if (f.diet === 'egg') expect(f.allergens, `${f.id} egg`).toContain('egg')
    }
  })

  it('points best-with only at dishes that exist, never at itself, with a reason', () => {
    for (const f of FOODS) {
      for (const pair of f.bestWith ?? []) {
        expect(FOODS_BY_ID[pair.id], `${f.id} -> ${pair.id}`).toBeDefined()
        expect(pair.id, f.id).not.toBe(f.id)
        expect(pair.why.length, `${f.id} -> ${pair.id}`).toBeGreaterThan(0)
      }
    }
  })
})
