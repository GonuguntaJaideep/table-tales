import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { DietMark } from '../../components/DietMark'
import { GlassBackdrop } from '../../components/glass/GlassBackdrop'
import { cx } from '../../lib/classNames'
import { useCravingStore } from '../../store/useCravingStore'
import { addToOrder } from '../plating/order'
import { dailyPicks } from './dailySpecial'
import { FoodArt } from './FoodArt'
import { ALLERGEN_LABEL, ALLERGENS, DIET_LABEL, type Allergen, type Diet } from './dishData'
import { DishDetail } from './DishDetail'
import { CATEGORIES, FOODS, type Category, type Food } from './foods'

/** The diet filters. Veg only also shows vegan dishes (vegan is a kind of veg); egg dishes stay out of both. */
const DIET_FILTERS = {
  veg: { label: 'Veg only', diets: ['veg', 'vegan'] as Diet[] },
  vegan: { label: 'Vegan', diets: ['vegan'] as Diet[] },
}
type DietFilter = keyof typeof DIET_FILTERS
import './Library.css'

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="search rise" style={step(1)}>
      <svg className="search__icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <input
        className="search__input"
        type="search"
        placeholder="Search foods and drinks"
        aria-label="Search foods and drinks"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

/** A thin gold ring with a dotted outer ring and four small diamonds: the "special" frame around a photo. */
function GoldFrame() {
  const diamonds = [[50, 1], [99, 50], [50, 99], [1, 50]]
  return (
    <svg className="special__frame" viewBox="0 0 100 100" aria-hidden>
      <defs>
        <linearGradient id="gold-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1d98f" />
          <stop offset="0.45" stopColor="#b8913a" />
          <stop offset="0.7" stopColor="#f6e7b4" />
          <stop offset="1" stopColor="#9d7625" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="url(#gold-ring)" strokeWidth="0.7" />
      <circle cx="50" cy="50" r="50" fill="none" stroke="#b8913a" strokeOpacity="0.55" strokeWidth="0.5" strokeDasharray="0.4 1.6" strokeLinecap="round" />
      {diamonds.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 1.6} y={y - 1.6} width="3.2" height="3.2" fill="url(#gold-ring)" transform={`rotate(45 ${x} ${y})`} />
      ))}
    </svg>
  )
}

/** Delay for the page's rise-in: step n starts n * 90ms after the first. */
const step = (n: number) => ({ '--step': n }) as CSSProperties

function Suggestion({ food, special, delay, onAdd }: { food: Food; special?: boolean; delay: CSSProperties; onAdd: (foodId: string) => void }) {
  return (
    <li className={cx('suggest__item rise', special && 'suggest__item--special')} style={delay}>
      <button type="button" onClick={() => onAdd(food.id)} aria-label={`Add ${food.name}${special ? ", today's special" : ''}`}>
        {special && (
          <span className="special__badge">
            <span className="special__orn" aria-hidden>✦</span>
            Today&rsquo;s special
            <span className="special__orn" aria-hidden>✦</span>
          </span>
        )}
        <span className="suggest__stage">
          {special && <GoldFrame />}
          <span className="suggest__art" aria-hidden><FoodArt food={food} /></span>
        </span>
        <span className="suggest__name">{food.name}</span>
      </button>
    </li>
  )
}

/**
 * The whole Choose page in one scroll: a headline, then search and categories (which stay
 * pinned under the header), then three suggestions (one is today's special), then every food.
 * Adding is handled by the parent, so it can react when the table is full.
 */
