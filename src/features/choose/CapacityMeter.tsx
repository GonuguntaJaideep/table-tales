import type { Table } from '../plating/buildTable'
import { PLATING } from '../plating/config'
import { GlassBackdrop } from '../../components/glass/GlassBackdrop'
import { cx } from '../../lib/classNames'
import './CapacityMeter.css'

type RowProps = { label: string; used: number; max: number }

function Row({ label, used, max }: RowProps) {
  const full = used >= max
  return (
    <div className={cx('meter__row', full && 'meter__row--full')}>
      <dt>{label}</dt>
      <dd aria-label={`${used} of ${max} used`}>
        <span className="meter__dots" aria-hidden>
          {Array.from({ length: max }, (_, i) => (
            <span key={i} className={cx('meter__dot', 'glass-host', i < used && 'meter__dot--used')}>
              <GlassBackdrop tint={i < used ? "coral" : "clear"} />
            </span>
          ))}
        </span>
        <span className="meter__count">{full ? 'Full' : `${used}/${max}`}</span>
      </dd>
    </div>
  )
}

/** Shows how much of the table is taken: one row per kind of vessel. */
export function CapacityMeter({ table }: { table: Table }) {
  return (
    <dl className="meter">
      <Row label="Plates" used={table.plates.length} max={PLATING.maxPlates} />
      <Row label="Bowls" used={table.bowls.length} max={PLATING.maxBowls} />
      <Row label="Drinks" used={table.drinks.length} max={PLATING.maxDrinks} />
    </dl>
  )
}
