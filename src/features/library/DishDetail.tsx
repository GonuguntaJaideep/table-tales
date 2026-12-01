import { useEffect, useRef } from 'react'
import { Button } from '../../components/Button'
import { DietMark } from '../../components/DietMark'
import { ALLERGEN_LABEL, DIET_LABEL } from './dishData'
import { FoodArt } from './FoodArt'
import { FOODS_BY_ID, type Food } from './foods'
import './DishDetail.css'

type Props = { food: Food | null; onClose: () => void; onAdd: (foodId: string) => void }

/** More about one dish: what it is, what it typically contains, and what goes with it. A native dialog, so Esc and focus work for free. */
export function DishDetail({ food, onClose, onAdd }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (food && !dialog.open) dialog.showModal()
    if (!food && dialog.open) dialog.close()
  }, [food])

  return (
    <dialog
      ref={ref}
      className="detail"
      aria-labelledby="detail-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // a click on the dim backdrop closes it
    >
      {food && (
        <div className="detail__body">
          <button type="button" className="detail__close" aria-label="Close" onClick={onClose}>×</button>
          <div className="detail__art" aria-hidden><FoodArt food={food} /></div>
          <h2 id="detail-title" className="detail__title">{food.name}</h2>
          <p className="detail__sub">{food.subtitle}</p>

          <p className="detail__diet"><DietMark diet={food.diet} />{DIET_LABEL[food.diet]}{food.alcohol && ' · Contains alcohol'}</p>

          <p className="detail__label">Typically contains</p>
          {food.allergens.length > 0 ? (
            <ul className="detail__tags">
              {food.allergens.map((a) => <li key={a}>{ALLERGEN_LABEL[a]}</li>)}
            </ul>
          ) : (
            <p className="detail__none">None of the common allergens.</p>
          )}
          <p className="detail__note">Check with the cook; recipes vary.</p>

          {food.bestWith && food.bestWith.length > 0 && (
            <>
              <p className="detail__label">Goes well with</p>
              <ul className="detail__pairs">
                {food.bestWith.map((pair) => (
                  <li key={pair.id}>
                    <span className="detail__pair-name">{FOODS_BY_ID[pair.id].name}</span>
                    <span className="detail__pair-why">{pair.why}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <Button onClick={() => { onAdd(food.id); onClose() }}>Add to my card</Button>
        </div>
      )}
    </dialog>
  )
}
