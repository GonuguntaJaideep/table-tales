import { describe, expect, it } from 'vitest'
import { layoutCollage, pieceExtent, SCENE, type CollageInput } from './layoutCollage'

/** A mix of shapes like the real library: round plates, a tall drink, a long thin roll. */
const SHAPES: CollageInput[] = [
  { weight: 1, aspect: 1, area: 0.62 },
  { weight: 0.88, aspect: 1.3, area: 0.45 },
  { weight: 0.7, aspect: 0.46, area: 0.33 },
  { weight: 0.88, aspect: 0.2, area: 0.17 },
  { weight: 1, aspect: 1.5, area: 0.4 },
]
const inputsOf = (n: number): CollageInput[] => Array.from({ length: n }, (_, i) => SHAPES[i % SHAPES.length])

describe('layoutCollage', () => {
  it('lays out nothing for no foods', () => {
    expect(layoutCollage([])).toEqual([])
  })

  it('places every food exactly once, for 1 to 16 foods', () => {
    for (let n = 1; n <= 16; n++) {
      const indexes = layoutCollage(inputsOf(n)).map((p) => p.index).sort((a, b) => a - b)
      expect(indexes, `${n} foods`).toEqual(Array.from({ length: n }, (_, i) => i))
    }
  })

  it('keeps every food inside the picture, for 1 to 16 foods', () => {
    for (let n = 1; n <= 16; n++) {
      const inputs = inputsOf(n)
      for (const piece of layoutCollage(inputs)) {
        const e = pieceExtent(piece, inputs[piece.index].aspect)
        expect(piece.cx - e.x, `${n} foods`).toBeGreaterThanOrEqual(-0.5)
        expect(piece.cx + e.x, `${n} foods`).toBeLessThanOrEqual(SCENE.width + 0.5)
        expect(piece.cy - e.y, `${n} foods`).toBeGreaterThanOrEqual(-0.5)
        expect(piece.cy + e.y, `${n} foods`).toBeLessThanOrEqual(SCENE.height + 0.5)
      }
    }
  })

  it('keeps every food a readable size, for 1 to 16 foods', () => {
    for (let n = 1; n <= 16; n++)
      for (const piece of layoutCollage(inputsOf(n))) expect(piece.size, `${n} foods`).toBeGreaterThanOrEqual(110)
  })

  it('never lets a food grow absurdly large when it is alone', () => {
    expect(layoutCollage(inputsOf(1))[0].size).toBeLessThanOrEqual(500.5)
  })

  it('only tilts a little, and never tilts a lone food', () => {
    expect(layoutCollage(inputsOf(1))[0].rotation).toBe(0)
    for (const piece of layoutCollage(inputsOf(8))) expect(Math.abs(piece.rotation)).toBeLessThanOrEqual(14)
  })

  it('draws big foods first so small ones sit in front', () => {
    const pieces = layoutCollage(inputsOf(5))
    for (let i = 1; i < pieces.length; i++) expect(pieces[i].size).toBeLessThanOrEqual(pieces[i - 1].size + 1e-9)
  })

  it('gives the same collage for the same order every time', () => {
    expect(layoutCollage(inputsOf(6))).toEqual(layoutCollage(inputsOf(6)))
  })

  it('lets foods overlap only a little: no food hides most of another', () => {
    for (let n = 2; n <= 10; n++) {
      const inputs = inputsOf(n)
      const pieces = layoutCollage(inputs)
      for (let i = 0; i < pieces.length; i++)
        for (let j = i + 1; j < pieces.length; j++) {
          const a = pieces[i]
          const b = pieces[j]
          const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy)
          // Centres stay at least a third of the smaller food's size apart, so neither is buried.
          expect(dist, `${n} foods: ${i} vs ${j}`).toBeGreaterThan(Math.min(a.size, b.size) * 0.33)
        }
    }
  })
})
