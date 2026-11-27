import type { DrinkStyle, Food } from '../library/foods'

const DRINK_VESSEL: Record<DrinkStyle, string> = {
  mug: 'a mug',
  tall: 'a tall cup',
  pint: 'a pint glass',
  wine: 'a wine glass',
  cocktail: 'a cocktail glass',
  glass: 'a glass',
}

/** Plain-language answer to "how will this be served?", e.g. "In a bowl". */
export function vesselLabel(food: Food): string {
  if (food.vessel === 'plate') return 'On a plate'
  if (food.vessel === 'bowl') return 'In a bowl'
  return `In ${DRINK_VESSEL[food.drinkStyle]}`
}
