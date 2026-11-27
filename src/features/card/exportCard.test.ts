import { describe, expect, it } from 'vitest'
import { EXPORT_WIDTH, pixelRatioFor } from './exportCard'

describe('pixelRatioFor', () => {
  it('scales the on-screen card up to the export width', () => {
    expect(pixelRatioFor(540) * 540).toBeCloseTo(EXPORT_WIDTH)
    expect(pixelRatioFor(343) * 343).toBeCloseTo(EXPORT_WIDTH)
  })

  it('shrinks a card that is wider than the export', () => {
    expect(pixelRatioFor(2160)).toBeCloseTo(0.5)
  })

  it('falls back to 1 when the card has no width yet', () => {
    expect(pixelRatioFor(0)).toBe(1)
  })
})
