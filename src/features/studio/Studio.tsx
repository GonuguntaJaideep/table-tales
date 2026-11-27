import { Button } from '../../components/Button'
import { FoodArt } from '../library/FoodArt'
import { FOODS_BY_ID } from '../library/foods'
import { Library } from '../library/Library'
import { useCravingStore } from '../../store/useCravingStore'
import './Studio.css'

/** The workspace layout. The table below is a simple placeholder: the next
    milestone replaces it with a canvas where items can be dragged and rotated. */
export function Studio({ onExit }: { onExit: () => void }) {
  const order = useCravingStore((s) => s.order)
  const decrementFood = useCravingStore((s) => s.decrementFood)
  const clearTable = useCravingStore((s) => s.clearTable)
  // Placeholder until the table renderer exists: one emoji per portion ordered.
  const items = order.flatMap((line) =>
    Array.from({ length: line.quantity }, (_, i) => ({ key: `${line.foodId}-${i}`, foodId: line.foodId })),
  )

  return (
    <div className="studio">
      <header className="studio__bar">
        <button className="studio__brand" onClick={onExit}>Table Tales</button>
        <div className="studio__actions">
          <Button variant="ghost" onClick={clearTable} disabled={items.length === 0}>
            Clear table
          </Button>
          <Button disabled>Share card</Button>
        </div>
      </header>

      <Library />

      <main className="studio__stage">
        <div className="studio__table">
          {items.length === 0 ? (
            <p className="studio__empty">Pick something you're craving</p>
          ) : (
            <ul className="studio__items">
              {items.map((item) => {
                const food = FOODS_BY_ID[item.foodId]
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      className="studio__item"
                      onClick={() => decrementFood(item.foodId)}
                      aria-label={`Remove one ${food.name}`}
                      title={`Remove one ${food.name}`}
                    >
                      <FoodArt food={food} />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </main>

      <aside className="studio__tables">
        <h2>Tables</h2>
        <div className="studio__swatches">
          <span className="swatch swatch--wood" />
          <span className="swatch swatch--linen" />
          <span className="swatch swatch--slate" />
        </div>
      </aside>
    </div>
  )
}
