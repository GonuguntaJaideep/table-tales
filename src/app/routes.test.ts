import { describe, expect, it } from 'vitest'
import { hashFor, parseView, type View } from './routes'

describe('parseView', () => {
  it('shows the landing page for an empty or root address', () => {
    expect(parseView('')).toBe('landing')
    expect(parseView('#')).toBe('landing')
    expect(parseView('#/')).toBe('landing')
  })

  it('finds the choose and card screens', () => {
    expect(parseView('#/choose')).toBe('choose')
    expect(parseView('#/card')).toBe('card')
  })

  it('ignores a trailing slash', () => {
    expect(parseView('#/choose/')).toBe('choose')
  })

  it('falls back to the landing page for unknown addresses', () => {
    expect(parseView('#/nope')).toBe('landing')
    expect(parseView('#/choose/extra')).toBe('landing')
  })
})

describe('hashFor', () => {
  it('round-trips with parseView for every screen', () => {
    for (const view of ['landing', 'choose', 'card'] as View[]) {
      expect(parseView(hashFor(view))).toBe(view)
    }
  })
})
