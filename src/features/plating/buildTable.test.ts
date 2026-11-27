import { describe, expect, it } from 'vitest'
import { FOODS } from '../library/foods'
import { buildTable, type OrderLine } from './buildTable'
import { PLATING } from './config'

// Foods used below: pizza and steak are hearty (2 portions); fries, taco and cookie are
// normal (1). Ramen is a bowl food. Coffee (mug) and wine (wine glass) are drinks.
const line = (foodId: string, quantity = 1): OrderLine => ({ foodId, quantity })

describe('buildTable: empty and single items', () => {
  it('returns an empty table with no problems for an empty order', () => {
    expect(buildTable([])).toEqual({ plates: [], bowls: [], drinks: [], problems: [] })
  })

  it('puts a single plate food on one plate', () => {
    const t = buildTable([line('taco')])
    expect(t.plates).toHaveLength(1)
    expect(t.plates[0].servings).toEqual([{ foodId: 'taco', count: 1 }])
    expect(t.bowls).toHaveLength(0)
    expect(t.drinks).toHaveLength(0)
  })
})

describe('buildTable: plates', () => {
  it('lets a hearty food and a normal food share a plate (2 + 1 = 3)', () => {
    const t = buildTable([line('pizza'), line('fries')])
    expect(t.plates).toHaveLength(1)
    expect(t.plates[0].usedPortions).toBe(3)
  })

  it('gives two hearty foods their own plates (2 + 2 > 3)', () => {
    const t = buildTable([line('pizza'), line('steak')])
    expect(t.plates).toHaveLength(2)
  })

  it('groups a quantity of one food as a single serving with a count', () => {
    const t = buildTable([line('taco', 2)])
    expect(t.plates).toHaveLength(1)
    expect(t.plates[0].servings).toEqual([{ foodId: 'taco', count: 2 }])
  })

  it('starts a second plate when portions run past the capacity', () => {
    const t = buildTable([line('taco', PLATING.plateCapacity + 1)])
    expect(t.plates).toHaveLength(2)
    expect(t.plates[0].usedPortions).toBe(PLATING.plateCapacity)
    expect(t.plates[1].usedPortions).toBe(1)
  })

  it('fills plates in the order foods were added', () => {
    const a = buildTable([line('pizza'), line('steak'), line('cookie')])
    const b = buildTable([line('steak'), line('pizza'), line('cookie')])
    expect(a.plates.map((p) => p.servings.map((s) => s.foodId))).toEqual([['pizza'], ['steak', 'cookie']])
    expect(b.plates.map((p) => p.servings.map((s) => s.foodId))).toEqual([['steak'], ['pizza', 'cookie']])
  })

  it('re-flows with no gaps when a food is removed', () => {
    const before = buildTable([line('pizza'), line('steak'), line('cookie')])
    const after = buildTable([line('steak'), line('cookie')]) // pizza removed
    expect(before.plates).toHaveLength(2)
    expect(after.plates).toHaveLength(1)
    expect(after.plates[0].usedPortions).toBe(3)
  })
})

describe('buildTable: bowls and drinks', () => {
  it('gives every bowl food its own bowl, one per quantity', () => {
    const t = buildTable([line('ramen', 2), line('curry')])
    expect(t.bowls.map((b) => b.foodId)).toEqual(['ramen', 'ramen', 'curry'])
    expect(t.plates).toHaveLength(0)
  })

  it('gives every drink its own vessel in the right style', () => {
    const t = buildTable([line('coffee', 2), line('wine')])
    expect(t.drinks.map((d) => d.style)).toEqual(['mug', 'mug', 'wine'])
  })

  it('handles a table with only drinks (no plates or bowls)', () => {
    const t = buildTable([line('coffee')])
    expect(t.plates).toHaveLength(0)
    expect(t.bowls).toHaveLength(0)
    expect(t.drinks).toHaveLength(1)
  })

  it('handles a mix of all three vessel types', () => {
    const t = buildTable([line('pizza'), line('ramen'), line('wine')])
    expect([t.plates.length, t.bowls.length, t.drinks.length]).toEqual([1, 1, 1])
  })
})

describe('buildTable: limits and bad data', () => {
  it('reports too many plates but still returns the layout', () => {
    const t = buildTable([line('pizza'), line('steak'), line('burger'), line('fish')])
    expect(t.plates).toHaveLength(PLATING.maxPlates + 1)
    expect(t.problems).toEqual([{ kind: 'too-many-plates', limit: PLATING.maxPlates }])
  })

  it('reports too many bowls', () => {
    const t = buildTable([line('ramen', PLATING.maxBowls + 1)])
    expect(t.problems).toEqual([{ kind: 'too-many-bowls', limit: PLATING.maxBowls }])
  })

  it('reports too many drinks', () => {
    const t = buildTable([line('coffee', PLATING.maxDrinks + 1)])
    expect(t.problems).toEqual([{ kind: 'too-many-drinks', limit: PLATING.maxDrinks }])
  })

  it('reports no problem exactly at the limits', () => {
    const t = buildTable([line('pizza'), line('steak'), line('burger'), line('ramen', 3), line('coffee', 4)])
    expect(t.problems).toEqual([])
  })

  it('reports an unknown food but still builds the rest', () => {
    const t = buildTable([line('not-a-food'), line('taco')])
    expect(t.problems).toEqual([{ kind: 'unknown-food', foodId: 'not-a-food' }])
    expect(t.plates).toHaveLength(1)
  })
})

describe('food library data', () => {
  it('has unique ids', () => {
    const ids = FOODS.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every drink a drink style and every drink the Drinks category', () => {
    for (const f of FOODS.filter((f) => f.vessel === 'drink')) {
      expect(f.vessel === 'drink' && f.drinkStyle).toBeTruthy()
      expect(f.category).toBe('Drinks')
    }
  })

  it('has art for every food', () => {
    for (const f of FOODS) {
      const hasArt = f.art.kind === 'emoji' ? f.art.emoji.length > 0 : f.art.src.length > 0
      expect(hasArt, f.id).toBe(true)
    }
  })
})
