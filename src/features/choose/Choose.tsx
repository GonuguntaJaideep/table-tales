import { useEffect, useState } from 'react'
import { cx } from '../../lib/classNames'
import { GlassBackdrop } from '../../components/glass/GlassBackdrop'
import { Toast } from '../../components/Toast'
import { useCravingStore } from '../../store/useCravingStore'
import { Library } from '../library/Library'
import { Picks } from './Picks'
import { PicksBar } from './PicksBar'
import './Choose.css'

type Props = {
  onExit: () => void
  onPlate: () => void
}

/** Screen 1: choose what you're craving. One scrolling page; your picks live in a drawer. */
export function Choose({ onExit, onPlate }: Props) {
  const order = useCravingStore((s) => s.order)
  const addFood = useCravingStore((s) => s.addFood)
  const clearTable = useCravingStore((s) => s.clearTable)
  const [picksOpen, setPicksOpen] = useState(false)
  const total = order.reduce((sum, line) => sum + line.quantity, 0)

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
    setPicksOpen(false)
    setToast(null)
  }

  return (
    <div className="choose">
      <header className="choose__bar rise">
        <button className="choose__brand" onClick={onExit}>Table Tales</button>
        <button
          type="button"
          className="choose__picks-btn"
          aria-expanded={picksOpen}
          aria-controls="picks-drawer"
          onClick={() => setPicksOpen(true)}
        >
          Your picks
          <span className={cx('choose__count', 'glass-host', total === 0 && 'choose__count--empty')}>
            <GlassBackdrop tint="coral" filled={total > 0} />
            {total}
          </span>
        </button>
      </header>

      <main className="choose__main">
        <Library onAdd={handleAdd} />
      </main>

      <PicksBar count={total} onOpen={() => setPicksOpen(true)} onPlate={onPlate} />
      <Picks open={picksOpen} onClose={() => setPicksOpen(false)} onAdd={handleAdd} onPlate={onPlate} onClear={handleClear} />

      <Toast message={toast?.message ?? null} messageKey={toast?.count ?? 0} />
    </div>
  )
}
