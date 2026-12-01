import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { DietMark } from '../../components/DietMark'
import { prepareOwnPhoto } from '../../lib/prepareOwnPhoto'
import { useCravingStore } from '../../store/useCravingStore'
import { ALLERGEN_LABEL, DIET_LABEL } from './dishData'
import { FoodArt } from './FoodArt'
import { FOODS_BY_ID, type Food } from './foods'
import './DishDetail.css'

type Props = { food: Food | null; onClose: () => void; onAdd: (foodId: string) => void }

/**
 * More about one dish. Laid out like the food apps' item sheets: the picture on the left (on top, on a phone),
 * everything written on the right, left-aligned, in rows. A native dialog, so Esc and focus work for free.
 */
export function DishDetail({ food, onClose, onAdd }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const own = useCravingStore((s) => (food ? s.ownPhotos[food.id] : undefined))
  const setOwnPhoto = useCravingStore((s) => s.setOwnPhoto)
  const removeOwnPhoto = useCravingStore((s) => s.removeOwnPhoto)
  const [photoError, setPhotoError] = useState('')
  const [removeBg, setRemoveBg] = useState(true)
  const [working, setWorking] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file || !food) return
    setPhotoError('')
    setWorking(true)
    try {
      const { cutOut, ...photo } = await prepareOwnPhoto(file, removeBg)
      await setOwnPhoto(food.id, photo)
      if (removeBg && !cutOut) setPhotoError('Could not cut the food out, so it is shown as a round photo.')
    } catch {
      setPhotoError('That file could not be used. Try a different picture.')
    }
    setWorking(false)
    if (fileInput.current) fileInput.current.value = '' // lets the same file be picked again
  }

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

          <div className="detail__media">
            <div className="detail__art" aria-hidden><FoodArt food={food} /></div>
            <div className="detail__own">
              <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => void handleFile(e.target.files?.[0])} />
              <div className="detail__own-row">
                <button type="button" disabled={working} onClick={() => fileInput.current?.click()}>
                  {working ? 'Cutting it out…' : own ? 'Change my photo' : 'Use my own photo'}
                </button>
                {own && !working && <button type="button" onClick={() => void removeOwnPhoto(food.id)}>Remove</button>}
              </div>
              <label className="detail__check">
                <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} />
                Remove the background
              </label>
              {photoError && <p className="detail__error" role="alert">{photoError}</p>}
              <p className="detail__privacy">Kept on this device only. Never uploaded.</p>
            </div>
          </div>

          <div className="detail__info">
            <p className="detail__diet"><DietMark diet={food.diet} />{DIET_LABEL[food.diet]}{food.alcohol && ' · Contains alcohol'}</p>
            <h2 id="detail-title" className="detail__title">{food.name}</h2>
            <p className="detail__sub">{food.subtitle}</p>

            <section className="detail__section">
              <h3>Typically contains</h3>
              {food.allergens.length > 0 ? (
                <ul className="detail__tags">
                  {food.allergens.map((a) => <li key={a}>{ALLERGEN_LABEL[a]}</li>)}
                </ul>
              ) : (
                <p className="detail__none">None of the common allergens.</p>
              )}
              <p className="detail__note">Check with the cook; recipes vary.</p>
            </section>

            {food.bestWith && food.bestWith.length > 0 && (
              <section className="detail__section">
                <h3>Goes well with</h3>
                <ul className="detail__pairs">
                  {food.bestWith.map((pair) => {
                    const other = FOODS_BY_ID[pair.id]
                    return (
                      <li key={pair.id}>
                        <span className="detail__pair-art" aria-hidden><FoodArt food={other} /></span>
                        <span className="detail__pair-name">{other.name}</span>
                        <span className="detail__pair-why">{pair.why}</span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            <div className="detail__action">
              <Button onClick={() => { onAdd(food.id); onClose() }}>Add to my card</Button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
