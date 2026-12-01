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

  it('refuses a dish once the card is full, naming the limit', () => {
    const order = addAll('taco', 'taco', 'taco', 'taco', 'cookie', 'cookie', 'cookie', 'cookie', 'ramen', 'ramen', 'ramen', 'ramen')
    const result = addToOrder(order, 'coffee')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('too-many-items')
      expect(result.message).toContain(String(PLATING.maxItems))
    }
  })

  it('leaves the order unchanged when refusing (caller keeps the old one)', () => {
    const order = addAll('taco', 'taco', 'taco', 'taco', 'cookie', 'cookie', 'cookie', 'cookie', 'ramen', 'ramen', 'ramen', 'ramen')
    const result = addToOrder(order, 'coffee')
    expect(result.ok).toBe(false)
    expect(order).toHaveLength(3) // untouched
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
    const full = addAll('taco', 'taco', 'taco', 'taco', 'cookie', 'cookie', 'cookie', 'cookie', 'ramen', 'ramen', 'ramen', 'ramen')
    const room = decrementInOrder(full, 'ramen')
    expect(addToOrder(room, 'coffee').ok).toBe(true)
  })
})
