import { describe, expect, it } from 'vitest'
import { FOODS, FOODS_BY_ID } from '../library/foods'
import { vesselLabel } from './labels'

describe('vesselLabel', () => {
  it('describes plates, bowls and each drink style', () => {
    expect(vesselLabel(FOODS_BY_ID.pizza)).toBe('On a plate')
    expect(vesselLabel(FOODS_BY_ID.ramen)).toBe('In a bowl')
    expect(vesselLabel(FOODS_BY_ID.coffee)).toBe('In a mug')
    expect(vesselLabel(FOODS_BY_ID.wine)).toBe('In a wine glass')
  })

  it('never produces "undefined" for any food in the library', () => {
    for (const food of FOODS) expect(vesselLabel(food), food.id).not.toContain('undefined')
  })
})
