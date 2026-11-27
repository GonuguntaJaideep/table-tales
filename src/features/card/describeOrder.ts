import { FOODS_BY_ID, type DrinkStyle, type Food } from '../library/foods'
import type { OrderLine } from '../plating/buildTable'

const COUNT_WORDS = ['', 'a', 'two', 'three', 'four']

/** Several foods in one sentence would repeat themselves, so each takes the next adjective in turn. */
const PLATE_ADJECTIVES = ['generous', 'towering', 'glorious', 'bountiful']
const BOWL_ADJECTIVES = ['heaping', 'overflowing', 'brimming']
const MULTIPLES = ['', '', 'a double helping of', 'a triple helping of', 'a quadruple helping of']

/** How each kind of drink is described. A missing `container` means the drink
    is named directly ("a chilled cocktail"). */
const DRINKS: Record<DrinkStyle, { adjective: string; container?: { one: string; many: string } }> = {
  mug: { adjective: 'steaming', container: { one: 'mug', many: 'mugs' } },
  tall: { adjective: 'tall, frosty', container: { one: 'cup', many: 'cups' } },
  pint: { adjective: 'frothy', container: { one: 'pint', many: 'pints' } },
  wine: { adjective: 'generous', container: { one: 'glass', many: 'glasses' } },
  glass: { adjective: 'ice-cold', container: { one: 'glass', many: 'glasses' } },
  cocktail: { adjective: 'chilled' },
}

/** "a" or "an", depending on the word that follows. */
const withArticle = (phrase: string) => (/^[aeiou]/i.test(phrase) ? `an ${phrase}` : `a ${phrase}`)

/** Starts a quantity phrase: "a heaping bowl" for one, "two heaping bowls" for more. */
function counted(quantity: number, adjective: string, one: string, many: string): string {
  const q = Math.min(Math.max(quantity, 1), COUNT_WORDS.length - 1)
  return q === 1 ? withArticle(`${adjective} ${one}`) : `${COUNT_WORDS[q]} ${adjective} ${many}`
}

/** `turn` is how many foods of the same kind came before this one in the sentence. */
function phraseFor(food: Food, quantity: number, turn: number): string {
  const name = food.name.toLowerCase()
  const q = Math.min(Math.max(quantity, 1), MULTIPLES.length - 1)

  if (food.vessel === 'plate') {
    const adjective = PLATE_ADJECTIVES[turn % PLATE_ADJECTIVES.length]
    return q === 1 ? `${withArticle(`${adjective} helping`)} of ${name}` : `${MULTIPLES[q]} ${name}`
  }
  if (food.vessel === 'bowl') {
    const adjective = BOWL_ADJECTIVES[turn % BOWL_ADJECTIVES.length]
    return `${counted(quantity, adjective, 'bowl', 'bowls')} of ${name}`
  }

  const drink = DRINKS[food.drinkStyle]
  if (!drink.container) return `${counted(quantity, drink.adjective, name, `${name}s`)}`
  return `${counted(quantity, drink.adjective, drink.container.one, drink.container.many)} of ${name}`
}

/** "a", "a and b", "a, b, and c" */
function joinList(parts: string[]): string {
  if (parts.length <= 1) return parts.join('')
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`
}

const VESSEL_ORDER = { plate: 0, bowl: 1, drink: 2 } as const

/**
 * Writes the order out as one extravagant sentence, e.g.
 * "A generous helping of pizza, a heaping bowl of ramen, and a steaming mug of coffee."
 * Foods come first, then bowls, then drinks; within each, in the order picked.
 * Returns an empty string for an empty order.
 */
export function describeOrder(order: OrderLine[], foods: Record<string, Food> = FOODS_BY_ID): string {
  const known = order.flatMap((line) => {
    const food = foods[line.foodId]
    return food && line.quantity > 0 ? [{ food, quantity: line.quantity }] : []
  })
  if (known.length === 0) return ''

  // Array.sort is stable, so picks keep their order inside each group.
  const sorted = [...known].sort((a, b) => VESSEL_ORDER[a.food.vessel] - VESSEL_ORDER[b.food.vessel])
  const turns = { plate: 0, bowl: 0, drink: 0 }
  const sentence = joinList(sorted.map(({ food, quantity }) => phraseFor(food, quantity, turns[food.vessel]++)))
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`
}
