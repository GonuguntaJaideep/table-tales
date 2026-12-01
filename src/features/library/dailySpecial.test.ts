import { describe, expect, it } from 'vitest'
import { dailyPicks, dateKey } from './dailySpecial'

const day = (offset: number) => new Date(2026, 11, 1 + offset, 15, 30)

describe('dailyPicks', () => {
  it('formats the date in local time', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })

  it('gives the same three foods all day, whatever the time', () => {
    const morning = dailyPicks(new Date(2026, 11, 1, 6, 0))
    const night = dailyPicks(new Date(2026, 11, 1, 23, 50))
    expect(night).toEqual(morning)
  })

  it('always returns three different foods, all with photos', () => {
    for (let i = 0; i < 120; i++) {
      const { special, others } = dailyPicks(day(i))
      const ids = [special.id, others[0].id, others[1].id]
      expect(new Set(ids).size, `day ${i}`).toBe(3)
      for (const food of [special, ...others]) expect(food.art.kind, `day ${i}: ${food.id}`).toBe('image')
    }
  })

  it('never repeats the special two days in a row', () => {
    for (let i = 0; i < 200; i++) expect(dailyPicks(day(i)).special.id, `day ${i}`).not.toBe(dailyPicks(day(i - 1)).special.id)
  })

  it('varies from day to day', () => {
    const specials = new Set(Array.from({ length: 30 }, (_, i) => dailyPicks(day(i)).special.id))
    expect(specials.size).toBeGreaterThan(10)
  })
})
