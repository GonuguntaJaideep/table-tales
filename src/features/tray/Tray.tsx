import { useMealStore } from '../../store/useMealStore'
import { Dropzone } from './Dropzone'
import { IngredientCard } from './IngredientCard'
import './Tray.css'

/** The Ingredients panel: upload area plus the list of uploaded photos. */
export function Tray() {
  const ingredients = useMealStore((s) => s.ingredients)
  const errors = useMealStore((s) => s.errors)
  const addFiles = useMealStore((s) => s.addFiles)
  const removeIngredient = useMealStore((s) => s.removeIngredient)
  const retry = useMealStore((s) => s.retry)
  const hasItems = ingredients.length > 0

  return (
    <aside className="tray">
      <h2>Ingredients</h2>
      <Dropzone onFiles={addFiles} compact={hasItems} />

      {errors.length > 0 && (
        <ul className="tray__errors" role="alert">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      {hasItems && (
        <ul className="tray__grid">
          {ingredients.map((item) => (
            <IngredientCard
              key={item.id}
              ingredient={item}
              onRemove={() => removeIngredient(item.id)}
              onRetry={() => retry(item.id)}
            />
          ))}
        </ul>
      )}
    </aside>
  )
}
