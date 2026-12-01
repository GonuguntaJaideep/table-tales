import { DIET_LABEL, type Diet } from '../features/library/dishData'
import { cx } from '../lib/classNames'
import './DietMark.css'

/**
 * The small square-and-dot people in India read at a glance: green = vegetarian, brown = non-veg.
 * Egg gets its own amber mark. The label is there for screen readers and as a tooltip: never colour alone.
 */
export function DietMark({ diet, className }: { diet: Diet; className?: string }) {
  const kind = diet === 'non-veg' ? 'non' : diet === 'egg' ? 'egg' : 'veg'
  return (
    <span className={cx('diet', `diet--${kind}`, className)} role="img" aria-label={DIET_LABEL[diet]} title={DIET_LABEL[diet]}>
      <span className="diet__dot" />
    </span>
  )
}
