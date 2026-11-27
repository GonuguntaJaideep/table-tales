import { describe, expect, it } from 'vitest'
import type { Table } from '../plating/buildTable'
import { PLATING } from '../plating/config'
import { layoutScene, SCENE, type Placed, type Utensil } from './layoutScene'

/** A table with the given numbers of plates, bowls and drinks (contents don't matter for layout). */
function tableOf(plates: number, bowls: number, drinks: number): Table {
  return {
    plates: Array.from({ length: plates }, () => ({ servings: [{ foodId: 'taco', count: 1 }], usedPortions: 1 })),
    bowls: Array.from({ length: bowls }, () => ({ foodId: 'ramen' })),
    drinks: Array.from({ length: drinks }, () => ({ foodId: 'coffee', style: 'mug' as const })),
    problems: [],
  }
}

/** Every table the app is allowed to produce, except the empty one. */
function everyAllowedTable() {
  const tables: { name: string; table: Table }[] = []
  for (let p = 0; p <= PLATING.maxPlates; p++)
    for (let b = 0; b <= PLATING.maxBowls; b++)
      for (let d = 0; d <= PLATING.maxDrinks; d++)
        if (p + b + d > 0) tables.push({ name: `${p} plates, ${b} bowls, ${d} drinks`, table: tableOf(p, b, d) })
  return tables
}

const circlesOf = (layout: ReturnType<typeof layoutScene>): Placed<unknown>[] => [
  ...layout.plates,
  ...layout.bowls,
  ...layout.drinks,
]

/** Distance from a circle's centre to the nearest point of a utensil's rectangle. */
function distanceToUtensil(c: Placed<unknown>, u: Utensil): number {
  const dx = Math.max(Math.abs(c.cx - u.cx) - u.w / 2, 0)
  const dy = Math.max(Math.abs(c.cy - u.cy) - u.h / 2, 0)
  return Math.hypot(dx, dy)
}

describe('layoutScene', () => {
  it('lays out nothing for an empty table', () => {
    expect(layoutScene(tableOf(0, 0, 0))).toEqual({ plates: [], bowls: [], drinks: [], utensils: [] })
  })

  it('keeps every dish and utensil inside the table, for every allowed combination', () => {
    for (const { name, table } of everyAllowedTable()) {
      const layout = layoutScene(table)
      for (const c of circlesOf(layout)) {
        expect(c.cx - c.d / 2, name).toBeGreaterThanOrEqual(0)
        expect(c.cx + c.d / 2, name).toBeLessThanOrEqual(SCENE.width)
        expect(c.cy - c.d / 2, name).toBeGreaterThanOrEqual(0)
        expect(c.cy + c.d / 2, name).toBeLessThanOrEqual(SCENE.height)
      }
      for (const u of layout.utensils) {
        expect(u.cx - u.w / 2, name).toBeGreaterThanOrEqual(0)
        expect(u.cx + u.w / 2, name).toBeLessThanOrEqual(SCENE.width)
        expect(u.cy - u.h / 2, name).toBeGreaterThanOrEqual(0)
        expect(u.cy + u.h / 2, name).toBeLessThanOrEqual(SCENE.height)
      }
    }
  })

  it('never lets dishes overlap each other, for every allowed combination', () => {
    for (const { name, table } of everyAllowedTable()) {
      const circles = circlesOf(layoutScene(table))
      for (let i = 0; i < circles.length; i++)
        for (let j = i + 1; j < circles.length; j++) {
          const gap = Math.hypot(circles[i].cx - circles[j].cx, circles[i].cy - circles[j].cy) - (circles[i].d + circles[j].d) / 2
          expect(gap, `${name}: dish ${i} vs ${j}`).toBeGreaterThan(0)
        }
    }
  })

  it('never lets a utensil touch a dish, for every allowed combination', () => {
    for (const { name, table } of everyAllowedTable()) {
      const layout = layoutScene(table)
      for (const u of layout.utensils)
        for (const c of circlesOf(layout)) {
          expect(distanceToUtensil(c, u) - c.d / 2, `${name}: ${u.kind}`).toBeGreaterThan(0)
        }
    }
  })

  it('keeps every dish a readable size, for every allowed combination', () => {
    for (const { name, table } of everyAllowedTable()) {
      for (const c of circlesOf(layoutScene(table))) expect(c.d, name).toBeGreaterThanOrEqual(90)
    }
  })

  it('draws the preset utensils: fork and knife with plates, spoon with bowls, none for drinks only', () => {
    const kinds = (p: number, b: number, d: number) =>
      layoutScene(tableOf(p, b, d)).utensils.map((u) => u.kind).sort()
    expect(kinds(1, 0, 0)).toEqual(['fork', 'knife'])
    expect(kinds(0, 1, 0)).toEqual(['spoon'])
    expect(kinds(1, 1, 1)).toEqual(['fork', 'knife', 'spoon'])
    expect(kinds(0, 0, 2)).toEqual([])
  })

  it('puts the fork left of the plates and the knife right of them', () => {
    const layout = layoutScene(tableOf(2, 0, 0))
    const fork = layout.utensils.find((u) => u.kind === 'fork')!
    const knife = layout.utensils.find((u) => u.kind === 'knife')!
    expect(fork.cx).toBeLessThan(layout.plates[0].cx)
    expect(knife.cx).toBeGreaterThan(layout.plates[1].cx)
  })

  it('stacks rows plates, then bowls, then drinks, top to bottom', () => {
    const layout = layoutScene(tableOf(1, 1, 1))
    expect(layout.plates[0].cy).toBeLessThan(layout.bowls[0].cy)
    expect(layout.bowls[0].cy).toBeLessThan(layout.drinks[0].cy)
  })

  it('centres a lone row of drinks and makes a lone plate big', () => {
    const drinks = layoutScene(tableOf(0, 0, 2)).drinks
    expect(drinks[0].cy).toBeCloseTo(SCENE.height / 2)
    expect(layoutScene(tableOf(1, 0, 0)).plates[0].d).toBeGreaterThan(200)
  })
})