export function Library({ onAdd }: { onAdd: (foodId: string) => void }) {
  const order = useCravingStore((s) => s.order)
  const decrementFood = useCravingStore((s) => s.decrementFood)
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [query, setQuery] = useState('')
  const [diet, setDiet] = useState<DietFilter | null>(null)
  const [avoid, setAvoid] = useState<Allergen[]>([])
  const [avoidOpen, setAvoidOpen] = useState(false)
  const [detail, setDetail] = useState<Food | null>(null)
  // For the first moments the page rises in one piece at a time; after that, new tiles (filtering) come in quickly.
  const [intro, setIntro] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 2200)
    return () => clearTimeout(t)
  }, [])

  const quantities = useMemo(() => Object.fromEntries(order.map((l) => [l.foodId, l.quantity])), [order])
  // Chosen once when the page opens, from today's date.
  const [{ special, others }] = useState(() => dailyPicks(new Date()))

  // Which foods the table can't take right now (and why), so those tiles can say so before they are tapped.
  const blocked = useMemo(() => {
    const map: Record<string, 'full' | 'max'> = {}
    for (const f of FOODS) {
      const r = addToOrder(order, f.id)
      if (!r.ok) map[f.id] = r.reason === 'max-quantity' ? 'max' : 'full'
    }
    return map
  }, [order])

  const q = query.trim().toLowerCase()
  const visible = useMemo(
    () =>
      FOODS.filter(
        (f) =>
          (category === 'All' || f.category === category) &&
          (diet === null || DIET_FILTERS[diet].diets.includes(f.diet)) &&
          !f.allergens.some((a) => avoid.includes(a)) &&
          `${f.name} ${f.subtitle}`.toLowerCase().includes(q),
      ),
    [category, diet, avoid, q],
  )
  const filtering = q !== '' || category !== 'All' || diet !== null || avoid.length > 0
  const gridTitle = q ? `Results for “${query.trim()}”` : category === 'All' ? 'All foods' : category

  return (
    <div className="library">
      <section className="hero">
        <h1 className="rise" style={step(0)} tabIndex={-1} data-screen-focus>What are you craving?</h1>
      </section>

      <div className="finder">
        <SearchField value={query} onChange={setQuery} />
        <div className="finder__chips rise" style={step(2)} role="group" aria-label="Categories">
          {(['All', ...CATEGORIES] as const).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              className={cx('chip', 'glass-host', category === name && 'chip--active')}
              onClick={() => setCategory(name)}
            >
              <GlassBackdrop tint="ink" filled={category === name} />
              {name}
            </button>
          ))}
          <span className="chip-divider" aria-hidden />
          {(Object.keys(DIET_FILTERS) as DietFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={diet === key}
              className={cx('chip', 'glass-host', diet === key && 'chip--active')}
              onClick={() => setDiet(diet === key ? null : key)}
            >
              <GlassBackdrop tint="ink" filled={diet === key} />
              {DIET_FILTERS[key].label}
            </button>
          ))}
          <button
            type="button"
            aria-expanded={avoidOpen}
            aria-controls="avoid-panel"
            className={cx('chip', 'glass-host', avoid.length > 0 && 'chip--active')}
            onClick={() => setAvoidOpen(!avoidOpen)}
          >
            <GlassBackdrop tint="ink" filled={avoid.length > 0} />
            {avoid.length > 0 ? `Avoiding ${avoid.length}` : 'Avoid…'}
          </button>
        </div>
      </div>

      {avoidOpen && (
        <div id="avoid-panel" className="avoid" role="group" aria-label="Avoid these allergens">
          <span className="avoid__label">Hide dishes that typically contain</span>
          {ALLERGENS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={avoid.includes(a)}
              className="avoid__chip"
              onClick={() => setAvoid((now) => (now.includes(a) ? now.filter((x) => x !== a) : [...now, a]))}
            >
              {ALLERGEN_LABEL[a]}
            </button>
          ))}
          {avoid.length > 0 && <button type="button" className="avoid__clear" onClick={() => setAvoid([])}>Clear</button>}
        </div>
      )}

      {!filtering && (
        <ul className="suggest" aria-label="Suggestions">
          <Suggestion food={others[0]} delay={step(3)} onAdd={onAdd} />
          <Suggestion food={special} delay={step(4)} special onAdd={onAdd} />
          <Suggestion food={others[1]} delay={step(5)} onAdd={onAdd} />
        </ul>
      )}

      <section className="foods" aria-labelledby="foods-title">
        <h2 id="foods-title" className="foods__title rise" style={step(6)}>{gridTitle}</h2>
        {visible.length === 0 ? (
          <p className="foods__empty">
            {q ? <>Nothing matches &ldquo;{query}&rdquo;. Try another word.</> : 'Nothing here yet for that filter.'}
          </p>
        ) : (
          <ul className="grid">
            {visible.map((food, index) => {
              const qty = quantities[food.id] ?? 0
              const why = blocked[food.id]
              const label = `Add ${food.name}, ${food.subtitle}, ${DIET_LABEL[food.diet].toLowerCase()}`
              return (
                <li key={food.id} className="rise tilecell" style={step(intro ? 7 + Math.min(index, 14) * 0.45 : Math.min(index, 8) * 0.3)}>
                  <button
                    type="button"
                    className={cx('tile', qty > 0 && 'tile--picked', why && 'tile--blocked')}
                    onClick={() => onAdd(food.id)}
                    // Still tappable on purpose: tapping a blocked tile explains why in the message at the bottom.
                    aria-disabled={why ? true : undefined}
                    aria-label={
                      label +
                      (qty > 0 ? ` (${qty} picked)` : '') +
                      (why === 'full' ? ' (table is full for this)' : why === 'max' ? ' (most for one food)' : '')
                    }
                  >
                    <span className="tile__art"><FoodArt food={food} /></span>
                    <span className="tile__name"><DietMark diet={food.diet} />{food.name}</span>
                    <span className="tile__sub">{food.subtitle}</span>
                  </button>
                  <button type="button" className="tile__info" aria-label={`About ${food.name}`} onClick={() => setDetail(food)}>i</button>
                  {/* Its own button (not inside the tile's): tapping the count takes one off, so you don't need the picks drawer. */}
                  {qty > 0 && (
                    <button
                      type="button"
                      className="tile__badge glass-host"
                      aria-label={`Remove one ${food.name} (${qty} picked)`}
                      title="Remove one"
                      onClick={() => decrementFood(food.id)}
                    >
                      <GlassBackdrop tint="coral" />
                      <span className="tile__badge-num">{qty}</span>
                      <span className="tile__badge-minus" aria-hidden>−</span>
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <DishDetail food={detail} onClose={() => setDetail(null)} onAdd={onAdd} />
    </div>
  )
}
