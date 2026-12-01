import { useMemo, type Ref } from 'react'
import { cx } from '../../lib/classNames'
import { useCravingStore } from '../../store/useCravingStore'
import { DietMark } from '../../components/DietMark'
import { FOODS_BY_ID } from '../library/foods'
import { buildTable, type OrderLine } from '../plating/buildTable'
import { CARD_HEADING } from './cardConfig'
import { describeOrder } from './describeOrder'
import { CollageScene } from './CollageScene'
import './CardPreview.css'

/** The details list shows this many dishes; the rest are summed up as "+N more". */
const MAX_DETAILS = 6

/** Sentences longer than this get smaller type so they always fit on the card. */
const LONG_SENTENCE = 140

type Props = {
  order: OrderLine[]
  note: string
  /** Points at the card itself; the export takes its picture of this element. */
  ref?: Ref<HTMLElement>
  /** True while the picture is being taken: the card goes flat and still. */
  exporting?: boolean
}

/** The shareable card: a heading, an auto-written sentence, the food collage, and an optional note. */
export function CardPreview({ order, note, ref, exporting }: Props) {
  const ownPhotos = useCravingStore((s) => s.ownPhotos)
  const table = useMemo(() => buildTable(order), [order])
  const sentence = useMemo(() => describeOrder(order), [order])
  const trimmedNote = note.trim()
  const dishes = useMemo(() => order.flatMap((l) => (FOODS_BY_ID[l.foodId] && l.quantity > 0 ? [FOODS_BY_ID[l.foodId]] : [])), [order])

  return (
    // The wrapper is the "container" that all the card's cqw sizes are measured against.
    <div className="card-wrap">
      <article ref={ref} className={cx('card', exporting && 'card--exporting')} aria-label="Your craving card">
        <header className="card__head">
          <p className="card__heading">{CARD_HEADING}</p>
          <h1
            className={cx('card__sentence', sentence.length > LONG_SENTENCE && 'card__sentence--long')}
            tabIndex={-1}
            data-screen-focus
          >
            {sentence}
          </h1>
        </header>

        <div className="card__scene">
          <CollageScene table={table} label={sentence} ownPhotos={ownPhotos} />
        </div>

        {dishes.length > 0 && (
          <ul className="card__details" aria-label="What is on the card">
            {dishes.slice(0, MAX_DETAILS).map((food) => (
              <li key={food.id}>
                <DietMark diet={food.diet} />
                <span className="card__dish">{food.name}</span>
                <span className="card__kind">{food.subtitle}</span>
              </li>
            ))}
            {dishes.length > MAX_DETAILS && <li className="card__more">{`+${dishes.length - MAX_DETAILS} more`}</li>}
          </ul>
        )}

        <footer className="card__foot">
          {trimmedNote && <p className="card__note">{`“${trimmedNote}”`}</p>}
          <span className="card__brand"><span aria-hidden>✦</span>Table Tales</span>
        </footer>
      </article>
    </div>
  )
}
