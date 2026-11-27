import { useMemo, useState } from 'react'
import { cx } from '../../lib/classNames'
import { FoodArt } from './FoodArt'
import { CATEGORIES, FOODS, type Category } from './foods'
import './Library.css'

/** The left panel: search and browse foods, click one to add it.
    Adding is handled by the parent, so it can react when the table is full. */
export function Library({ onAdd }: { onAdd: (foodId: string) => void }) {
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FOODS.filter(
      (f) => (category === 'All' || f.category === category) && f.name.toLowerCase().includes(q),
    )
  }, [category, query])

  return (
    <section className="library" aria-label="Foods and drinks">
      <h2 tabIndex={-1} data-screen-focus>What are you craving?</h2>

      <input
        className="library__search"
        type="search"
        placeholder="Search foods and drinks"
        aria-label="Search foods and drinks"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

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
        <p className="library__empty">Nothing matches "{query}". Try another word.</p>
      ) : (
        <ul className="library__grid">
          {visible.map((food) => (
            <li key={food.id}>
              <button
                type="button"
                className="library__tile"
                onClick={() => onAdd(food.id)}
                aria-label={`Add ${food.name}`}
              >
                <span className="library__emoji"><FoodArt food={food} /></span>
                <span className="library__name">{food.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
