import { useEffect, useState } from 'react'
import { Button } from '../../components/Button'
import { Toast } from '../../components/Toast'
import { useCravingStore } from '../../store/useCravingStore'
import { Library } from '../library/Library'
import { Picks } from './Picks'
import './Choose.css'

type Props = {
  onExit: () => void
  onPlate: () => void
}

/** Screen 1: choose what you're craving. */
export function Choose({ onExit, onPlate }: Props) {
  const order = useCravingStore((s) => s.order)
  const addFood = useCravingStore((s) => s.addFood)
  const clearTable = useCravingStore((s) => s.clearTable)

  // `count` changes on every refusal so the toast animation replays even for the same text.
  const [toast, setToast] = useState<{ message: string; count: number } | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  function handleAdd(foodId: string) {
    const result = addFood(foodId)
    if (!result.ok) setToast((t) => ({ message: result.message, count: (t?.count ?? 0) + 1 }))
    else setToast(null)
  }

  return (
    <div className="choose">
      <header className="choose__bar">
        <button className="choose__brand" onClick={onExit}>Table Tales</button>
        <Button variant="ghost" onClick={clearTable} disabled={order.length === 0}>
          Clear all
        </Button>
      </header>

      <Library onAdd={handleAdd} />
      <Picks onAdd={handleAdd} onPlate={onPlate} />

      <Toast message={toast?.message ?? null} messageKey={toast?.count ?? 0} />
    </div>
  )
}
