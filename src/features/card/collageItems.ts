import { FOODS_BY_ID, type FoodArt } from '../library/foods'
import { IMAGE_METRICS } from '../library/imageMetrics'
import type { Table } from '../plating/buildTable'
import type { OwnPhoto } from '../../lib/prepareOwnPhoto'
import type { CollageInput } from './layoutCollage'

/** One food that appears in the collage: what to draw, and what the layout needs to place it. */
export type CollageItem = { foodId: string; name: string; art: FoodArt; input: CollageInput }

/** How big each kind of food is drawn compared with a main dish. */
const WEIGHT = { hearty: 1, plate: 0.88, bowl: 0.88, drink: 0.7 }

/** Emoji have no measured shape; treat them as a roughly square food. */
const EMOJI_SHAPE = { aspect: 1, area: 0.5 }

/**
 * Turns the plated table into a flat list of foods. The plates, bowls and cups
 * are gone: each portion (two tacos = two items) is just a food in the collage.
 * Plate foods come first, then bowls, then drinks, so the order is stable.
 */
export function collageItems(table: Table, ownPhotos: Record<string, OwnPhoto> = {}): CollageItem[] {
  const ids: string[] = [
    ...table.plates.flatMap((p) => p.servings.flatMap((s) => Array.from({ length: s.count }, () => s.foodId))),
    ...table.bowls.map((b) => b.foodId),
    ...table.drinks.map((d) => d.foodId),
  ]

  return ids.flatMap((foodId) => {
    const food = FOODS_BY_ID[foodId]
    if (!food) return []
    const own = ownPhotos[foodId]
    const art: FoodArt = own ? { kind: 'image', src: own.src } : food.art
    const shape = own ? { aspect: own.aspect, area: own.area } : food.art.kind === 'image' ? (IMAGE_METRICS[food.id] ?? EMOJI_SHAPE) : EMOJI_SHAPE
    const weight =
      food.vessel === 'drink' ? WEIGHT.drink : food.vessel === 'bowl' ? WEIGHT.bowl : food.hearty ? WEIGHT.hearty : WEIGHT.plate
    return [{ foodId, name: food.name, art, input: { weight, ...shape } }]
  })
}
