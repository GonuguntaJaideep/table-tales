import { describe, expect, it } from 'vitest'
import { centredSquare } from './prepareOwnPhoto'

describe('centredSquare', () => {
  it('crops the sides of a wide photo', () => {
    expect(centredSquare(400, 200)).toEqual({ x: 100, y: 0, side: 200 })
  })
  it('crops the top and bottom of a tall photo', () => {
    expect(centredSquare(200, 500)).toEqual({ x: 0, y: 150, side: 200 })
  })
  it('keeps a square photo whole', () => {
    expect(centredSquare(300, 300)).toEqual({ x: 0, y: 0, side: 300 })
  })
})
