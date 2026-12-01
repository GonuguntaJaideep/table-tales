import { FOODS, FOODS_BY_ID, type Food } from './foods'

export type Suggestion = { food: Food; why: string }

/**
 * Dishes that go well with what is already picked. Pairings are written one way in dishData.ts
 * but work both ways here: if cola lists pizza, picking pizza suggests cola too.
 * A dish that several picks agree on ranks first; ties keep the library's order.
 * Dishes already picked are never suggested.
 */
export function suggestPairings(pickedIds: string[], max = 3, foods: Food[] = FOODS): Suggestion[] {
  const picked = new Set(pickedIds)
  const byId = Object.fromEntries(foods.map((f) => [f.id, f]))
  const score = new Map<string, { votes: number; why: string }>()

  const vote = (targetId: string, why: string) => {
    if (picked.has(targetId) || !byId[targetId]) return
    const entry = score.get(targetId)
    if (entry) entry.votes += 1
    else score.set(targetId, { votes: 1, why })
  }

  for (const food of foods) {
    for (const pair of food.bestWith ?? []) {
      if (picked.has(food.id)) vote(pair.id, pair.why) // the pick lists this dish
      else if (picked.has(pair.id)) vote(food.id, pair.why) // this dish lists the pick
    }
  }

  const order = new Map(foods.map((f, i) => [f.id, i]))
  return [...score.entries()]
    .sort((a, b) => b[1].votes - a[1].votes || (order.get(a[0]) ?? 0) - (order.get(b[0]) ?? 0))
    .slice(0, max)
    .map(([id, { why }]) => ({ food: byId[id] ?? FOODS_BY_ID[id], why }))
}
