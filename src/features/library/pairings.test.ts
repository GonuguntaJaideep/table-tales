import { describe, expect, it } from 'vitest'
import { suggestPairings } from './pairings'

describe('suggestPairings', () => {
  it('suggests nothing for an empty order', () => {
    expect(suggestPairings([])).toEqual([])
  })

  it('suggests what the picked dish lists, with the reason', () => {
    const ids = suggestPairings(['pizza']).map((s) => s.food.id)
    expect(ids).toContain('cola')
    expect(suggestPairings(['pizza']).find((s) => s.food.id === 'cola')?.why).toBeTruthy()
  })

  it('works both ways: cola lists pizza, so picking pizza suggests cola, and picking cola suggests pizza', () => {
    expect(suggestPairings(['cola']).map((s) => s.food.id)).toContain('pizza')
  })

  it('never suggests something already picked, and respects the maximum', () => {
    const result = suggestPairings(['pizza', 'cola'], 2)
    expect(result.length).toBeLessThanOrEqual(2)
    expect(result.map((s) => s.food.id)).not.toContain('pizza')
    expect(result.map((s) => s.food.id)).not.toContain('cola')
  })

  it('ranks a dish that two picks agree on first', () => {
    // wine is listed by both spaghetti and steak.
    expect(suggestPairings(['spaghetti', 'steak'])[0].food.id).toBe('wine')
  })
})
