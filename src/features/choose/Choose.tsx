import { useEffect, useState } from 'react'
import { cx } from '../../lib/classNames'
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
  // Bumping this remounts the library, which puts it back to its first, calm view.
  const [resetCount, setResetCount] = useState(0)
  const hasPicks = order.length > 0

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

  function handleClear() {
    clearTable()
    setResetCount((n) => n + 1)
    setToast(null)
  }

  return (
    <div className={cx('choose', hasPicks && 'choose--has-picks')}>
      <header className="choose__bar">
        <button className="choose__brand" onClick={onExit}>Table Tales</button>
        <Button variant="ghost" onClick={handleClear} disabled={!hasPicks}>
          Clear all
        </Button>
      </header>

      <Library key={resetCount} onAdd={handleAdd} />
      {/* The picks panel only appears once there is something in it. */}
      {hasPicks && <Picks onAdd={handleAdd} onPlate={onPlate} />}

      <Toast message={toast?.message ?? null} messageKey={toast?.count ?? 0} />
    </div>
  )
}
