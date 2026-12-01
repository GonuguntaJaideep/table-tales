import { describe, expect, it } from 'vitest'
import { FOODS } from '../library/foods'
import type { OrderLine } from '../plating/buildTable'
import { PLATING } from '../plating/config'
import { describeOrder } from './describeOrder'

const line = (foodId: string, quantity = 1): OrderLine => ({ foodId, quantity })

describe('describeOrder', () => {
  it('returns an empty string for an empty order', () => {
    expect(describeOrder([])).toBe('')
  })

  it('names a single food', () => {
    expect(describeOrder([line('pizza')])).toBe('Pizza.')
  })

  it('uses double, triple and quadruple for quantities', () => {
    expect(describeOrder([line('taco', 2)])).toBe('A double helping of taco.')
    expect(describeOrder([line('taco', 3)])).toBe('A triple helping of taco.')
    expect(describeOrder([line('taco', 4)])).toBe('A quadruple helping of taco.')
  })

  it('joins two items with "and" and three or more with an Oxford comma', () => {
    expect(describeOrder([line('pizza'), line('ramen')])).toBe('Pizza and ramen.')
    expect(describeOrder([line('pizza'), line('ramen'), line('coffee')])).toBe('Pizza, ramen, and coffee.')
  })

  it('keeps the order the foods were picked in', () => {
    expect(describeOrder([line('coffee'), line('ramen'), line('pizza')])).toBe('Coffee, ramen, and pizza.')
  })

  it('skips unknown foods and zero quantities without breaking', () => {
    expect(describeOrder([line('nope'), line('pizza', 0), line('taco')])).toBe('Taco.')
    expect(describeOrder([line('nope')])).toBe('')
  })

  it('always ends with a full stop and never contains "undefined", for every food and quantity', () => {
    for (const food of FOODS) {
      for (let q = 1; q <= PLATING.maxQuantityPerFood; q++) {
        const sentence = describeOrder([line(food.id, q)])
        expect(sentence, `${food.id} x${q}`).toMatch(/^[A-Z].*\.$/)
        expect(sentence, `${food.id} x${q}`).not.toContain('undefined')
      }
    }
  })
})
