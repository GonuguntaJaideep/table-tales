import { useMemo } from 'react'
import { Button } from '../../components/Button'
import { useCravingStore } from '../../store/useCravingStore'
import { FOODS_BY_ID } from '../library/foods'
import { buildTable } from '../plating/buildTable'
import './Card.css'

const names = (ids: string[]) => ids.map((id) => FOODS_BY_ID[id].name).join(' + ')

/** Screen 2 (placeholder). The next milestone draws the real plated card here;
    for now it shows the plan the plating logic produced, to prove the hand-off works. */
export function Card({ onBack }: { onBack: () => void }) {
  const order = useCravingStore((s) => s.order)
  const table = useMemo(() => buildTable(order), [order])

  return (
    <main className="card-screen">
      <h1>Your plated craving</h1>
      <p className="card-screen__note">The card layout is coming next. Here is what the table will hold:</p>
      <ul>
        {table.plates.map((plate, i) => (
          <li key={`p${i}`}>
            Plate {i + 1}: {plate.servings.map((s) => (s.count > 1 ? `${s.count}× ` : '') + FOODS_BY_ID[s.foodId].name).join(' + ')}
          </li>
        ))}
        {table.bowls.map((bowl, i) => (
          <li key={`b${i}`}>Bowl {i + 1}: {names([bowl.foodId])}</li>
        ))}
        {table.drinks.map((drink, i) => (
          <li key={`d${i}`}>Drink {i + 1}: {names([drink.foodId])} ({drink.style})</li>
        ))}
      </ul>
      <Button variant="ghost" onClick={onBack}>← Back to choosing</Button>
    </main>
  )
}
