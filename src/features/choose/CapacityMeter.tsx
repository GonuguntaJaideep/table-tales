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

/** Shows how many of the card's places are taken. */
export function CapacityMeter({ total }: { total: number }) {
  return (
    <dl className="meter">
      <Row label="On your card" used={total} max={PLATING.maxItems} />
    </dl>
  )
}
