import { describe, expect, it } from 'vitest'
import type { OrderLine } from './buildTable'
import { PLATING } from './config'
import { addToOrder, decrementInOrder, removeFromOrder } from './order'

/** Adds foods one by one and returns the final order, failing if any is refused. */
function addAll(...foodIds: string[]): OrderLine[] {
  let order: OrderLine[] = []
  for (const id of foodIds) {
    const result = addToOrder(order, id)
    if (!result.ok) throw new Error(`Unexpected refusal for ${id}: ${result.message}`)
    order = result.order
  }
  return order
}

describe('addToOrder', () => {
  it('creates a line with quantity 1 for a new food', () => {
    const result = addToOrder([], 'taco')
    expect(result).toEqual({ ok: true, order: [{ foodId: 'taco', quantity: 1 }] })
  })

  it('raises the quantity instead of adding a duplicate line', () => {
    const order = addAll('taco', 'taco')
    expect(order).toEqual([{ foodId: 'taco', quantity: 2 }])
  })

  it('does not change the original order array', () => {
    const original: OrderLine[] = [{ foodId: 'taco', quantity: 1 }]
    addToOrder(original, 'taco')
    expect(original).toEqual([{ foodId: 'taco', quantity: 1 }])
  })

  it('refuses a food beyond the maximum quantity, with a clear message', () => {
    const order = addAll(...Array(PLATING.maxQuantityPerFood).fill('cookie'))
    const result = addToOrder(order, 'cookie')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('max-quantity')
      expect(result.message).toContain(String(PLATING.maxQuantityPerFood))
    }
  })

  it('refuses a plate food when the plates are full, naming the limit', () => {
    const order = addAll('pizza', 'steak', 'burger') // 3 hearty foods = 3 plates
    const result = addToOrder(order, 'fish')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('too-many-plates')
      expect(result.message).toContain(String(PLATING.maxPlates))
    }
  })

  it('still accepts a small food that fits into room left on a plate', () => {
    const order = addAll('pizza', 'steak', 'burger') // each plate has 1 portion free
    expect(addToOrder(order, 'cookie').ok).toBe(true)
  })

  it('refuses a fourth bowl and a fifth drink', () => {
    const bowls = addAll('ramen', 'ramen', 'ramen')
    expect(addToOrder(bowls, 'curry')).toMatchObject({ ok: false, reason: 'too-many-bowls' })

    const drinks = addAll('coffee', 'coffee', 'coffee', 'coffee')
    expect(addToOrder(drinks, 'wine')).toMatchObject({ ok: false, reason: 'too-many-drinks' })
  })

  it('leaves the order unchanged when refusing (caller keeps the old one)', () => {
    const order = addAll('ramen', 'ramen', 'ramen')
    const result = addToOrder(order, 'curry')
    expect(result.ok).toBe(false)
    expect(order).toHaveLength(1) // untouched
  })

  it('refuses a food that is not in the library', () => {
    expect(addToOrder([], 'dragon-fruit-soup')).toMatchObject({ ok: false, reason: 'unknown-food' })
  })
})

describe('decrementInOrder and removeFromOrder', () => {
  it('lowers the quantity by one', () => {
    const order = addAll('taco', 'taco', 'taco')
    expect(decrementInOrder(order, 'taco')).toEqual([{ foodId: 'taco', quantity: 2 }])
  })

  it('removes the line when the quantity reaches zero', () => {
    const order = addAll('taco', 'ramen')
    expect(decrementInOrder(order, 'taco')).toEqual([{ foodId: 'ramen', quantity: 1 }])
  })

  it('ignores a food that is not in the order', () => {
    const order = addAll('taco')
    expect(decrementInOrder(order, 'ramen')).toEqual(order)
    expect(removeFromOrder(order, 'ramen')).toEqual(order)
  })

  it('removes a whole food at once, whatever the quantity', () => {
    const order = addAll('taco', 'taco', 'ramen')
    expect(removeFromOrder(order, 'taco')).toEqual([{ foodId: 'ramen', quantity: 1 }])
  })

  it('makes room again after removing something from a full table', () => {
    const full = addAll('ramen', 'ramen', 'ramen')
    const room = decrementInOrder(full, 'ramen')
    expect(addToOrder(room, 'curry').ok).toBe(true)
  })
})
