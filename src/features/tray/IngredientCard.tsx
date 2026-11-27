import type { Ingredient } from '../../store/useMealStore'
import './IngredientCard.css'

type Props = {
  ingredient: Ingredient
  onRemove: () => void
}

/** A thumbnail of one uploaded food photo. */
export function IngredientCard({ ingredient, onRemove }: Props) {
  return (
    <li className="ingredient">
      <img className="ingredient__img" src={ingredient.originalUrl} alt={ingredient.name} />
      <span className="ingredient__name">{ingredient.name}</span>
      <button
        type="button"
        className="ingredient__remove"
        aria-label={`Remove ${ingredient.name}`}
        onClick={onRemove}
      >
        ×
      </button>
    </li>
  )
}
