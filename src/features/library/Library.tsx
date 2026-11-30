import { useEffect, useMemo, useRef, useState } from 'react'
import { cx } from '../../lib/classNames'
import { useCravingStore } from '../../store/useCravingStore'
import { addToOrder } from '../plating/order'
import { PLATING } from '../plating/config'
import { vesselLabel } from '../plating/labels'
import { FoodArt } from './FoodArt'
import { CATEGORIES, FOODS, FOODS_BY_ID, type Category } from './foods'
import { TableStrip } from './TableStrip'
import { VesselIcon } from './VesselIcon'
import './Library.css'

/** The three foods offered as a starting point on the first view. */
const SUGGESTION_IDS = ['spaghetti', 'pizza', 'coffee']

function SearchField({
  value, onChange, onFocus, label, size = 'large', focusOnMount = false,
}: {
  value: string
  onChange: (value: string) => void
  onFocus?: () => void
  label: string
  size?: 'large' | 'small'
  /** Take over keyboard focus (cursor at the end) when this field first appears. */
  focusOnMount?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const el = input.current
    if (focusOnMount && el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) }
  }, [focusOnMount])
  return (
    <label className={cx('search', `search--${size}`)}>
      <svg className="search__icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <input
        ref={input}
        className="search__input"
        type="search"
        placeholder="Search foods and drinks"
        aria-label={label}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
      />
    </label>
  )
}

/** The main panel. It starts as a calm "what are you craving?" prompt with a few ideas, and
    opens into the full searchable catalogue as soon as you search, explore, or pick something.
    Adding is handled by the parent, so it can react when the table is full. */
export function Library({ onAdd }: { onAdd: (foodId: string) => void }) {
  const order = useCravingStore((s) => s.order)
  const [exploring, setExploring] = useState(false)
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [query, setQuery] = useState('')
  // True when the catalogue was opened by using the search box, so its own search box takes over typing.
  const [searchOpened, setSearchOpened] = useState(false)

  const quantities = useMemo(() => Object.fromEntries(order.map((l) => [l.foodId, l.quantity])), [order])

  // Which foods the table can't take right now (and why), so those tiles can say so before they are tapped.
  const blocked = useMemo(() => {
    const map: Record<string, 'full' | 'max'> = {}
    for (const f of FOODS) {
      const r = addToOrder(order, f.id)
      if (!r.ok) map[f.id] = r.reason === 'max-quantity' ? 'max' : 'full'
    }
    return map
  }, [order])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FOODS.filter(
      (f) => (category === 'All' || f.category === category) && f.name.toLowerCase().includes(q),
    )
  }, [category, query])

  // Picking something always opens the catalogue, so you can keep going.
  const showCatalogue = exploring || order.length > 0

  function add(foodId: string) {
    setExploring(true)
    onAdd(foodId)
  }

  if (!showCatalogue) {
    return (
      <section className="library library--discovery" aria-label="Foods and drinks">
        <div className="discovery">
          <h1 tabIndex={-1} data-screen-focus>What are you craving today?</h1>
          <p className="discovery__intro">
            Something comforting, something fresh, or a little treat? Start with a craving
            and we&rsquo;ll help you build your plate.
          </p>

          <SearchField
            label="Search foods and drinks"
            value={query}
            onChange={(v) => { setQuery(v); setSearchOpened(true); setExploring(true) }}
            onFocus={() => { setSearchOpened(true); setExploring(true) }}
          />

          <p className="discovery__label">A few ideas to start with</p>
          <ul className="discovery__ideas">
            {SUGGESTION_IDS.map((id) => {
              const food = FOODS_BY_ID[id]
              return (
                <li key={id}>
                  <button type="button" className="idea" onClick={() => add(id)} aria-label={`Add ${food.name}`}>
                    <span className="idea__art" aria-hidden><FoodArt food={food} /></span>
                    {food.name}
                  </button>
                </li>
              )
            })}
          </ul>

          <button type="button" className="discovery__explore" onClick={() => setExploring(true)}>
            Explore all foods <span aria-hidden>&rarr;</span>
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="library library--catalogue" aria-label="Foods and drinks">
      <div className="catalogue__head">
        <div>
          <h2 tabIndex={-1} data-screen-focus>Find your favourites</h2>
          <p className="catalogue__sub">
            Your table fits {PLATING.maxPlates} plates, {PLATING.maxBowls} bowls and {PLATING.maxDrinks} drinks.
            Hearty dishes take up two portions of a plate.
          </p>
        </div>
        <SearchField label="Search foods and drinks" size="small" value={query} onChange={setQuery} focusOnMount={searchOpened} />
      </div>

      <TableStrip />

      <div className="library__chips" role="group" aria-label="Categories">
        {(['All', ...CATEGORIES] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={category === name}
            className={cx('library__chip', category === name && 'library__chip--active')}
            onClick={() => setCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="library__empty">Nothing matches &ldquo;{query}&rdquo;. Try another word.</p>
      ) : (
        <ul className="library__grid">
          {visible.map((food) => {
            const qty = quantities[food.id] ?? 0
            const why = blocked[food.id]
            const label = `Add ${food.name}, ${vesselLabel(food).toLowerCase()}`
            return (
              <li key={food.id}>
                <button
                  type="button"
                  className={cx('library__tile', qty > 0 && 'library__tile--picked', why && 'library__tile--blocked')}
                  onClick={() => add(food.id)}
                  // Still tappable on purpose: tapping a blocked tile explains why in the message at the bottom.
                  aria-disabled={why ? true : undefined}
                  aria-label={
                    label +
                    (qty > 0 ? ` (${qty} picked)` : '') +
                    (why === 'full' ? ' (table is full for this)' : why === 'max' ? ' (most for one food)' : '')
                  }
                >
                  <span className="library__pip" aria-hidden><VesselIcon kind={food.vessel} size={14} /></span>
                  {qty > 0 && <span className="library__badge" aria-hidden>{qty}</span>}
                  <span className="library__emoji"><FoodArt food={food} /></span>
                  <span className="library__name">{food.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
