import { FOODS_BY_ID, type Food } from '../library/foods'
import type { OrderLine } from '../plating/buildTable'

/** How more than one of something is said. One is just the name. */
const MULTIPLES = ['', '', 'a double helping of', 'a triple helping of', 'a quadruple helping of']

function phraseFor(food: Food, quantity: number): string {
  const name = food.name.toLowerCase()
  const q = Math.min(Math.max(quantity, 1), MULTIPLES.length - 1)
  return q === 1 ? name : `${MULTIPLES[q]} ${name}`
}

/** "a", "a and b", "a, b, and c" */
function joinList(parts: string[]): string {
  if (parts.length <= 1) return parts.join('')
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`
}

/**
 * Writes the order as one short sentence that follows "Right now, I'm craving", e.g.
 * "Pizza, a double helping of tacos, and coffee."
 * Foods stay in the order they were picked. Returns an empty string for an empty order.
 */
export function describeOrder(order: OrderLine[], foods: Record<string, Food> = FOODS_BY_ID): string {
  const parts = order.flatMap((line) => {
    const food = foods[line.foodId]
    return food && line.quantity > 0 ? [phraseFor(food, line.quantity)] : []
  })
  if (parts.length === 0) return ''
  const sentence = joinList(parts)
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`
}
