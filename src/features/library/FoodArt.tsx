import { useCravingStore } from '../../store/useCravingStore'
import type { Food } from './foods'

/** The one place that knows how a food is drawn. Today emoji, later images:
    when a food's art changes in foods.ts, every screen follows automatically. */
export function FoodArt({ food }: { food: Food }) {
  // A photo the person took themselves wins over the library photo.
  const own = useCravingStore((s) => s.ownPhotos[food.id])
  const src = own?.src ?? (food.art.kind === 'image' ? food.art.src : undefined)
  if (src) {
    return <img src={src} alt="" draggable={false} style={{ width: '1.75em', height: '1.75em', objectFit: 'contain', display: 'block' }} />
  }
  return <span aria-hidden>{food.art.kind === 'emoji' ? food.art.emoji : ''}</span>
}
