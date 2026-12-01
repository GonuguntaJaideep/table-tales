import { useEffect, useMemo, useRef } from 'react'
import { Button } from '../../components/Button'
import { cx } from '../../lib/classNames'
import { useCravingStore } from '../../store/useCravingStore'
import { FoodArt } from '../library/FoodArt'
import { FOODS_BY_ID } from '../library/foods'
import { suggestPairings } from '../library/pairings'
import { DietMark } from '../../components/DietMark'
import { CapacityMeter } from './CapacityMeter'
import './Picks.css'

type Props = {
  open: boolean
  onClose: () => void
  /** Adds one more of a food. Handled by the parent so refusals can show a toast. */
  onAdd: (foodId: string) => void
  onPlate: () => void
  onClear: () => void
}

/** Your picks: a drawer from the right on desktop, a sheet from the bottom on phones. */
export function Picks({ open, onClose, onAdd, onPlate, onClear }: Props) {
  const order = useCravingStore((s) => s.order)
  const decrementFood = useCravingStore((s) => s.decrementFood)
  const removeFood = useCravingStore((s) => s.removeFood)
  const total = order.reduce((sum, line) => sum + line.quantity, 0)
  const suggestions = useMemo(() => suggestPairings(order.map((l) => l.foodId)), [order])
  const heading = useRef<HTMLHeadingElement>(null)

  // Opening moves focus into the drawer; Escape closes it.
  useEffect(() => {
    if (!open) return
    heading.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      <div className={cx('scrim', open && 'scrim--open')} onClick={onClose} aria-hidden />
      <aside id="picks-drawer" className={cx('picks', open && 'picks--open')} aria-label="Your picks" inert={!open}>
        <div className="picks__head">
          <h2 ref={heading} tabIndex={-1}>Your picks</h2>
          <button type="button" className="picks__close" aria-label="Close your picks" onClick={onClose}>×</button>
        </div>

        {order.length === 0 ? (
          <p className="picks__empty">Nothing yet. Tap any food to add it.</p>
        ) : (
          <ul className="picks__list">
            {order.map((line) => {
              const food = FOODS_BY_ID[line.foodId]
              return (
                <li key={line.foodId} className="pick">
                  <span className="pick__art" aria-hidden><FoodArt food={food} /></span>
                  <div className="pick__text">
                    <span className="pick__name"><DietMark diet={food.diet} />{food.name}</span>
                    <span className="pick__vessel">{food.subtitle}</span>
                  </div>
                  <div className="pick__stepper">
                    <button type="button" aria-label={`Remove one ${food.name}`} onClick={() => decrementFood(food.id)}>−</button>
                    <span className="pick__qty" aria-label={`${line.quantity} ${food.name}`}>{line.quantity}</span>
                    <button type="button" aria-label={`Add one ${food.name}`} onClick={() => onAdd(food.id)}>+</button>
                  </div>
                  <button type="button" className="pick__remove" aria-label={`Remove all ${food.name}`} onClick={() => removeFood(food.id)}>×</button>
                </li>
              )
            })}
          </ul>
        )}

        {suggestions.length > 0 && (
          <section className="goes" aria-labelledby="goes-title">
            <div className="goes__head">
              <h3 id="goes-title">Goes well with</h3>
              <button type="button" className="goes__all" onClick={() => suggestions.forEach((s) => onAdd(s.food.id))}>
                Add all
              </button>
            </div>
            <ul>
              {suggestions.map(({ food, why }) => (
                <li key={food.id}>
                  <button type="button" onClick={() => onAdd(food.id)} aria-label={`Add ${food.name}: ${why}`}>
                    <span className="goes__art" aria-hidden><FoodArt food={food} /></span>
                    <span className="goes__text">
                      <span className="goes__name">{food.name}</span>
                      <span className="goes__why">{why}</span>
                    </span>
                    <span className="goes__plus" aria-hidden>+</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Nothing picked yet: no actions to offer, so the footer stays away. */}
        {total > 0 && (
          <div className="picks__footer">
            <Button onClick={onPlate}>{`Plate it (${total})`}</Button>
            <button type="button" className="picks__clear" onClick={onClear}>Clear all</button>
            <CapacityMeter total={total} />
          </div>
        )}
      </aside>
    </>
  )
}
