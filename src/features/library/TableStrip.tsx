import { useMemo } from 'react'
import { cx } from '../../lib/classNames'
import { useCravingStore } from '../../store/useCravingStore'
import { buildTable } from '../plating/buildTable'
import { PLATING } from '../plating/config'
import { VesselIcon, type VesselKind } from './VesselIcon'

const ROWS: { kind: VesselKind; label: string; max: number; used: (t: ReturnType<typeof buildTable>) => number }[] = [
  { kind: 'plate', label: 'Plates', max: PLATING.maxPlates, used: (t) => t.plates.length },
  { kind: 'bowl', label: 'Bowls', max: PLATING.maxBowls, used: (t) => t.bowls.length },
  { kind: 'drink', label: 'Drinks', max: PLATING.maxDrinks, used: (t) => t.drinks.length },
]

/** Table space left, shown right above the foods so the limits are known before they are hit. */
export function TableStrip() {
  const order = useCravingStore((s) => s.order)
  const table = useMemo(() => buildTable(order), [order])

  return (
    <ul className="strip" aria-label="Space left on your table">
      {ROWS.map(({ kind, label, max, used }) => {
        const count = used(table)
        const full = count >= max
        return (
          <li key={kind} className={cx('strip__item', full && 'strip__item--full')}>
            <VesselIcon kind={kind} />
            <span className="strip__label">{label}</span>
            <span className="strip__count">{full ? 'Full' : `${count}/${max}`}</span>
          </li>
        )
      })}
    </ul>
  )
}
