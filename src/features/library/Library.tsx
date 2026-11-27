import { useMemo, useState } from 'react'
import { cx } from '../../lib/classNames'
import { useCravingStore } from '../../store/useCravingStore'
import { FoodArt } from './FoodArt'
import { CATEGORIES, FOODS, type Category } from './foods'
import './Library.css'

/** The left panel: search and browse foods, click one to put it on the table. */
export function Library() {
  const addFood = useCravingStore((s) => s.addFood)
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [query, setQuery] = useState('')
  /** Why the last click was refused, e.g. "Your table is full". Cleared on success. */
  const [notice, setNotice] = useState<string | null>(null)

  function handleAdd(foodId: string) {
    const result = addFood(foodId)
    setNotice(result.ok ? null : result.message)
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FOODS.filter(
      (f) => (category === 'All' || f.category === category) && f.name.toLowerCase().includes(q),
    )
  }, [category, query])

  return (
    <aside className="library">
      <h2>What are you craving?</h2>

      <input
        className="library__search"
        type="search"
        placeholder="Search foods and drinks"
        aria-label="Search foods and drinks"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="library__chips" role="tablist" aria-label="Categories">
        {(['All', ...CATEGORIES] as const).map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={category === name}
            className={cx('library__chip', category === name && 'library__chip--active')}
            onClick={() => setCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <p className="library__notice" role="status">{notice}</p>

      {visible.length === 0 ? (
        <p className="library__empty">Nothing matches "{query}". Try another word.</p>
      ) : (
        <ul className="library__grid">
          {visible.map((food) => (
            <li key={food.id}>
              <button
                type="button"
                className="library__tile"
                onClick={() => handleAdd(food.id)}
                aria-label={`Add ${food.name}`}
              >
                <span className="library__emoji"><FoodArt food={food} /></span>
                <span className="library__name">{food.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
