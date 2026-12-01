import { GlassBackdrop } from '../../components/glass/GlassBackdrop'
import { Button } from '../../components/Button'
import './Picks.css'

/** Phones only: a bar pinned to the bottom with your pick count and the main action. Shows once something is picked. */
export function PicksBar({ count, onOpen, onPlate }: { count: number; onOpen: () => void; onPlate: () => void }) {
  if (count === 0) return null
  return (
    <div className="picks-bar">
      <button type="button" className="picks-bar__view" onClick={onOpen} aria-controls="picks-drawer">
        <span className="picks-bar__count glass-host"><GlassBackdrop tint="coral" />{count}</span>
        View picks
      </button>
      <Button onClick={onPlate}>Plate it</Button>
    </div>
  )
}
