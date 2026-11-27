import type { BowlPlan, DrinkPlan, PlatePlan, Table } from '../plating/buildTable'

/**
 * Works out where everything sits on the table, as plain numbers.
 * No drawing happens here, so the rules can be tested and the same numbers can
 * be drawn on screen and in the exported image.
 *
 * The table is seen from above. Each kind of vessel gets its own row:
 *   plates (top) -> bowls (middle) -> drinks (bottom).
 * Only rows that have something in them take up space, so a table with just
 * drinks puts them big in the middle. Utensils are a fixed preset:
 *   fork on the left and knife on the right of the plates, spoon on the right of the bowls.
 */

export const SCENE = { width: 800, height: 640 }

const PAD = 36 // empty margin around the edge of the table
const GAP = 28 // space between neighbouring dishes
const ROW_GAP = 22 // space between rows
const UTENSIL_SPACE = 64 // width reserved at each end of a row for utensils
const UTENSIL_OFFSET = 34 // distance from a dish's edge to the centre of its utensil

/** `weight` is how much of the table height a row asks for; `maxSize` stops a lone dish growing huge. */
const ROWS = {
  plates: { weight: 3, maxSize: 260, hasUtensils: true },
  bowls: { weight: 2.4, maxSize: 190, hasUtensils: true },
  drinks: { weight: 2.2, maxSize: 120, hasUtensils: false },
} as const

type RowName = keyof typeof ROWS

/** A round thing on the table. `d` is its diameter. */
export type Placed<T> = { cx: number; cy: number; d: number; item: T }

export type Utensil = { kind: 'fork' | 'knife' | 'spoon'; cx: number; cy: number; w: number; h: number }

export type SceneLayout = {
  plates: Placed<PlatePlan>[]
  bowls: Placed<BowlPlan>[]
  drinks: Placed<DrinkPlan>[]
  utensils: Utensil[]
}

type Row<T> = { dishes: Placed<T>[]; left: number; right: number; cy: number; d: number }

function placeRow<T>(items: T[], name: RowName, top: number, bandHeight: number): Row<T> {
  const { maxSize, hasUtensils } = ROWS[name]
  const n = items.length
  const availableWidth = SCENE.width - 2 * PAD - (hasUtensils ? 2 * UTENSIL_SPACE : 0)
  const d = Math.min(bandHeight, maxSize, (availableWidth - (n - 1) * GAP) / n)
  const total = n * d + (n - 1) * GAP
  const first = (SCENE.width - total) / 2 + d / 2
  const cy = top + bandHeight / 2

  const dishes = items.map((item, i) => ({ cx: first + i * (d + GAP), cy, d, item }))
  return { dishes, left: first - d / 2, right: first - d / 2 + total, cy, d }
}

export function layoutScene(table: Table): SceneLayout {
  const layout: SceneLayout = { plates: [], bowls: [], drinks: [], utensils: [] }
  const present = (Object.keys(ROWS) as RowName[]).filter((name) => table[name].length > 0)
  if (present.length === 0) return layout

  const available = SCENE.height - 2 * PAD - (present.length - 1) * ROW_GAP
  const totalWeight = present.reduce((sum, name) => sum + ROWS[name].weight, 0)

  let top = PAD
  for (const name of present) {
    const band = (available * ROWS[name].weight) / totalWeight

    if (name === 'plates') {
      const row = placeRow(table.plates, name, top, band)
      layout.plates = row.dishes
      const h = row.d * 0.8
      layout.utensils.push(
        { kind: 'fork', cx: row.left - UTENSIL_OFFSET, cy: row.cy, w: 20, h },
        { kind: 'knife', cx: row.right + UTENSIL_OFFSET, cy: row.cy, w: 20, h },
      )
    } else if (name === 'bowls') {
      const row = placeRow(table.bowls, name, top, band)
      layout.bowls = row.dishes
      layout.utensils.push({ kind: 'spoon', cx: row.right + UTENSIL_OFFSET, cy: row.cy, w: 24, h: row.d * 0.75 })
    } else {
      layout.drinks = placeRow(table.drinks, name, top, band).dishes
    }
    top += band + ROW_GAP
  }
  return layout
}
