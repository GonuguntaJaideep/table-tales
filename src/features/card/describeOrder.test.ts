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

  it('describes a single plate food', () => {
    expect(describeOrder([line('pizza')])).toBe('A generous helping of pizza.')
  })

  it('uses double, triple and quadruple for plate quantities', () => {
    expect(describeOrder([line('taco', 2)])).toBe('A double helping of taco.')
    expect(describeOrder([line('taco', 3)])).toBe('A triple helping of taco.')
    expect(describeOrder([line('taco', 4)])).toBe('A quadruple helping of taco.')
  })

  it('describes bowls, singular and plural', () => {
    expect(describeOrder([line('ramen')])).toBe('A heaping bowl of ramen.')
    expect(describeOrder([line('ramen', 2)])).toBe('Two heaping bowls of ramen.')
  })

  it('describes each drink style in its own vessel', () => {
    expect(describeOrder([line('coffee')])).toBe('A steaming mug of coffee.')
    expect(describeOrder([line('beer')])).toBe('A frothy pint of beer.')
    expect(describeOrder([line('wine')])).toBe('A generous glass of wine.')
    expect(describeOrder([line('boba')])).toBe('A tall, frosty cup of bubble tea.')
    expect(describeOrder([line('cocktail')])).toBe('A chilled cocktail.')
  })

  it('uses "an" before a vowel sound and pluralises containers', () => {
    expect(describeOrder([line('milk')])).toBe('An ice-cold glass of milk.')
    expect(describeOrder([line('wine', 2)])).toBe('Two generous glasses of wine.')
    expect(describeOrder([line('cocktail', 2)])).toBe('Two chilled cocktails.')
  })

  it('joins two items with "and" and three or more with an Oxford comma', () => {
    expect(describeOrder([line('pizza'), line('ramen')])).toBe('A generous helping of pizza and a heaping bowl of ramen.')
    expect(describeOrder([line('pizza'), line('ramen'), line('coffee')])).toBe(
      'A generous helping of pizza, a heaping bowl of ramen, and a steaming mug of coffee.',
    )
  })

  it('lists foods before bowls before drinks, whatever order they were picked in', () => {
    const sentence = describeOrder([line('coffee'), line('ramen'), line('pizza')])
    expect(sentence).toBe('A generous helping of pizza, a heaping bowl of ramen, and a steaming mug of coffee.')
  })

  it('keeps pick order within the same group', () => {
    expect(describeOrder([line('steak'), line('pizza')])).toContain('steak and a')
    expect(describeOrder([line('pizza'), line('steak')])).toContain('pizza and a')
  })

  it('varies the adjective so repeated kinds of food do not sound the same', () => {
    expect(describeOrder([line('steak'), line('pizza')])).toBe('A generous helping of steak and a towering helping of pizza.')
    expect(describeOrder([line('ramen'), line('curry')])).toBe('A heaping bowl of ramen and an overflowing bowl of curry.')
  })

  it('keeps cycling adjectives without running out, even with many foods', () => {
    const sentence = describeOrder([line('pizza'), line('steak'), line('burger'), line('fish'), line('taco')])
    expect(sentence).not.toContain('undefined')
    expect(sentence.split('helping').length - 1).toBe(5)
  })

  it('skips unknown foods and zero quantities without breaking', () => {
    expect(describeOrder([line('nope'), line('pizza', 0), line('taco')])).toBe('A generous helping of taco.')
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
