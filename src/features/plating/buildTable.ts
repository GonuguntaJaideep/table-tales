import { FOODS_BY_ID, type DrinkStyle, type Food } from '../library/foods'
import { PLATING } from './config'

/** One line of the user's order: a food and how many of it. */
export type OrderLine = { foodId: string; quantity: number }

/** Several portions of the same food sitting on a plate, e.g. 2 tacos. */
export type PlateServing = { foodId: string; count: number }
export type PlatePlan = { servings: PlateServing[]; usedPortions: number }
export type BowlPlan = { foodId: string }
export type DrinkPlan = { foodId: string; style: DrinkStyle }

/** Something about the order that doesn't fit on the table. */
export type Problem =
  | { kind: 'too-many-plates' | 'too-many-bowls' | 'too-many-drinks'; limit: number }
  | { kind: 'unknown-food'; foodId: string }

export type Table = {
  plates: PlatePlan[]
  bowls: BowlPlan[]
  drinks: DrinkPlan[]
  /** Empty when everything fits. The layout is still returned when not empty. */
  problems: Problem[]
}

function portionWeight(food: Food): number {
  return food.vessel === 'plate' && food.hearty ? PLATING.heartyWeight : PLATING.normalWeight
}

/**
 * Turns an order into a table layout. Pure: same order in, same table out.
 *
 * - Plate foods fill plates in the order they were added. When the next portion
 *   doesn't fit, a new plate is started.
 * - Every bowl food and every drink gets its own vessel (quantity 2 = 2 vessels).
 * - It never cuts anything off. If the layout is over the limits it says so in
 *   `problems`, and the caller decides what to do.
 */
export function buildTable(
  order: OrderLine[],
  foods: Record<string, Food> = FOODS_BY_ID,
): Table {
  const table: Table = { plates: [], bowls: [], drinks: [], problems: [] }
  let currentPlate: PlatePlan | null = null

  for (const line of order) {
    const food = foods[line.foodId]
    if (!food) {
      table.problems.push({ kind: 'unknown-food', foodId: line.foodId })
      continue
    }

    for (let i = 0; i < line.quantity; i++) {
      if (food.vessel === 'bowl') {
        table.bowls.push({ foodId: food.id })
      } else if (food.vessel === 'drink') {
        table.drinks.push({ foodId: food.id, style: food.drinkStyle })
      } else {
        const weight = portionWeight(food)
        if (!currentPlate || currentPlate.usedPortions + weight > PLATING.plateCapacity) {
          currentPlate = { servings: [], usedPortions: 0 }
          table.plates.push(currentPlate)
        }
        const last = currentPlate.servings[currentPlate.servings.length - 1]
        if (last && last.foodId === food.id) last.count += 1
        else currentPlate.servings.push({ foodId: food.id, count: 1 })
        currentPlate.usedPortions += weight
      }
    }
  }

  if (table.plates.length > PLATING.maxPlates) {
    table.problems.push({ kind: 'too-many-plates', limit: PLATING.maxPlates })
  }
  if (table.bowls.length > PLATING.maxBowls) {
    table.problems.push({ kind: 'too-many-bowls', limit: PLATING.maxBowls })
  }
  if (table.drinks.length > PLATING.maxDrinks) {
    table.problems.push({ kind: 'too-many-drinks', limit: PLATING.maxDrinks })
  }
  return table
}
