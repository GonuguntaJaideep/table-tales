import { FOODS_BY_ID, type Food } from '../library/foods'
import { buildTable, type OrderLine, type Problem } from './buildTable'
import { PLATING } from './config'

export type RefusalReason = 'max-quantity' | Problem['kind']

/** Either the new order, or a plain-language reason it was refused. */
export type OrderResult =
  | { ok: true; order: OrderLine[] }
  | { ok: false; reason: RefusalReason; message: string }

const refuse = (reason: RefusalReason, message: string): OrderResult => ({ ok: false, reason, message })

function refusalMessage(problem: Problem): OrderResult {
  switch (problem.kind) {
    case 'too-many-plates':
      return refuse(problem.kind, `Your table is full: ${problem.limit} plates is the most that fits.`)
    case 'too-many-bowls':
      return refuse(problem.kind, `Your table is full: ${problem.limit} bowls is the most that fits.`)
    case 'too-many-drinks':
      return refuse(problem.kind, `Your table is full: ${problem.limit} drinks is the most that fits.`)
    case 'unknown-food':
      return refuse(problem.kind, `That food isn't on the menu.`)
  }
}

/**
 * Adds one of a food to the order. The order is never changed in place:
 * a new array comes back, or a refusal that explains why.
 * Same food twice raises its quantity rather than adding a second line.
 */
export function addToOrder(
  order: OrderLine[],
  foodId: string,
  foods: Record<string, Food> = FOODS_BY_ID,
): OrderResult {
  const food = foods[foodId]
  if (!food) return refuse('unknown-food', `That food isn't on the menu.`)

  const existing = order.find((l) => l.foodId === foodId)
  if (existing && existing.quantity >= PLATING.maxQuantityPerFood) {
    return refuse(
      'max-quantity',
      `That's ${PLATING.maxQuantityPerFood} ${food.name.toLowerCase()} already, which is the most for one food.`,
    )
  }

  const next = existing
    ? order.map((l) => (l.foodId === foodId ? { ...l, quantity: l.quantity + 1 } : l))
    : [...order, { foodId, quantity: 1 }]

  const [problem] = buildTable(next, foods).problems
  return problem ? refusalMessage(problem) : { ok: true, order: next }
}

/** Takes one off a food, removing its line when it reaches zero. */
export function decrementInOrder(order: OrderLine[], foodId: string): OrderLine[] {
  return order.flatMap((l) =>
    l.foodId !== foodId ? [l] : l.quantity > 1 ? [{ ...l, quantity: l.quantity - 1 }] : [],
  )
}

/** Removes a food from the order completely. */
export function removeFromOrder(order: OrderLine[], foodId: string): OrderLine[] {
  return order.filter((l) => l.foodId !== foodId)
}
