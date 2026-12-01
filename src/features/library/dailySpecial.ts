import { FOODS, type Food } from './foods'

/** Today's date as "YYYY-MM-DD" in the visitor's own time zone, so the special changes at their midnight. */
export function dateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** A small, repeatable random number generator: the same seed always gives the same numbers. */
function seededRandom(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Turns text into a number, so a date can seed the generator. */
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

export type DailyPicks = { special: Food; others: [Food, Food] }

/**
 * The three foods offered on the start of the Choose screen: today's special, plus two more.
 * It needs no server: the date is the seed, so everyone sees the same three on the same day,
 * and they change at midnight. Only foods with a photo are used, and the special is never the
 * same as yesterday's. The two others come from different categories so the row feels varied.
 */
export function dailyPicks(date: Date, foods: Food[] = FOODS): DailyPicks {
  const withPhotos = foods.filter((f) => f.art.kind === 'image')
  const pool = withPhotos.length >= 3 ? withPhotos : foods

  const pickSpecial = (d: Date) => {
    const random = seededRandom(hash(`special-${dateKey(d)}`))
    return pool[Math.floor(random() * pool.length)]
  }

  const yesterday = new Date(date)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdaysSpecial = pickSpecial(yesterday)

  const candidates = pool.filter((f) => f.id !== yesterdaysSpecial.id)
  const random = seededRandom(hash(`special-${dateKey(date)}`))
  const special = candidates[Math.floor(random() * candidates.length)]

  const shuffled = pool
    .filter((f) => f.id !== special.id)
    .map((food) => ({ food, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.food)
  const first = shuffled.find((f) => f.category !== special.category) ?? shuffled[0]
  const second =
    shuffled.find((f) => f.id !== first.id && f.category !== special.category && f.category !== first.category) ??
    shuffled.find((f) => f.id !== first.id)!

  return { special, others: [first, second] }
}
