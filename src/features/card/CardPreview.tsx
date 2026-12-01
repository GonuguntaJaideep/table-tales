import { useMemo, type Ref } from 'react'
import { cx } from '../../lib/classNames'
import { buildTable, type OrderLine } from '../plating/buildTable'
import { CARD_HEADING } from './cardConfig'
import { describeOrder } from './describeOrder'
import { CollageScene } from './CollageScene'
import './CardPreview.css'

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
  const table = useMemo(() => buildTable(order), [order])
  const sentence = useMemo(() => describeOrder(order), [order])
  const trimmedNote = note.trim()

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
          <CollageScene table={table} label={sentence} />
        </div>

        <footer className="card__foot">
          {trimmedNote && <p className="card__note">{`“${trimmedNote}”`}</p>}
          <span className="card__brand"><span aria-hidden>✦</span>Table Tales</span>
        </footer>
      </article>
    </div>
  )
}
