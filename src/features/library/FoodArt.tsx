import type { Food } from './foods'

/** The one place that knows how a food is drawn. Today emoji, later images:
    when a food's art changes in foods.ts, every screen follows automatically. */
export function FoodArt({ food }: { food: Food }) {
  if (food.art.kind === 'image') {
    return <img src={food.art.src} alt="" draggable={false} style={{ width: '1.75em', height: '1.75em', objectFit: 'contain', display: 'block' }} />
  }
  return <span aria-hidden>{food.art.emoji}</span>
}
