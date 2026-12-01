/**
 * Every tunable number in the plating system lives here.
 * Change a value and the whole app (table layout, limits, messages) follows.
 */
export const PLATING = {
  /** How many "portions" fit on one plate. */
  plateCapacity: 3,
  /** Portions a normal food takes, and a hearty one (steak, pizza, burger...). */
  normalWeight: 1,
  heartyWeight: 2,

  /** Most dishes on one card, counting every portion. The collage can draw up to 16. */
  maxItems: 12,

  /** Most of any single food you can ask for. */
  maxQuantityPerFood: 4,
} as const
