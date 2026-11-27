import { useMemo } from 'react'
import { Button } from '../../components/Button'
import { useCravingStore } from '../../store/useCravingStore'
import { FoodArt } from '../library/FoodArt'
import { FOODS_BY_ID } from '../library/foods'
import { buildTable } from '../plating/buildTable'
import { vesselLabel } from '../plating/labels'
import { CapacityMeter } from './CapacityMeter'
import './Picks.css'

type Props = {
  /** Adds one more of a food. Handled by the parent so refusals can show a toast. */
  onAdd: (foodId: string) => void
  onPlate: () => void
}

/** The right-hand panel: what you've picked so far, with quantities and table space. */
export function Picks({ onAdd, onPlate }: Props) {
  const order = useCravingStore((s) => s.order)
  const decrementFood = useCravingStore((s) => s.decrementFood)
  const removeFood = useCravingStore((s) => s.removeFood)
  const table = useMemo(() => buildTable(order), [order])
  const total = order.reduce((sum, line) => sum + line.quantity, 0)

  return (
    <aside className="picks">
      <h2>Your craving</h2>

      {order.length === 0 ? (
        <div className="picks__empty">
          <span aria-hidden>🤤</span>
          <p>Nothing yet.</p>
          <small>Tap a food or drink to add it.</small>
        </div>
      ) : (
        <ul className="picks__list">
          {order.map((line) => {
            const food = FOODS_BY_ID[line.foodId]
            return (
              <li key={line.foodId} className="pick">
                <span className="pick__art" aria-hidden><FoodArt food={food} /></span>
                <div className="pick__text">
                  <span className="pick__name">{food.name}</span>
                  <span className="pick__vessel">{vesselLabel(food)}</span>
                </div>
                <div className="pick__stepper">
                  <button type="button" aria-label={`Remove one ${food.name}`} onClick={() => decrementFood(food.id)}>
                    −
                  </button>
                  <span className="pick__qty" aria-label={`${line.quantity} ${food.name}`}>{line.quantity}</span>
                  <button type="button" aria-label={`Add one ${food.name}`} onClick={() => onAdd(food.id)}>
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="pick__remove"
                  aria-label={`Remove all ${food.name}`}
                  onClick={() => removeFood(food.id)}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="picks__footer">
        <CapacityMeter table={table} />
        <Button onClick={onPlate} disabled={total === 0}>
          {total === 0 ? 'Plate it' : `Plate it (${total})`}
        </Button>
      </div>
    </aside>
  )
}
